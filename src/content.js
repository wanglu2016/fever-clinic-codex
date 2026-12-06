const Sources = {
  nhc:['国家卫生健康委｜流行性感冒诊疗方案（2025 年版）','临床表现、辅助检查、重症征象与治疗。','https://www.nhc.gov.cn/wjw/ylyjs/202501/ac113876c97c47a7bd8c03c3c05ffa08/files/1741764832851_94226.pdf'],
  crp:['van Vugt 等，BMJ，2013｜急性咳嗽成人的肺炎分层','欧洲基层成人，2,820 人，140 例影像学肺炎。使用 CRP 单项分层或表 4 的七项简化评分。','https://doi.org/10.1136/bmj.f2450'],
  centor:['Fine 等，2012｜Centor 评分大样本验证','美国零售诊所急性咽痛人群。15 岁以上（含 15 岁）按 0 至 4 分分层。','https://pmc.ncbi.nlm.nih.gov/articles/PMC3627733/'],
  fluTest:['Chartrand 等，2012｜传统流感快速抗原性能','汇总敏感度 62.3%，特异度 98.2%。不同年龄、试剂与病程存在异质性。','https://doi.org/10.7326/0003-4819-156-7-201204030-00403'],
  fluTime:['CDC｜流感抗原检测的解释','有相符症状者发病 3–4 天内采样通常更准确。假阴性较常见。','https://www.cdc.gov/flu/hcp/testing-methods/rapidclin.html'],
  covTest:['Dinnes 等，Cochrane，2022｜新冠快速抗原','采用有症状人群汇总值 73.0% / 99.1%；不同试剂、变异株与采样时点会改变结果。','https://pubmed.ncbi.nlm.nih.gov/35866452/'],
  repeat:['FDA｜家用新冠抗原结果与复测','有症状者首次阴性后，间隔 48 小时再次检测。','https://www.fda.gov/medical-devices/coronavirus-covid-19-and-medical-devices/understanding-home-otc-covid-19-antigen-diagnostic-test-results'],
  child:['NICE NG143｜5 岁以下儿童发热','月龄、危险体征、退热与复评。','https://www.nice.org.uk/guidance/ng143/chapter/Recommendations'],
  urgent:['CDC｜流感症状与急症警示','呼吸困难、意识改变、胸痛、病情恶化等。','https://www.cdc.gov/flu/signs-symptoms/index.html'],
  sepsis:['NICE NG253｜16 岁及以上疑似脓毒症评估','社区血压、呼吸及心率等严重度线索。页面实现部分警戒条件。','https://www.nice.org.uk/guidance/ng253'],
  oxygen:['NHS｜家庭指氧仪读数与求助','低氧分级供参考；国内流感指南另列静息空气下 ≤93% 为重型标准之一。','https://www.derbyshirehealthcareft.nhs.uk/application/files/2516/0985/4125/C0719_COVID-Isolating-at-Home-Safety-Netting-Leaflet-Revised-FINAL-171220.pdf'],
  bp:['美国心脏协会｜严重高血压','极高血压的复测、急症症状及就医。','https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings/when-to-call-911-for-high-blood-pressure'],
  neutropenia:['NICE CG151｜中性粒细胞减少性脓毒症','化疗后不适、中性粒细胞严重减少与紧急评估。','https://www.nice.org.uk/guidance/cg151'],
  parLabel:['对乙酰氨基酚 0.5 g 普通片｜中文说明书','示例制剂的规格、给药间隔与每日上限，不能套用到其他剂型。','https://io.ctdm.org.cn/upload/ueditor/file/20231124/1700794168686049408.pdf'],
  pregnancyBP:['NICE NG133｜妊娠高血压','严重高血压的界限与紧急处理。','https://www.nice.org.uk/guidance/ng133'],
  par:['NHS｜成人对乙酰氨基酚','解热镇痛、重复成分、风险人群及说明书。','https://www.nhs.uk/medicines/paracetamol-for-adults/'],
  ibu:['NHS｜成人布洛芬','适应证、药物相互作用、妊娠与禁忌。','https://www.nhs.uk/medicines/ibuprofen-for-adults/'],
  antiviral:['CDC｜流感抗病毒治疗','高危、重症和病情进展时尽早治疗及用药时间窗。','https://www.cdc.gov/flu/hcp/antivirals/summary-clinicians.html'],
  covRx:['CDC｜新冠门诊治疗','抗病毒治疗窗口、适用人群、药物相互作用。','https://www.cdc.gov/covid/hcp/clinical-care/outpatient-treatment.html'],
  strep:['CDC｜A 组链球菌咽炎','病原学诊断、儿童阴性复核及抗菌治疗。','https://www.cdc.gov/group-a-strep/hcp/clinical-guidance/strep-throat.html'],
  pneumonia:['NICE NG250｜肺炎的诊断与处理','肺炎的严重度、辅助检查及治疗。','https://www.nice.org.uk/guidance/ng250'],
  urine:['NICE NG111｜急性肾盂肾炎','尿培养、抗菌药选择与转诊指征。','https://www.nice.org.uk/guidance/ng111/chapter/recommendations'],
  gut:['NHS｜腹泻与呕吐','口服补液与就医条件。','https://www.nhs.uk/symptoms/diarrhoea-and-vomiting/']
};
const yesno=[['yes','有'],['no','无']];
const posneg=[['pos','阳性'],['neg','阴性']];
const safety=[['clear','已核对，上述情况均无'],['risk','至少有一项或可能存在']];
const F = {
  age:['年龄','num',''],unit:['年龄单位',[['yr','岁'],['mo','月龄']]],sex:['性别',[['female','女'],['male','男'],['other','其他 / 不便说明']]],
  temp:['实测体温','num','°C'],spo2:['静息空气下血氧','num','%'],sbp:['收缩压','num','mmHg'],dbp:['舒张压','num','mmHg'],pulse:['静息心率','num','次/分'],rr:['静息呼吸频率','num','次/分'],hours:['距首次症状','num','小时'],
  feverHx:['本次病程中曾 ≥38°C',yesno],chronic:['慢性心肺、肝肾、代谢等疾病',yesno],preg:['妊娠或产后两周内',[['yes','是'],['no','否 / 不适用']]],
  immune:['免疫功能低下',yesno],chemo:['近期接受抗肿瘤化疗',yesno],
  dangerReview:['危险信号核实状态',[['none','已逐项核对，均无']]],
  cough:['咳嗽',yesno],acuteCough:['此次因新发或加重的急性咳嗽就诊',[['yes','是，基层门诊 / 发病 ≤28 天'],['no','否']]],
  cohort:['肺炎研究适用条件',[['yes','本病程首次基层就诊；非孕、免疫正常、近 1 月未用抗生素'],['no','有一项不符合']]],
  sore:['此次因急性咽痛就诊',yesno],ache:['明显肌痛或全身酸痛',yesno],runny:['流涕',yesno],short:['气短或活动后气促',yesno],worse:['症状持续加重或好转后再加重',yesno],dehydrated:['不能正常喝水或尿量明显减少',yesno],
  gi:['腹泻或呕吐',yesno],urinary:['尿痛、尿频或尿急',yesno],flank:['腰肋部疼痛',yesno],
  centorFever:['本次病程中曾 >38°C',yesno],nodes:['查体发现颈前淋巴结压痛',yesno],exudate:['查体发现扁桃体渗出',yesno],
  crackles:['听诊有湿啰音',yesno],quiet:['听诊呼吸音减弱',yesno],
  wbc:['白细胞计数','num','×10⁹/L'],neut:['中性粒细胞比例','num','%'],crp:['C 反应蛋白（CRP）','num','mg/L'],anc:['中性粒细胞绝对值','num','×10⁹/L'],
  flu:['流感传统快速抗原',posneg],fluPCR:['流感核酸',posneg],fluTime:['流感抗原采样条件',[['eligible','有相符症状，起病 4 天内'],['other','不符合或时点不确定']]],fluPrior:['流感检前概率 · 可选','num','%'],
  covid:['新冠快速抗原',posneg],covidPCR:['新冠核酸',posneg],covidTime:['新冠抗原采样条件',[['eligible','采样时有症状'],['other','采样时无症状或不确定']]],covidPrior:['新冠检前概率 · 可选','num','%'],
  strep:['A 组链球菌咽拭子抗原',posneg],xray:['胸片或胸部 CT 报告',[['infiltrate','报告提示新发浸润或实变'],['clear','未见明确浸润'],['other','其他或报告不确定']]],
  urine:['尿试纸（白细胞 / 亚硝酸盐）',[['pos','至少一项阳性'],['neg','两项均阴性']]],
  preparation:['手中对乙酰氨基酚的制剂',[['plain500','单方 0.5 g 普通片，与所引说明书相符'],['other','其他规格 / 复方 / 缓释 / 不确定']]],
  apap:['对乙酰氨基酚风险核对',safety],nsaid:['布洛芬风险核对',safety]
};
Object.entries(Clinic.redFlags).forEach(([k,v])=>F[k]=[v,'flag']);
const Groups=[
  {id:'base',name:'基础信息',title:'基础信息与生命体征',desc:'填入实测值。婴儿请选择月龄，未测的项目留空。',sections:[
    ['', ['age','unit','sex','hours','temp','spo2','sbp','dbp','pulse','rr','feverHx']],
    ['重点人群',['chronic','preg','immune','chemo']],
    ['危险信号',['severeBreath','confusion','chest','rash','collapse','dangerReview']]]},
  {id:'sym',name:'症状查体',title:'症状与查体',desc:'“无”表示已经核实。未经询问或查体的项目可以留空。',sections:[
    ['呼吸道与病程',['cough','acuteCough','cohort','sore','ache','runny','short','worse','dehydrated']],
    ['其他部位',['urinary','flank','gi']],['门诊查体',['centorFever','nodes','exudate','crackles','quiet']]]},
  {id:'lab',name:'抽血',title:'血液检查',desc:'照检验单录入已有项目，留意报告单位。CRP 是单独的炎症指标。',sections:[
    ['', ['wbc','neut','crp','anc']]]},
  {id:'virus',name:'病原检测',title:'病原检测',desc:'抗原与核酸分开记录。检前概率可留空，页面会列出三种假设供比较。',sections:[
    ['流感',['flu','fluPCR','fluTime','fluPrior']],['新冠',['covid','covidPCR','covidTime','covidPrior']],['链球菌',['strep']]]},
  {id:'other',name:'影像与尿检',title:'影像与尿检',desc:'按报告结论选择。影像可以帮助定位感染，病原仍需结合其他证据判断。',sections:[
    ['', ['xray','urine']]]},
  {id:'drug',name:'用药史',title:'核对用药条件',desc:'请把正在使用的复方感冒药、止痛药和长期处方药一并核对。',sections:[
    ['对乙酰氨基酚：过敏、肝肾病、体重低于 50 kg、长期大量饮酒、已服同成分药或有潜在相互作用',['apap','preparation']],
    ['布洛芬：过敏或服药后喘息、胃溃疡或出血、心肝肾病、抗凝药、其他非甾体抗炎药',['nsaid']],
    ['与选药有关的情况',['preg','dehydrated','chronic']]]}
];
const normalAdult={unit:'yr',dangerReview:'none',chronic:'no',preg:'no',immune:'no',chemo:'no',dehydrated:'no',worse:'no'};
const Examples=[
  {id:'cough',name:'成人发热伴咳嗽',desc:'从首诊、抽血到胸片，看肺炎判断怎样变化。',focus:1,frames:[
    ['首诊测量','base',{...normalAdult,age:34,sex:'female',temp:38.6,spo2:97,sbp:118,dbp:76,pulse:96,rr:18,hours:36,cough:'yes',acuteCough:'yes',cohort:'yes'}],
    ['加入抽血','lab',{wbc:11.2,neut:77,crp:68}],
    ['加入胸片','other',{xray:'infiltrate'}]]},
  {id:'flu',name:'流感季的阴性抗原',desc:'高检前概率时，一次阴性还剩下多少可能？',focus:1,frames:[
    ['病史与体温','base',{age:69,unit:'yr',temp:39.1,spo2:96,hours:24,ache:'yes',cough:'yes',fluPrior:60}],
    ['抗原阴性','virus',{flu:'neg',fluTime:'eligible'}],['核酸阳性','virus',{fluPCR:'pos'}]]},
  {id:'throat',name:'急性咽痛',desc:'先问症状，再看查体和咽拭子分别提供了什么。',focus:1,frames:[
    ['问诊','sym',{age:26,unit:'yr',sore:'yes',temp:38.3,cough:'no'}],
    ['补充查体','sym',{exudate:'yes',nodes:'no'}],['咽拭子阳性','virus',{strep:'pos'}]]},
  {id:'urine',name:'发热伴尿痛',desc:'尿路症状给诊断指出了另一个方向。',focus:0,frames:[
    ['初次测量','base',{age:43,sex:'female',unit:'yr',temp:38.4,spo2:98,hours:12}],
    ['补充症状','sym',{urinary:'yes',flank:'yes'}],['尿检阳性','other',{urine:'pos'}]]},
  {id:'baby',name:'小月龄婴儿发热',desc:'只有月龄和体温，也足以改变就医紧迫程度。',focus:1,frames:[
    ['仅知月龄','base',{age:2,unit:'mo'}],['测得体温','base',{temp:38.1}]]}
];
