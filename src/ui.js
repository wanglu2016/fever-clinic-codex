(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fmt = n => Number(n.toFixed(1)).toString();
  const pct = n => n>0 && n<0.05 ? '<0.1' : n<100 && n>99.95 ? '>99.9' : fmt(n);
  const sourceLink = k => '<a class="source-link" target="_blank" rel="noopener noreferrer" href="'+esc(Sources[k][2])+'">'+esc(Sources[k][0])+'</a>';
  let frames=[],drafts=new Map(),idx=0,data={},group='base',view='dx',example=null,custom=false;
  let nextAction=null,timer=null;
  const openDx = new Set(); let defaultOpen=true;
  const clean = d => Object.fromEntries(Object.entries(d).filter(([,v])=>v!=='' && v!=null).map(([k,v])=>[k,String(v)]).sort(([a],[b])=>a.localeCompare(b)));
  const dirty = () => JSON.stringify(clean(data))!==JSON.stringify(clean(frames[idx].data));
  function loadExample(e) {
    example=e;custom=false;let running={};frames=e.frames.map(([name,g,addition],i)=>{
      running={...running,...addition};return {name,group:g,data:{...running},parent:i-1};
    });
    drafts=new Map();selectFrame(e.focus,false);
  }
  function blank() {
    example=null;custom=false;drafts=new Map();frames=[{name:'开始记录',group:'base',data:{unit:'yr'},parent:-1}];selectFrame(0,false);
  }
  function selectFrame(i,keep=true) {
    if(keep) {if(dirty()) drafts.set(idx,{...data}); else drafts.delete(idx);}
    idx=i;data={...(drafts.get(i)||frames[i].data)};group=frames[i].group;view='dx';openDx.clear();defaultOpen=true;render();
  }
  function message(s) {byId('notice').textContent=s;clearTimeout(timer);timer=setTimeout(()=>byId('notice').textContent='',2400);}
  function openDialog(title,body) {
    const dialog=byId('modal');byId('dialogTitle').textContent=title;byId('dialogBody').innerHTML=body;
    if(!dialog.open) dialog.showModal();dialog.scrollTop=0;
  }
  function replaceCase(fn) {
    if(dirty() || drafts.size || custom) {
      nextAction=fn;openDialog('结束当前病例？','<p>切换后，当前病例的编辑和阶段记录将清空。</p><div class="dialog-actions"><button class="button ghost" data-action="close">保留当前病例</button><button class="button primary" data-action="confirm">切换病例</button></div>');
    } else {byId('modal').close();fn();}
  }
  function methods() {
    const body='<div class="method"><h3>四条定量路径</h3><p>肺炎使用欧洲急性咳嗽成人队列。只有主诉、只有 CRP、补齐七项体征、取得影像报告，对应四种不同解释。链球菌咽炎使用急性咽痛人群的 Centor 分层。流感和新冠抗原使用贝叶斯公式。</p><h3>检前概率从哪里来？</h3><p>可根据本地区同季节、症状相近的就诊人群与临床评估填写。缺少可靠先验时展示 10%、30%、60% 三个假设。检后赔率等于检前赔率乘以似然比。阳性似然比为敏感度 ÷（1 − 特异度），阴性似然比为（1 − 敏感度）÷ 特异度。汇总检测性能是群体估计。页面给出的条件结果并无个体校准或置信区间。</p><h3>怎样读这些结果？</h3><p>肺炎描述感染部位，流感、新冠描述病原，几者可以同时成立。不同卡片的百分比不能相加。血常规、CRP 和症状之间有关联，工具不会把它们当作独立证据连续相乘。没有合适研究时给出定性判断。</p><h3>分诊和用药</h3><p>面向一般急性发热教学。红旗采用部分保守规则，不能排除脓毒症、脑膜炎等危险病因；儿童、妊娠、长期低氧或高海拔等情况需要单独评估。体温、血压、血氧请按正确方法复测；症状危急时立即求助。用药参考区分缓解不适和病因治疗。项目未经临床前瞻性验证。</p><h3>研究、指南与说明书</h3><ul class="source-list">'+Object.values(Sources).map(([name,detail,url])=>'<li><a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(name)+'</a><p>'+esc(detail)+'</p></li>').join('')+'</ul></div>';
    openDialog('方法与来源',body);
  }
  function field(k) {
    const [label,kind,unit]=F[k];const v=data[k]??'';
    if(kind==='flag') return '<label class="flag"><input type="checkbox" data-key="'+k+'" '+(v==='yes'?'checked':'')+'>'+esc(label)+'</label>';
    const id='f-'+k;
    let control;
    if(kind==='num'){
      const [min,max]=Clinic.ranges[k];
      control='<input type="number" step="'+(k==='age'?'1':'any')+'" min="'+min+'" max="'+max+'" id="'+id+'" data-key="'+k+'" value="'+esc(v)+'" placeholder="未填写"><span class="unit">'+esc(unit)+'</span>';
    }else{
      const unknown=k==='unit'?'':('<option value="">'+(['flu','covid','strep','fluPCR','covidPCR','xray','urine'].includes(k)?'未查 / 未知':'未知 / 未核实')+'</option>');
      control='<select id="'+id+'" data-key="'+k+'">'+unknown+kind.map(([val,txt])=>'<option value="'+val+'" '+(String(v)===val?'selected':'')+'>'+esc(txt)+'</option>').join('')+'</select>';
    }
    return '<label class="field" for="'+id+'"><span>'+esc(label)+'</span><span class="wrap '+(kind==='num'?'':'choice')+'">'+control+'</span></label>';
  }
  function renderForm() {
    const g=Groups.find(g=>g.id===group);
    byId('groups').innerHTML=Groups.map(item=>'<button data-group="'+item.id+'" aria-pressed="'+(item.id===group)+'" class="'+(item.id===group?'selected':'')+'">'+esc(item.name)+'</button>').join('');
    byId('form').innerHTML='<div class="group-intro"><h3>'+esc(g.title)+'</h3><p>'+esc(g.desc)+'</p></div>'+g.sections.map(([label,keys])=>'<div class="fieldset">'+(label?'<h4>'+esc(label)+'</h4>':'')+'<div class="grid">'+keys.map(field).join('')+'</div></div>').join('')+
      (group==='lab'?'<p class="inputs-note">白细胞和中性粒细胞可提示炎症反应。若想知道此次抽血是否提高了肺炎的可能，可结合急性咳嗽的主诉查看 CRP 分层。</p>':'')+'<div id="errors"></div>';
  }
  function renderVitals() {
    byId('caseTag').textContent=example?'虚构示例':'自行录入';
    byId('caseName').textContent=example?example.name:'我的病例';
    const age=data.age!=null && data.age!=='' ? data.age+(data.unit==='mo'?' 月龄':' 岁') : '—';
    const sex={male:'男',female:'女',other:'其他'}[data.sex]||'';
    const row=(label,v,u,cls='')=>'<div class="metric"><small>'+label+'</small><strong class="'+cls+'">'+esc(v)+'<span>'+esc(u)+'</span></strong></div>';
    const val=k=>data[k]==null || data[k]===''?'—':data[k];
    byId('vitals').innerHTML=row('实测体温',val('temp'),'°C',Number(data.temp)>=38?'warm':'')+row('静息血氧',val('spo2'),'%')+row('血压',val('sbp')+' / '+val('dbp'),'mmHg')+row('距起病',val('hours'),'小时')+row('年龄 / 性别',age,sex);
  }
  function renderFrames() {
    byId('frames').innerHTML=frames.map((f,i)=>'<button data-frame="'+i+'" '+(i===idx?'aria-current="step"':'')+' class="frame '+(i===idx?'on':'')+'"><b>'+String(i+1).padStart(2,'0')+'</b>'+esc(f.name)+(drafts.has(i)||i===idx&&dirty()?' *':'')+'</button>').join('');
  }
  function dxCard(x,old,opened) {
    let numbers='';
    if(x.value!=null) {
      let compare='';
      if(x.prior!=null && x.scenarios) compare='检前假设 '+fmt(x.prior)+'% · '+x.test;
      else if(old?.value!=null && old.value!==x.value) compare='上一阶段 '+fmt(old.value)+'%（'+old.measure+'）';
      numbers='<div class="measure"><span class="value">'+esc(pct(x.value))+'<small>%</small></span><span class="measure-name">'+esc(x.measure)+'</span><div class="meter" aria-hidden="true"><i style="width:'+x.value+'%"></i></div>'+(compare?'<div class="cmp">'+esc(compare)+'</div>':'')+'</div>';
    }
    if(x.scenarios){
      numbers+='<div class="measure"><div class="cmp">'+esc(x.test)+' · 不同检前假设的演算</div><table class="scenario"><tbody><tr><th scope="row">检前假设</th>'+x.scenarios.map(([p])=>'<td>'+fmt(p)+'%</td>').join('')+'</tr><tr><th scope="row">检后概率</th>'+x.scenarios.map(([,p])=>'<td>'+esc(pct(p))+'%</td>').join('')+'</tr></tbody></table></div>';
    }
    if(!numbers && old?.value!=null && x.id==='lung' && ['影像支持','影像未见浸润'].includes(x.status)) numbers='<p class="stage-info">影像前的研究人群参考值为 '+fmt(old.value)+'%。获得影像后应直接解读报告。</p>';
    return '<details class="diagnosis" data-card="'+x.id+'" '+(opened?'open':'')+'><summary><strong>'+esc(x.name)+'</strong><span class="badge">'+esc(x.status)+'</span></summary><div class="dx-body">'+numbers+'<p>'+esc(x.body)+'</p><p class="next">'+esc(x.next)+'</p>'+sourceLink(x.source)+'</div></details>';
  }
  function result() {
    const a=Clinic.assess(data),t=a.triage,errs=Clinic.invalid(data),modified=dirty();
    const parent=modified?idx:frames[idx].parent;
    const before=parent>=0?Clinic.assess(frames[parent].data):null;
    const oldData=parent>=0 ? frames[parent].data : {};
    const changes=Object.keys({...oldData,...data}).filter(k=>String(data[k]??'')!==String(oldData[k]??''));
    const display=(k,v)=>{
      if(v==null || v==='') return '未知';
      const [,type,unit]=F[k];
      if(Array.isArray(type)) return type.find(([key])=>key===v)?.[1]||v;
      return type==='flag'?'有':String(v)+(unit?' '+unit:'');
    };
    byId('delta').innerHTML=parent<0||!changes.length?'':'<details><summary>相较第 '+(parent+1)+' 阶段，'+changes.length+' 项证据有变化</summary><ul>'+changes.map(k=>'<li><b>'+esc(F[k][0])+'</b>　'+esc(display(k,oldData[k]))+' → '+esc(display(k,data[k]))+'</li>').join('')+'</ul></details>';
    const triageOpen=t.level>=2 || byId('triage').querySelector('details')?.open && byId('triage').dataset.level===String(t.level);
    byId('triage').dataset.level=t.level;
    byId('triage').innerHTML='<details class="triage lv'+t.level+'" '+(triageOpen?'open':'')+'><summary><span>就医分级</span>'+esc(t.title)+'</summary><p>'+esc(t.reasons.join('；'))+'</p><p>'+esc(t.action)+'</p></details>';
    let topNote='';
    if(t.level===3) topNote='立即急诊。'+t.reasons.join('；')+'。'+t.action;
    else if(idx<frames.length-1 && Clinic.assess(frames[frames.length-1].data).triage.level===3) topNote='正在回看早期阶段；最新阶段曾触发立即急诊。请按最新病情处理。';
    byId('historyNote').innerHTML=topNote?'<div class="notice-history" role="alert">'+esc(topNote)+'</div>':'';
    document.querySelectorAll('[data-view]').forEach(b=>{const on=b.dataset.view===view;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
    if(view==='rx') {
      byId('output').innerHTML='<p class="result-copy">按本阶段的年龄、症状、时间窗和用药风险生成。</p>'+a.meds.map(m=>'<article class="med"><h3>'+esc(m.name)+'</h3><p>'+esc(m.detail)+'</p>'+sourceLink(m.src)+'</article>').join('');
    }else if(t.level===3 || errs.length) {
      byId('output').innerHTML='<article class="med"><h3>'+esc(t.level===3?'先处理紧急情况':'先核对异常输入')+'</h3><p>'+esc(t.level===3?'病因仍可继续评估。门诊研究概率无法指导这个阶段的紧急处置。':t.action)+'</p></article>';
    }else {
      byId('output').innerHTML=a.diagnoses.map((x,i)=>dxCard(x,before?.diagnoses.find(y=>y.id===x.id),openDx.has(x.id)||defaultOpen&&i===0)).join('')+'<p class="subnote">各诊断可重叠，百分比不能相加。</p>';
    }
    byId('save').disabled=!modified || errs.length>0;
    byId('recordNote').textContent=modified?'当前修改已参与判断，尚未记入轨迹。':'编辑任意项目后，可保存为新阶段。';
    byId('errors').innerHTML=errs.length?'<p class="data-error" role="alert">请核对 '+esc(errs.map(k=>F[k][0]).join('、'))+' 的数值、单位与范围。未满 1 岁请输入月龄。</p>':'';
    document.querySelectorAll('.field').forEach(el=>{const input=el.querySelector('[data-key]');const bad=errs.includes(input.dataset.key);el.classList.toggle('invalid',bad);input.setAttribute('aria-invalid',bad);});
  }
  function render(){renderVitals();renderFrames();renderForm();result();}
  function edited(el) {
    const k=el.dataset.key;if(!k) return;
    const value=el.type==='checkbox'?(el.checked?'yes':''):el.validity?.badInput?'输入无效':el.value;
    if(value==='') delete data[k];else data[k]=value;
    if(k==='dangerReview' && value==='none') {
      for(const key of Object.keys(Clinic.redFlags)){delete data[key];const cb=document.querySelector('[data-key="'+key+'"]');if(cb) cb.checked=false;}
    } else if(k in Clinic.redFlags && value==='yes'){
      delete data.dangerReview;const control=document.querySelector('[data-key="dangerReview"]');if(control) control.value='';
    }
    renderVitals();renderFrames();result();
  }
  byId('form').addEventListener('input',e=>edited(e.target));
  byId('output').addEventListener('click',e=>{
    const summary=e.target.closest('summary');if(!summary)return;
    const dx=summary.parentElement;
    if(defaultOpen){byId('output').querySelectorAll('details[open]').forEach(d=>openDx.add(d.dataset.card));defaultOpen=false;}
    if(dx.open)openDx.delete(dx.dataset.card);else openDx.add(dx.dataset.card);
  });
  function save() {
    if(!dirty()||Clinic.invalid(data).length) return;
    const base=frames[idx].data,changed=Object.keys({...data,...base}).filter(k=>String(data[k]??'')!==String(base[k]??''));
    const name=changed.length===1?F[changed[0]][0]:'更新'+Groups.find(g=>g.id===group).name;
    frames.push({data:{...data},parent:idx,group,name});drafts.delete(idx);custom=true;selectFrame(frames.length-1,false);message('已记录本阶段，可在证据轨迹中回看。');
  }
  byId('modal').addEventListener('close',()=>{nextAction=null;});
  document.addEventListener('click',e=>{
    const el=e.target.closest('button');if(!el)return;
    if(el.dataset.group){group=el.dataset.group;renderForm();result();return;}
    if(el.dataset.view){view=el.dataset.view;result();return;}
    if(el.dataset.frame!=null){selectFrame(Number(el.dataset.frame));return;}
    if(el.dataset.example){const ex=Examples.find(x=>x.id===el.dataset.example);replaceCase(()=>loadExample(ex));return;}
    switch(el.dataset.action){
      case 'examples':openDialog('选择示例病例','<p class="reading">选择一个虚构病例，再点选证据轨迹中的不同阶段。</p>'+Examples.map(x=>'<button class="example-choice" data-example="'+x.id+'"><strong>'+esc(x.name)+'</strong><span>'+esc(x.desc)+'</span></button>').join(''));break;
      case 'new':replaceCase(blank);break;
      case 'confirm':{const fn=nextAction;nextAction=null;byId('modal').close();fn?.();break;}
      case 'basic':group='base';renderForm();result();document.getElementById('workspace').scrollIntoView();break;
      case 'save':save();break;
      case 'methods':methods();break;
      case 'close':byId('modal').close();break;
    }
  });
  document.querySelector('.entry .panel-heading').insertAdjacentHTML('beforeend','<a class="mobile-jump" href="#results">查看判断</a>');
  loadExample(Examples[0]);
})();
