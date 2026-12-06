// All inputs are optional. Clinical output is a pure function of one observation.
const Clinic = (() => {
  const ranges = {
    age: [0, 120], temp: [25, 46], spo2: [1, 100], sbp: [20, 300], dbp: [10, 220],
    pulse: [10, 300], rr: [1, 140], hours: [0, 8760], wbc: [0, 1000],
    neut: [0, 100], crp: [0, 1500], anc: [0, 100], fluPrior: [0.1, 99.9], covidPrior: [0.1, 99.9]
  };
  function num(d, k) {
    if (d[k] == null || String(d[k]).trim() === '') return null;
    const v = Number(d[k]);
    const [lo, hi] = ranges[k];
    return Number.isFinite(v) && v >= lo && v <= hi ? v : null;
  }
  function invalid(d) {
    const keys = Object.keys(ranges).filter(k => d[k] != null && d[k] !== '' && num(d, k) === null);
    const age = num(d, 'age'), sys = num(d, 'sbp'), dia = num(d, 'dbp');
    if (age != null && (!Number.isInteger(age) || (d.unit !== 'mo' && age === 0))) keys.push('age');
    if (sys != null && dia != null && sys <= dia) keys.push('dbp');
    return keys;
  }
  function ageMonths(d) {
    const age = num(d, 'age');
    if (age == null || invalid(d).includes('age')) return null;
    return d.unit === 'mo' ? age : age * 12;
  }
  function context(d) {
    const m = ageMonths(d), t = num(d, 'temp'), hours = num(d, 'hours');
    const fever = (t != null && t >= 38) || d.feverHx === 'yes' || d.centorFever === 'yes';
    const resp = ['cough','sore','runny','ache','short'].some(k => d[k] === 'yes');
    const ill = fever || resp || d.gi === 'yes' || d.urinary === 'yes' || d.flank === 'yes' ||
      ['flu','covid','strep'].some(k => d[k] === 'pos') || d.fluPCR === 'pos' || d.covidPCR === 'pos' || d.xray === 'infiltrate';
    const risk = (m != null && (m < 60 || m >= 780)) || [d.chronic,d.preg,d.immune,d.chemo].includes('yes');
    return {m,t,hours,fever,resp,ill,risk};
  }
  const redFlags = {
    severeBreath: '静息时呼吸困难、口唇发紫或呼吸费力',
    confusion: '新发意识改变、难以唤醒或抽搐',
    chest: '持续胸痛或胸部压迫感',
    rash: '发热伴按压不褪色的皮疹，或剧烈头痛伴颈硬',
    collapse: '晕厥、严重腹痛或明显循环不良'
  };
  function triage(d) {
    const {m,t,fever,ill,risk,hours} = context(d);
    const o = num(d,'spo2'), bp = num(d,'sbp'), rr = num(d,'rr'), pulse = num(d,'pulse'), anc = num(d,'anc');
    const emergency = Object.entries(redFlags).filter(([k]) => d[k] === 'yes').map(([,s])=>s);
    const today = [];
    if (o != null && o <= 93) emergency.push('静息空气下血氧 ≤93%，需紧急评估');
    else if (o != null && o <= 94) today.push('静息血氧 94%');
    if (m != null && m < 3 && fever) emergency.push('未满 3 月龄，有 ≥38°C 的体温或明确发热史');
    if (m != null && m >= 3 && m < 6 && t >= 39) today.push('3 至未满 6 月龄，体温 ≥39°C');
    if (t != null && (t < 35 || t >= 41)) emergency.push('体温读数极端异常');
    else if (t != null && (t < 36 || t >= 40)) today.push('体温明显异常');
    if (ill && (d.chemo === 'yes' || anc != null && anc <= 0.5)) emergency.push('近期化疗或严重中性粒细胞减少，现有发热或感染线索');
    const dia = num(d,'dbp');
    if (d.preg === 'yes' && (bp >= 160 || dia >= 110)) emergency.push('妊娠或近期产后伴严重高血压');
    if (bp >= 180 || dia >= 120) {
      if (d.short === 'yes') emergency.push('严重高血压伴气促');
      else today.push('血压显著升高，安静至少 1 分钟立即复测，若仍高尽快联系医师');
    }
    if (m != null && m >= 192) {
      if (bp != null && bp <= 90) emergency.push('收缩压 ≤90 mmHg');
      else if (bp != null && bp <= 100) today.push('收缩压 91–100 mmHg');
      if (rr != null && rr >= 25) emergency.push('静息呼吸频率 ≥25 次/分');
      else if (rr != null && rr >= 21) today.push('静息呼吸频率加快');
      if (pulse != null && pulse > 130) emergency.push('静息心率 >130 次/分');
    } else if (m == null && (bp != null && bp <= 90 || rr >= 25 || pulse > 130)) {
      today.push('年龄未填，血压、呼吸或心率需要立即按年龄复核；如为成人请立即急诊');
    }
    if (m != null && m >= 216) {
      if (pulse != null && pulse < 40 || rr != null && rr <= 8) emergency.push('成人静息心率或呼吸频率显著偏低');
      else if (pulse != null && (pulse < 50 || pulse >= 120)) today.push('静息心率异常，建议复测和评估');
    }
    if (m != null && m < 60) {
      if (rr != null && rr > 60) emergency.push('5 岁以下儿童呼吸频率 >60 次/分');
      else if (rr != null && rr > (m>=12?40:m>=6?50:60)) today.push('儿童呼吸频率超过相应月龄的警戒值');
      if (pulse != null && pulse > (m < 12 ? 160 : m < 24 ? 150 : 140)) today.push('儿童静息心率超过相应年龄阈值');
    }
    if (d.short === 'yes' || d.dehydrated === 'yes' || d.worse === 'yes') today.push('气促、不能正常补水或病程加重');
    if (ill && risk) today.push('年龄、妊娠或基础病提示需要尽早评估');
    if (ill && hours != null && hours >= 120) today.push('病程已达 5 天，症状仍持续');
    if (d.xray === 'infiltrate') today.push('影像报告提示新发浸润或实变');
    if (d.flank === 'yes' || (d.urinary === 'yes' && (fever || d.urine === 'pos'))) today.push('发热或异常尿检伴尿路症状，需排查上尿路感染');
    if (d.strep === 'pos') today.push('链球菌检测阳性，需要结合咽部表现评估治疗');
    if (anc != null && anc <= 0.5) today.push('中性粒细胞绝对值 ≤0.5 ×10⁹/L');
    const crp = num(d,'crp'), wbc = num(d,'wbc'), neut = num(d,'neut');
    const possibleLowAnc = anc == null && wbc != null && (wbc <= 0.5 || neut != null && wbc * neut / 100 <= 0.5);
    if (possibleLowAnc && ill) emergency.push('血常规提示中性粒细胞可能严重减少，并有发热或感染线索');
    else if (possibleLowAnc) today.push('血常规提示中性粒细胞可能严重减少');
    if (crp != null && crp > 100) today.push('CRP 明显升高，需要医生查找炎症部位和原因');
    else if (crp != null && crp >= 20 && m != null && m >= 216 && d.cough === 'yes' && fever)
      today.push('发热伴咳嗽且 CRP 升高，建议联系门诊结合肺部查体复核');
    const errors = invalid(d);
    if (emergency.length) return {level:3, title:'立即急诊', reasons:emergency, action:'现在联系当地急救或就近急诊。中国大陆可拨 120。不要等待下一项检查或退热效果。'};
    if (errors.length) return {level:2, title:'立即核对异常输入',reasons:['数值超出可解释范围，或单位、收缩压与舒张压不一致'],action:'立即复测并核对单位。若读数属实、患者明显不适或正在恶化，请立即就医。'};
    if (today.length) return {level:2, title:'建议当日就医', reasons:today, action:'今天联系医生并说明这些情况。若呼吸困难、意识改变或病情快速加重，立即急诊。'};
    if (m == null || t == null || o == null || d.dangerReview !== 'none' || !ill || (m < 216) || bp == null || rr == null || pulse == null ||
        d.chronic !== 'no' || d.immune !== 'no' || d.chemo !== 'no' || d.preg !== 'no' || d.dehydrated !== 'no' || d.worse !== 'no')
      return {level:1,title:'分诊信息仍不全',reasons:[],action:'核实年龄、生命体征、基础病、危险信号和病程变化。儿童还需要按年龄评估呼吸、精神状态与进食。出现严重不适请直接就医。'};
    return {level:0,title:'可先对症观察',reasons:[],action:'目前已填信息未触发升级条件。复测生命体征；出现气促、胸痛、意识改变、不能补水或先好转后加重时及时就医。'};
  }
  function posterior(prior, sensitivity, specificity, positive) {
    const p = prior / 100, detect = positive ? sensitivity : 1 - sensitivity;
    const falseResult = positive ? 1 - specificity : specificity;
    return 100 * p * detect / (p * detect + (1 - p) * falseResult);
  }
  const cards = (id, name, status, body, next, source, extra={}) => ({id,name,status,body,next,source,...extra});
  function viral(d, k) {
    const flu = k === 'flu', name = flu ? '流行性感冒' : '新型冠状病毒感染';
    const ag = d[k], pcr = d[k+'PCR'], prior = num(d,k+'Prior'), timing = d[k+'Time'];
    const source = flu ? 'fluTest' : 'covTest', ser = flu ? 0.623 : 0.730, spe = flu ? 0.982 : 0.991;
    const note = flu ? '传统流感抗原汇总性能，敏感度 62.3%、特异度 98.2%。' : '有症状人群单次抗原汇总性能，敏感度 73.0%、特异度 99.1%。历史研究与当前试剂、变异株可能有差异。';
    const next = flu ? '高度怀疑或重症风险较高时，请医生评估核酸检测及尽早治疗。' : '有症状且首次抗原阴性，可在 48 小时后复测或咨询核酸检测。';
    if (pcr === 'pos' || pcr === 'neg') {
      const conflict = (pcr === 'pos' && ag === 'neg') || (pcr === 'neg' && ag === 'pos');
      return cards(k,name,conflict?'结果不一致':pcr==='pos'?'核酸检出':'核酸未检出',
        (pcr === 'pos'?'分子检测找到了相应病毒核酸。':'本次样本未检出相应病毒核酸。')+'采样部位、时间与近期感染史会影响解释。'+(conflict?'抗原与核酸方向相反，请带两份报告核对。':''),
        '结合临床判断当前症状的病因；同一病原的两项检测不重复相乘。',source);
    }
    if (ag === 'pos' || ag === 'neg') {
      const positive = ag === 'pos', label = positive ? '抗原检出' : '抗原未检出';
      if (timing !== 'eligible') return cards(k,name,label,'已录入抗原结果。'+(flu?'定量演算限定有相符症状、起病后头 4 天内采样的传统抗原。':'定量演算限定有症状时采样。')+'请补充采样条件。',next,source);
      const scenarios = [10,30,60].map(p=>[p,posterior(p,ser,spe,positive)]);
      return cards(k,name,prior == null ? '检后情景' : '条件概率', note+' 检前概率需要反映检测前已知的病史和当地流行情况。',next,source,
        {value:prior==null?null:posterior(prior,ser,spe,positive),scenarios,prior,measure:'按设定检前概率演算',test:label});
    }
    if (prior != null) return cards(k,name,'检前假设','使用者设定检前概率。该数值未经过本地门诊数据校准。','录入相应抗原结果、采样条件后可查看检后概率。',source,{value:prior,measure:'使用者设定的检前概率'});
    return cards(k,name,'症状可相容','流感、新冠及其他呼吸道病毒可有相似表现。现有信息不能把某一种病毒可靠地量化。','若结果会改变用药或隔离安排，可选择针对性病原检测。',source);
  }
  function pneumonia(d) {
    const {m,hours} = context(d);
    if (d.xray === 'infiltrate' || d.xray === 'clear') return cards('lung','肺炎',d.xray === 'infiltrate'?'影像支持':'影像未见浸润',
      d.xray === 'infiltrate'?'本次胸片或 CT 报告提示新发浸润或实变，结合急性发热、咳嗽使肺炎更值得考虑。病毒和细菌均可引起肺炎。':'本次影像报告未见明确浸润。症状持续、低氧或病情进展时仍需复评。',
      '医生结合听诊、病程及影像报告全文判断病因和治疗。','pneumonia');
    const eligible = m != null && m >= 216 && d.cough === 'yes' && d.acuteCough === 'yes' && d.cohort === 'yes' && ![d.immune,d.chemo,d.preg].includes('yes') && (hours==null || hours<=672);
    if (!eligible) return cards('lung','肺炎','尚难量化','肺炎分层研究针对因急性咳嗽到基层就诊的成人。仅凭发热或血常规无法套用该比例。','在症状查体中核实急性咳嗽主诉和研究适用条件，留意气促、低氧与肺部体征。','crp');
    const crp = num(d,'crp'), t = num(d,'temp'), pulse=num(d,'pulse');
    const findings = [d.runny === 'no',d.short==='yes',d.crackles==='yes',d.quiet==='yes',pulse>100,t>37.8,crp>30];
    const complete = ['runny','short','crackles','quiet'].every(k => ['yes','no'].includes(d[k])) && t!=null && pulse!=null && crp!=null;
    if (complete) {
      const score=findings.filter(Boolean).length, value = score===0?0.7:score<3?3.8:18.2;
      return cards('lung','肺炎','组合分层','7 项症状、体征及 CRP 合计 '+score+' 分。百分比是欧洲基层急性咳嗽成人对应分层中影像证实肺炎的比例。','听诊应来自医务人员。病情加重或低氧时优先评估严重度。','crp',{value,measure:'同类研究人群中的肺炎比例'});
    }
    if (crp!=null) {
      const value=crp<20?3:crp<=30?5:crp<=50?7:crp<=100?15:35;
      return cards('lung','肺炎','按 CRP 分层','CRP 为 '+crp+' mg/L。在欧洲基层急性咳嗽成人队列，与这一 CRP 范围相同的一组中，约有 '+value+'% 经影像发现肺炎。','CRP 受病程影响，不能确定病原。可补听诊或在医生判断下做胸部影像。','crp',{value,measure:'同类研究人群中的肺炎比例'});
    }
    return cards('lung','肺炎','研究人群基线','欧洲基层门诊 2,820 名急性咳嗽成人中，140 人有影像学肺炎。这个起点未按个人体征、季节或地区校准。','可比较加入 CRP、听诊或胸部影像后判断如何改变。','crp',{value:5,measure:'研究队列总体比例'});
  }
  function throat(d) {
    if (d.strep === 'pos' || d.strep === 'neg') return cards('throat','A 组链球菌咽炎',d.strep==='pos'?'咽拭子抗原检出':'咽拭子抗原未检出',
      d.strep==='pos'?'急性咽炎伴抗原阳性支持链球菌病因。无相符症状时需考虑携带状态。':'阴性降低可能性。对有症状的 3 岁及以上儿童和青少年，通常需用咽培养复核阴性抗原。','带检测结果由医生决定是否需要抗生素。','strep');
    const m=ageMonths(d), t=num(d,'temp');
    if (m==null || m<180 || d.sore!=='yes') return cards('throat','A 组链球菌咽炎','尚难量化','本页 Centor 分层仅用于 15 岁及以上、因急性咽痛就诊的人群。','有相符症状时可咨询是否需要咽拭子检测。','centor');
    const feverItem=t!=null && t>38 || d.centorFever==='yes' ? 1 : d.centorFever==='no'?0:null;
    const items=[feverItem,...[['cough','no'],['nodes','yes'],['exudate','yes']].map(([k,y])=>!d[k]?null:Number(d[k]===y))];
    const missing=items.filter(x=>x===null).length, score=items.reduce((a,x)=>a+(x||0),0), rates=[7,12,21,38,57];
    if(missing) return cards('throat','A 组链球菌咽炎','查体资料待补','Centor 四项中有 '+missing+' 项未知；可能落在 '+score+'–'+(score+missing)+' 分。未查的体征保留未知。','补问咳嗽和发热史，核实扁桃体渗出及颈前淋巴结压痛。','centor');
    return cards('throat','A 组链球菌咽炎','Centor 研究分层','总分 '+score+'。美国急性咽痛就诊人群中，同分者的链球菌检测阳性率约 '+rates[score]+'%。','如需明确诊断，由医生选择抗原或咽培养；评分本身不能决定抗生素。','centor',{value:rates[score],measure:'同分研究人群的检测阳性率'});
  }
  function diagnoses(d) {
    const c=context(d), list=[];
    if (d.cough==='yes' || d.short==='yes' || d.xray && d.xray!=='unknown' || num(d,'crp')!=null) list.push(pneumonia(d));
    for (const k of ['flu','covid']) if(c.resp || d[k] || d[k+'PCR'] || num(d,k+'Prior')!=null) list.push(viral(d,k));
    if(d.sore==='yes'||d.strep) list.push(throat(d));
    if(d.urinary==='yes'||d.flank==='yes'||d.urine) list.push(cards('urine','尿路感染 / 肾盂肾炎',d.urine==='pos'?'尿检有线索':'需结合症状',
      (d.urine==='pos'?'白细胞或亚硝酸盐阳性可提供线索，单独阳性也可见于污染或无症状菌尿。':d.urine==='neg'?'尿筛查阴性不能完全排除感染。':'尿痛、尿频或腰肋痛有助于定位。')+' 发热伴腰痛尤其需要评估肾盂肾炎。','由医生评估尿培养和药敏，条件允许时在使用抗生素前留样。','urine'));
    if(d.gi==='yes') list.push(cards('gut','急性胃肠炎','症状可相容','腹泻或呕吐可见于胃肠道感染，也可伴随其他疾病。','观察能否进水和排尿。明显腹痛、血便或脱水需要就医。','gut'));
    const bacteria = d.wbc!=null && d.wbc!=='' || d.neut!=null && d.neut!=='' || num(d,'crp')!=null || num(d,'anc')!=null;
    if (bacteria) list.push(cards('blood','血液检查的解释','非特异性证据',
      ['wbc','neut','anc','crp'].filter(k=>num(d,k)!=null).map(k=>({wbc:'白细胞 ',neut:'中性粒细胞 ',anc:'中性粒细胞绝对值 ',crp:'CRP '}[k])+num(d,k)+({wbc:' ×10⁹/L',neut:'%',anc:' ×10⁹/L',crp:' mg/L'}[k])).join('，')+'。请按检验单的年龄参考范围解读。单项升高不能确定细菌感染，正常值也不能排除严重感染。','结合感染部位、病程、病原学与生命体征。','nhc'));
    if(!list.length) list.push(cards('unknown','发热原因待明','证据不足',c.fever?'体温或病史支持发热。多种感染及非感染性疾病都可发热，仅凭体温不能分配各自的概率。':'填入已知资料即可开始。单有年龄、性别或正常体温不能判定发热病因。','先核实危险信号和年龄，再补充最突出的局部症状。','nhc'));
    const priority=x=> x.test || x.status.includes('检出') && !x.status.includes('未检出') || x.status==='影像支持' || x.status==='结果不一致' ? 3 : x.value!=null || x.scenarios ? 2 : x.id==='blood'?1:0;
    return list.sort((a,b)=>priority(b)-priority(a));
  }
  function medicines(d,tr) {
    const {m,ill,resp,fever,risk,hours}=context(d), out=[];
    const add=(name,detail,src)=>out.push({name,detail,src});
    if(tr.level===3) { add('先急诊处理','带上已用药的名称、剂量与时间，以及检查报告。当前不要为试用退热药或等待病原结果延误就医。','urgent');return out; }
    if(invalid(d).length){add('先核对输入','生命体征或检验数值存在录入问题。核对数值前暂缓生成用药参考。','urgent');return out;}
    if(!ill){add('先明确需要缓解的症状','补充发热、疼痛、腹泻或其他不适，以及年龄、既往病史和用药情况。','nhc');return out;}
    if(fever || resp) {
      if(m==null) add('先核实年龄','成人和儿童的适用药物、剂量及剂型不同。先确认年龄和实际使用的制剂。','par');
      else if(m<216) add('儿童退热与舒适护理','有明显不适时由儿科医生或药师根据月龄、体重和制剂浓度选对乙酰氨基酚或布洛芬。避免自行交替给药；儿童病毒感染避免阿司匹林。','child');
      else if(d.preg==='yes') add('孕期或产后用药','发热请当日联系产科或医生。孕期常优先评估对乙酰氨基酚；避免自行使用布洛芬。','par');
      else {
        if(d.apap==='clear' && d.preg==='no' && d.chronic==='no' && d.preparation==='plain500') add('对乙酰氨基酚 · 0.5 g 普通片说明书','有发热不适或疼痛时，所引制剂成人单次 1 片（500 mg）；持续不适可间隔 4–6 小时再用，24 小时至多 4 片（2 g）。自行退热最多 3 天。仅对应这一规格与剂型，核对手中药盒并避免与含同成分药品叠加。','parLabel');
        else if(d.apap==='clear') add('对乙酰氨基酚 · 对症','有发热不适或疼痛时可考虑单方普通片，按所持制剂说明书使用。核对复方感冒药成分及 24 小时累计量；自行退热一般不超过 3 天。','par');
        else add('对乙酰氨基酚 · 待核药史',d.apap==='risk'?'已报告可能的用药风险，先请药师或医生核对；过敏者避免使用。':'先核对过敏、肝肾病、低体重、长期大量饮酒及正在使用的含相同成分药物。','par');
        if(d.nsaid==='clear' && d.preg==='no' && d.dehydrated==='no' && d.chronic==='no')
          add('布洛芬 · 备选','仍有明显不适时，可按单方制剂说明书选择。避免与其他非甾体抗炎药同服；出现脱水应重新核对适用性。','ibu');
        else add('布洛芬 · 需核对',d.nsaid==='risk'?'已报告可能的禁忌或相互作用，请暂缓自行使用。':'需核对妊娠、肾病、脱水、消化道溃疡或出血、心血管病、抗凝药及既往对该类药物的反应。','ibu');
      }
    }
    const fluConfirmed=d.flu==='pos'||d.fluPCR==='pos';
    if(fluConfirmed || resp && (d.ache==='yes'||d.flu==='neg'||d.fluPrior||risk)) {
      const text=risk || d.worse==='yes'?'重症高危或病情进展时应尽快联系医生评估奥司他韦等治疗；可在核酸回报前开始，超过 48 小时仍值得评估。':
        hours==null?'补充起病时间和重症风险，供医生判断是否使用奥司他韦等抗病毒药。':hours<=48?'起病在 48 小时内，可与医生讨论奥司他韦等药物的预期获益与不良反应。':'普通轻症超过 48 小时后早期用药获益变小；若恶化或属高危，请尽快评估。';
      add('流感抗病毒药 · 医生评估',text,'antiviral');
    }
    if(d.covid==='pos'||d.covidPCR==='pos') add('新冠抗病毒药 · 医生评估','高危患者应尽早联系医生。奈玛特韦/利托那韦通常需在起病 5 天内开始，处方前核对相互作用及肝肾功能。','covRx');
    if(d.strep==='pos') add('链球菌咽炎 · 抗菌治疗','症状与阳性检测相符时，医生通常评估青霉素或阿莫西林；先核对过敏史。','strep');
    else if(d.xray==='infiltrate'||d.flank==='yes'||d.urinary==='yes') add('抗菌治疗 · 医生评估','需根据感染部位、严重度、过敏史及当地耐药情况决定是否用药、选药和疗程。不要凭血常规自行选抗生素。',d.xray==='infiltrate'?'pneumonia':'urine');
    if(d.gi==='yes') add('口服补液盐','能饮水时可按包装要求准确配制，小口频饮；持续不能进水、尿量明显减少或血便时就医。','gut');
    if(!out.length) add('支持治疗','能饮水时少量多次补水，记录病情和已用药；由医生按症状及检查明确下一步。','nhc');
    return out;
  }
  function assess(d) {
    const tr=triage(d);
    const showDiseaseEstimates = tr.level !== 3 && invalid(d).length === 0;
    return {triage:tr, diagnoses:showDiseaseEstimates ? diagnoses(d) : [], meds:medicines(d,tr)};
  }
  return {ranges,invalid,ageMonths,posterior,assess,redFlags};
})();
if (typeof module !== 'undefined' && module.exports) module.exports=Clinic;
