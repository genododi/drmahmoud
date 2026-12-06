export const hasValue=value=>value!==null&&value!==undefined&&value!==''&&!(Array.isArray(value)&&!value.length);
export const labelFor=key=>String(key).replace(/_/g,' ').replace(/([a-z0-9])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
// Readable labels for stored field names (printouts and the patient portal).
export const FIELD_LABELS={dob:'Date of birth',contact:'Phone',age:'Age',gender:'Sex',email:'Email',occupation:'Occupation',address:'Address',city:'City',allergies:'Allergies',chiefComplaint:'Chief complaint',history:'History',insurancePolicyLevel:'Insurance level',insuranceCardNo:'Insurance card',lastVisit:'Last visit',oldGlasses:'Old glasses',externalUhid:'Hospital ID',referralDoctor:'Referring doctor',referralContact:'Referral contact',referralEmail:'Referral email',glassesType:'Glasses type',pd:'PD',add_power:'ADD',selectedTests:'Required tests',customTests:'Additional tests',panelType:'Panel',fitnessStatus:'Fitness status',fitnessNotes:'Fitness notes',referredTo:'Referred to',followup_date:'Follow-up',date_prescribed:'Prescribed',preOpDiagnosis:'Pre-op diagnosis',postOpDiagnosis:'Post-op diagnosis',iolDetails:'IOL details','Patient details':'Patient details',glasses:'Glasses prescription',lab:'Laboratory',investigation:'Investigation',examination:'Examination',medication:'Medication',treatment:'Treatment plan',surgery:'Surgery',report:'Report'};
export const fieldLabel=key=>FIELD_LABELS[key]||labelFor(key);
export function valueText(value){
  if(!hasValue(value))return '';
  if(typeof value==='boolean')return value?'Yes':'No';
  if(Array.isArray(value))return value.map(valueText).filter(Boolean).join('\n');
  if(typeof value==='object')return Object.entries(value).filter(([key,v])=>!key.startsWith('_')&&hasValue(v)).map(([key,v])=>`${labelFor(key)}: ${valueText(v)}`).join('\n');
  return String(value);
}
export function eyeValue(value,side){
  if(!value||typeof value!=='object'||Array.isArray(value))return '';
  const aliases=side==='right'?['right','OD','od','rightEye']:['left','OS','os','leftEye'];
  const key=aliases.find(key=>hasValue(value[key]));return key?valueText(value[key]):'';
}
export function identityFor(record={},patient,options={}){
  const object=typeof patient==='object'&&patient?patient:{};
  return {name:object.name||object.patientName||(typeof patient==='string'?patient:'')||record.patientName||'',
    id:options.patientId??object.patientId??object.id??record.patientId??record.patient_id??null};
}
export const eyeRows=exam=>[
  ['Unaided VA','حدة الإبصار بدون تصحيح',exam.unaided_va],
  ['Old glasses','النظارة السابقة',exam.old_glasses],
  ['Autorefraction','القياس الآلي',exam.autorefraction],
  ['Subjective refraction','التصحيح الذاتي',exam.subjective],
  ['IOP (mmHg)','ضغط العين (mmHg)',exam.iop],
  ['Lids & lashes','الجفون والرموش',exam.lids],
  ['Adnexa & orbit','ملحقات العين والحجاج',exam.adnexa],
  ['Anterior segment','الجزء الأمامي',exam.anterior_segment||exam.anteriorSegment],
  ['Pupils','الحدقة',exam.pupils],
  ['Ocular motility','حركة العين',exam.ocular_motility],
  ['Posterior segment','قاع العين',exam.posterior_segment||exam.posteriorSegment],
  ['Neuro-ophthalmic','الفحص العصبي البصري',exam.neuro_ophthalmic],
  ...[
    ['pinholeVa','Pinhole VA','حدة الإبصار بالثقب'],['nearVa','Near vision','الرؤية القريبة'],['nearAdd','Near addition (D)','إضافة القريب (D)'],
    ['tonometryMethod','Tonometry method','طريقة قياس الضغط'],['pachymetry','Pachymetry (µm)','سمك القرنية (µm)'],['gonioscopy','Gonioscopy','فحص الزاوية'],['fingerTension','Finger tension','التوتر بالجس'],['cupDiscRatio','Cup-to-disc ratio','نسبة الحفرة إلى القرص'],
    ['endothelialCellDensity','Endothelial cell density (cells/mm²)','كثافة الخلايا البطانية (cells/mm²)'],['anteriorChamberDepth','Anterior chamber depth (mm)','عمق الغرفة الأمامية (mm)'],['colourVision','Colour vision','رؤية الألوان'],['coverTest','Cover test','اختبار التغطية'],
    ['conjunctiva','Conjunctiva','الملتحمة'],['cornea','Cornea','القرنية'],['anteriorChamber','Anterior chamber','الغرفة الأمامية'],['lens','Lens','العدسة'],['vitreous','Vitreous','الجسم الزجاجي'],['retina','Retina','الشبكية'],['opticDisc','Optic disc','القرص البصري'],
  ].map(([key,label,ar])=>[label,ar,exam[key]]),
].filter(([, ,value])=>hasValue(value)).map(([label,ar,value])=>({label,ar,right:eyeValue(value,'right'),left:eyeValue(value,'left'),unassigned:!eyeValue(value,'right')&&!eyeValue(value,'left')?valueText(value):''}));
export function latestExam(examinations,patientId){
  return examinations.filter(record=>!record._deleted&&String(record.patientId)===String(patientId)).sort((a,b)=>String(b.date||b.createdAt||'').localeCompare(String(a.date||a.createdAt||'')))[0]||null;
}
export function reportBlocks(record={}){
  const flags=record.sectionInclusion||{},excluded=new Set(['Patient Demographics','Referring / Attending Physician','Referring Physician']);
  const include=key=>flags[key]!==false&&!excluded.has(key);
  const blocks=[];
  const push=(title,body,key=title)=>{if(hasValue(body)&&include(key))blocks.push({title,body:valueText(body)});};
  if(record.pdfBlocks?.length){
    for(const block of record.pdfBlocks){if(block.type==='clinicalAppendix'&&flags.__clinicalAppendix__===false)continue;push(block.title||'',block.body,block.inclusionKey||block.title||'__freeform__');}
  }else{
    for(const [key,value]of Object.entries(record.sections||{}))push(key,value);
    push('',record.freeformContent||record.content,'__freeform__');
    if(!blocks.length)push('Summary',record.summary,'__freeform__');
  }
  if(record.doctorNotes&&!blocks.some(b=>b.body.includes(record.doctorNotes)))push('Additional Notes',record.doctorNotes,'__doctorNotes__');
  return blocks;
}
export function normaliseSearch(value){return String(value||'').normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f]/g,'').replace(/[إأآ]/g,'ا').replace(/ى/g,'ي').toLowerCase().trim();}
