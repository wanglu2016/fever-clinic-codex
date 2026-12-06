const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const Clinic=require('../src/clinical.js');
const a=d=>Clinic.assess(d);
const dx=(d,id)=>a(d).diagnoses.find(x=>x.id===id);
const adult={age:36,unit:'yr',temp:38.2,spo2:97,sbp:120,dbp:80,pulse:90,rr:17,
  chronic:'no',preg:'no',immune:'no',chemo:'no',worse:'no',dehydrated:'no',dangerReview:'none'};
const cohort={age:36,unit:'yr',cough:'yes',acuteCough:'yes',cohort:'yes'};
test('空白、只填性别和缺失年龄不产生个人概率或成人用量',()=>{
  for(const d of [{},{sex:'male'},{temp:38.2}]){
    assert.equal(a(d).triage.level,1);
    assert.ok(a(d).diagnoses.every(x=>x.value==null));
    assert.doesNotMatch(JSON.stringify(a(d).meds),/500 mg/);
  }
});
test('未测不作正常；成人资料齐全后才能进入观察分级',()=>{
  assert.equal(a(adult).triage.level,0);
  for(const k of ['age','temp','sbp','spo2','rr','pulse','dangerReview','preg','chronic','dehydrated']){
    const d={...adult};delete d[k];assert.equal(a(d).triage.level,1,k);
  }
});
test('低血氧优先于阳性病原检测，停止门诊概率和普通用药显示',()=>{
  const r=a({...adult,spo2:92,flu:'pos',fluTime:'eligible',fluPrior:60});
  assert.equal(r.triage.level,3);assert.equal(r.diagnoses.length,0);assert.equal(r.meds.length,1);
  assert.match(r.meds[0].name,/急诊/);
});
test('危险症状单独出现也可触发急诊',()=>{
  for(const key of Object.keys(Clinic.redFlags)) assert.equal(a({[key]:'yes'}).triage.level,3,key);
});
test('婴儿月龄及病史优先，儿童不套用成人收缩压规则',()=>{
  assert.equal(a({age:2,unit:'mo',temp:38}).triage.level,3);
  assert.equal(a({age:2,unit:'mo',temp:37,feverHx:'yes'}).triage.level,3);
  assert.equal(a({age:4,unit:'mo',temp:39}).triage.level,2);
  assert.notEqual(a({age:4,unit:'mo',sbp:88}).triage.level,3);
  assert.ok(Clinic.invalid({age:0,unit:'yr'}).includes('age'));
  assert.equal(Clinic.ageMonths({age:0,unit:'mo'}),0);
});
test('脓毒症线索、孕期血压与中性粒细胞减少可独立升级',()=>{
  for(const flag of [{sbp:90},{rr:25},{pulse:140},{preg:'yes',sbp:160},{chemo:'yes'},
    {anc:0.5},{wbc:0.3},{wbc:1,neut:40}]) assert.equal(a({...adult,...flag}).triage.level,3,JSON.stringify(flag));
  assert.equal(a({...adult,sbp:186}).triage.level,2);
  assert.equal(a({...adult,spo2:94}).triage.level,2);
});
test('血常规单独不能分出病毒或细菌，极端炎症结果提示复核',()=>{
  assert.ok(a({wbc:17,neut:85}).diagnoses.every(x=>x.value==null));
  assert.equal(a({...adult,crp:160}).triage.level,2);
});
test('独立复算流感检后概率，两种抗原结果方向相反',()=>{
  const d={fluPrior:60,fluTime:'eligible'};
  const pos=dx({...d,flu:'pos'},'flu'),neg=dx({...d,flu:'neg'},'flu');
  assert.ok(Math.abs(neg.value-100*(6000*0.377)/(6000*0.377+4000*0.982))<1e-9);
  assert.ok(pos.value>60);assert.ok(neg.value<60);
  assert.equal(neg.value.toFixed(1),'36.5');
});
test('缺少检前概率只展示假设，采样条件未知不出数字',()=>{
  const noPrior=dx({flu:'neg',fluTime:'eligible'},'flu');
  assert.equal(noPrior.value,null);assert.equal(noPrior.scenarios.length,3);
  assert.equal(dx({flu:'neg',fluPrior:60},'flu').value,undefined);
});
test('新冠单次抗原使用有症状研究性能',()=>{
  const r=dx({covid:'pos',covidTime:'eligible',covidPrior:10},'covid');
  assert.ok(Math.abs(r.value-100*0.073/(0.073+0.9*0.009))<1e-9);
  assert.equal(dx({covid:'pos',covidTime:'other',covidPrior:10},'covid').value,undefined);
});
test('抗原核酸冲突不连续相乘，合并感染保留两条线索',()=>{
  const d={flu:'neg',fluPCR:'pos',covidPCR:'pos',fluPrior:60,fluTime:'eligible'};
  assert.equal(dx(d,'flu').status,'结果不一致');assert.equal(dx(d,'flu').value,undefined);
  assert.equal(dx(d,'covid').status,'核酸检出');
});
test('肺炎只在适用成人急性咳嗽人群定量',()=>{
  assert.equal(dx(cohort,'lung').value,5);
  for(const change of [{age:8},{preg:'yes'},{immune:'yes'},{hours:700},{cohort:''},{cough:'no'}]){
    assert.equal(dx({...cohort,crp:68,...change},'lung').value,undefined);
  }
});
test('CRP 单项五档与七项组合不会重复更新',()=>{
  for(const [crp,value] of [[8,3],[21,5],[45,7],[68,15],[120,35]]) assert.equal(dx({...cohort,crp},'lung').value,value);
  const exam={...cohort,temp:37.3,pulse:90,short:'no',runny:'yes',crackles:'no',quiet:'no',crp:8};
  assert.equal(dx(exam,'lung').value,0.7);
  assert.equal(dx({...exam,crp:40},'lung').value,3.8);
  assert.equal(dx({...exam,crp:40,short:'yes',quiet:'yes'},'lung').value,18.2);
});
test('取得影像报告后退出影像前群体模型',()=>{
  assert.equal(dx({...cohort,crp:68,xray:'infiltrate'},'lung').value,undefined);
  assert.equal(dx({...cohort,xray:'clear'},'lung').status,'影像未见浸润');
});
test('Centor 的未知值不计零分，未成年低龄、阳性检测与评分区分',()=>{
  const d={age:26,sore:'yes',cough:'no',temp:38.3,exudate:'yes',nodes:'no'};
  assert.equal(dx(d,'throat').value,38);
  assert.equal(dx({...d,nodes:'yes'},'throat').value,57);
  for(const change of [{age:14},{nodes:''},{strep:'pos'}]) assert.equal(dx({...d,...change},'throat').value,undefined);
  assert.equal(dx({age:18,sore:'yes',cough:'yes',nodes:'no',exudate:'no',centorFever:'no'},'throat').value,7);
});
test('高危疑似流感过 48 小时仍提示评估，不需阳性确诊',()=>{
  assert.match(JSON.stringify(a({age:70,cough:'yes',flu:'neg',hours:80}).meds),/超过 48 小时仍/);
});
test('特定 OTC 剂量仅在成人核对制剂与风险后出现',()=>{
  const d={...adult,apap:'clear',preparation:'plain500',nsaid:'clear'};
  assert.match(JSON.stringify(a(d).meds),/500 mg/);
  for(const change of [{age:12},{age:''},{apap:'risk'},{preg:'yes'},{chronic:'yes'},{preparation:'other'},{temp:42}]){
    assert.doesNotMatch(JSON.stringify(a({...d,...change}).meds),/500 mg/);
  }
  assert.ok(!a({...d,dehydrated:'yes'}).meds.some(m=>m.name==='布洛芬 · 备选'));
});
test('非法输入阻止保存与用药计算；同在的红旗仍优先',()=>{
  assert.deepEqual(Clinic.invalid({sbp:80,dbp:95,spo2:101,age:2.5}).sort(),['age','dbp','spo2']);
  assert.equal(a({age:30,spo2:101}).triage.level,2);
  assert.equal(a({spo2:101,confusion:'yes'}).triage.level,3);
  assert.deepEqual(a({temp:99,crp:68}).diagnoses,[]);
});
test('示例的每一步独立可解释，生成的卡片均有可追溯来源',()=>{
  const lib=vm.runInNewContext(readFileSync(require.resolve('../src/content.js'),'utf8')+'\n;({Examples,Sources,F,Groups})',{Clinic});
  for(const g of lib.Groups)for(const [,keys] of g.sections)for(const k of keys)assert.ok(lib.F[k],k);
  for(const example of lib.Examples){
    let d={};
    for(const [,group,more] of example.frames){
      assert.ok(lib.Groups.some(g=>g.id===group));for(const k of Object.keys(more))assert.ok(lib.F[k],k);
      d={...d,...more};assert.deepEqual(Clinic.invalid(d),[]);
      const r=a(d);for(const key of [...r.diagnoses.map(x=>x.source),...r.meds.map(x=>x.src)])assert.match(lib.Sources[key][2],/^https:/);
    }
  }
});
