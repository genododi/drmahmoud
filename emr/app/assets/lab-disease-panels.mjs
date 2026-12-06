// Disease-driven lab ordering for the Labs form.
// Choosing a disease or indication adds its usual work-up to the order. Every
// suggested test has its own checkbox, so the doctor keeps full control of what
// is actually requested. Test names match the Labs catalogue exactly, so they
// also tick the catalogue checkboxes and print on the lab request unchanged.
// Names outside the catalogue (e.g. imaging, special antibodies) are kept as
// selected tests and print the same way.

const t={
  cbc:'Complete Blood Count (CBC)',esr:'Erythrocyte Sedimentation Rate (ESR)',crp:'C-Reactive Protein (CRP)',
  fbs:'Fasting Blood Sugar (FBS)',rbs:'Random Blood Sugar (RBS)',hba1c:'Hemoglobin A1c (HbA1c)',
  bmp:'Basic Metabolic Panel (BMP)',creat:'Serum Creatinine',egfr:'Estimated GFR (eGFR)',lytes:'Electrolytes (Na, K, Cl, HCO3)',
  calcium:'Calcium',uric:'Uric Acid',urine:'Urinalysis',urineCulture:'Urine Culture & Sensitivity',acr:'Urine Albumin/Creatinine Ratio',
  alt:'ALT (SGPT)',ast:'AST (SGOT)',alp:'Alkaline Phosphatase (ALP)',lipid:'Lipid Profile',
  pt:'PT (Prothrombin Time)',ptt:'PTT (Partial Thromboplastin Time)',inr:'INR',ddimer:'D-Dimer',
  tsh:'TSH',ft4:'Free T4',ft3:'Free T3',thyroidAb:'Thyroid Antibodies (Anti-TPO/Anti-Tg)',cortisol:'Serum Cortisol',
  prolactin:'Prolactin',lhfsh:'LH & FSH',
  ana:'ANA',ena:'ENA Panel',dsdna:'Anti-dsDNA',rf:'Rheumatoid Factor (RF)',ccp:'Anti-CCP',anca:'ANCA (c-ANCA/p-ANCA)',
  ace:'Angiotensin-Converting Enzyme (ACE)',complement:'Complement C3 & C4',
  hiv:'HIV 1/2 Ag/Ab',hbsag:'Hepatitis B Surface Antigen (HBsAg)',hcv:'Hepatitis C Antibody',vdrl:'VDRL / RPR (Syphilis Screen)',
  tpha:'TPHA',igra:'TB Quantiferon / IGRA',toxo:'Toxoplasma IgG/IgM',cmv:'CMV IgG/IgM',rubella:'Rubella IgG/IgM',
  bloodCulture:'Blood Culture & Sensitivity',swab:'Wound/Swab Culture & Sensitivity',stoolOP:'Ova & Parasites Examination',
  vitD:'Vitamin D (25-OH)',bloodGroup:'Blood Group, Rh & Antibody Screen',
  hlab27:'HLA-B27',lysozyme:'Serum Lysozyme',ocularPcr:'Aqueous/Vitreous PCR Panel',ocularCulture:'Ocular Culture & Sensitivity',
  ecg:'ECG / EKG',echo:'Echocardiography',cxr:'Chest X-ray',
  // Not in the catalogue; kept as named tests.
  carotid:'Carotid Doppler Ultrasound',trab:'TSH Receptor Antibody (TRAb)',aqp4:'Anti-AQP4 (NMO-IgG) Antibody',mog:'Anti-MOG Antibody',
  achr:'Anti-AChR Antibodies',musk:'Anti-MuSK Antibodies',ctChest:'CT Chest (thymus)',mriOrbits:'MRI Brain & Orbits with contrast',
  mrv:'MR Venography',ctOrbits:'CT Orbits & Sinuses with contrast',cd4:'CD4 Count',homocysteine:'Plasma Homocysteine',
  apl:'Antiphospholipid Antibodies (Lupus anticoagulant, Anticardiolipin)',thrombophilia:'Protein C, Protein S & Antithrombin III',
  mriPituitary:'MRI Pituitary with contrast',scrape:'Corneal Scrape: Gram & KOH Stain',hlab51:'HLA-B51',
  urineReducing:'Urine Reducing Substances (galactosemia screen)',urineCalcium:'24-hour Urine Calcium',
};

export const DISEASE_LAB_PANELS=[
  // Uveitis & inflammation
  {id:'anterior-uveitis',group:'Uveitis & inflammation',name:'Anterior uveitis (recurrent / bilateral)',nameAr:'التهاب القزحية الأمامي',tests:[t.cbc,t.esr,t.crp,t.hlab27,t.vdrl,t.tpha,t.igra,t.ace,t.cxr]},
  {id:'granulomatous-uveitis',group:'Uveitis & inflammation',name:'Granulomatous / posterior / panuveitis',nameAr:'التهاب العنبية الحبيبي / الخلفي',tests:[t.cbc,t.esr,t.crp,t.vdrl,t.tpha,t.igra,t.ace,t.lysozyme,t.calcium,t.cxr,t.toxo,t.hiv,t.ana,t.urine]},
  {id:'jia-uveitis',group:'Uveitis & inflammation',name:'JIA-associated uveitis (child)',nameAr:'التهاب العنبية المصاحب لروماتويد الأطفال',tests:[t.ana,t.rf,t.hlab27,t.cbc,t.esr,t.crp]},
  {id:'behcet',group:'Uveitis & inflammation',name:'Behçet disease',nameAr:'مرض بهجت',tests:[t.cbc,t.esr,t.crp,t.hlab51,t.urine,t.creat,t.alt,t.ast,t.igra,t.hbsag,t.hcv,t.hiv]},
  {id:'vkh',group:'Uveitis & inflammation',name:'Vogt-Koyanagi-Harada (VKH)',nameAr:'متلازمة فوجت-كوياناجي-هارادا',tests:[t.cbc,t.esr,t.crp,t.vdrl,t.tpha,t.igra,t.ace,t.cxr,t.fbs,t.lytes]},
  {id:'sarcoidosis',group:'Uveitis & inflammation',name:'Ocular sarcoidosis',nameAr:'الساركويد العيني',tests:[t.ace,t.lysozyme,t.calcium,t.urineCalcium,t.cxr,t.cbc,t.alt,t.alp,t.creat]},
  {id:'tb-uveitis',group:'Uveitis & inflammation',name:'Tubercular uveitis',nameAr:'التهاب العنبية الدرني',tests:[t.igra,t.cxr,t.cbc,t.esr,t.hiv,t.alt,t.ast,t.creat]},
  {id:'syphilitic-uveitis',group:'Uveitis & inflammation',name:'Syphilitic uveitis',nameAr:'التهاب العنبية الزهري',tests:[t.vdrl,t.tpha,t.hiv,t.cbc]},
  {id:'retinal-vasculitis',group:'Uveitis & inflammation',name:'Retinal vasculitis',nameAr:'التهاب أوعية الشبكية',tests:[t.cbc,t.esr,t.crp,t.ana,t.dsdna,t.anca,t.ace,t.vdrl,t.tpha,t.igra,t.hiv,t.apl,t.cxr,t.urine]},
  {id:'scleritis',group:'Uveitis & inflammation',name:'Scleritis',nameAr:'التهاب الصلبة',tests:[t.cbc,t.esr,t.crp,t.rf,t.ccp,t.ana,t.anca,t.vdrl,t.tpha,t.hcv,t.urine,t.creat,t.uric,t.cxr]},
  {id:'immunosuppression',group:'Uveitis & inflammation',name:'Before immunosuppression / biologics',nameAr:'قبل العلاج المثبط للمناعة / البيولوجي',tests:[t.cbc,t.alt,t.ast,t.creat,t.fbs,t.urine,t.hbsag,t.hcv,t.hiv,t.igra,t.cxr,t.stoolOP]},
  {id:'systemic-steroids',group:'Uveitis & inflammation',name:'Before high-dose systemic steroids',nameAr:'قبل الكورتيزون الجهازي بجرعات عالية',tests:[t.cbc,t.fbs,t.hba1c,t.lytes,t.igra,t.hbsag,t.stoolOP,t.vitD]},
  // Infection
  {id:'endophthalmitis',group:'Infection',name:'Endophthalmitis',nameAr:'التهاب باطن العين',tests:[t.ocularCulture,t.ocularPcr,t.cbc,t.crp,t.bloodCulture,t.urineCulture,t.fbs]},
  {id:'keratitis',group:'Infection',name:'Microbial keratitis / corneal ulcer',nameAr:'التهاب / قرحة القرنية الميكروبية',tests:[t.scrape,t.ocularCulture,t.fbs,t.hba1c]},
  {id:'orbital-cellulitis',group:'Infection',name:'Orbital cellulitis',nameAr:'التهاب النسيج الحجاجي',tests:[t.cbc,t.crp,t.bloodCulture,t.swab,t.fbs,t.ctOrbits]},
  {id:'cmv-retinitis',group:'Infection',name:'CMV retinitis',nameAr:'التهاب الشبكية بالفيروس المضخم للخلايا',tests:[t.hiv,t.cd4,t.cmv,t.ocularPcr,t.cbc,t.creat]},
  {id:'toxoplasmosis',group:'Infection',name:'Toxoplasma retinochoroiditis',nameAr:'التهاب الشبكية والمشيمية بالتوكسوبلازما',tests:[t.toxo,t.cbc,t.hiv,t.alt,t.ast,t.creat]},
  {id:'arn',group:'Infection',name:'Acute retinal necrosis / viral retinitis',nameAr:'النخر الحاد للشبكية / التهاب الشبكية الفيروسي',tests:[t.ocularPcr,t.hiv,t.vdrl,t.tpha,t.cbc,t.creat,t.egfr]},
  {id:'hzo',group:'Infection',name:'Herpes zoster ophthalmicus',nameAr:'الهربس النطاقي العيني',tests:[t.cbc,t.fbs,t.creat,t.hiv]},
  // Retina & vascular
  {id:'diabetic-retinopathy',group:'Retina & vascular',name:'Diabetic retinopathy / DME',nameAr:'اعتلال الشبكية السكري',tests:[t.fbs,t.hba1c,t.lipid,t.creat,t.egfr,t.acr,t.cbc]},
  {id:'rvo',group:'Retina & vascular',name:'Retinal vein occlusion',nameAr:'انسداد الوريد الشبكي',tests:[t.cbc,t.esr,t.crp,t.fbs,t.hba1c,t.lipid,t.creat,t.lytes,t.urine,t.tsh,t.ecg]},
  {id:'rvo-young',group:'Retina & vascular',name:'Retinal vein occlusion (age < 50 / bilateral)',nameAr:'انسداد الوريد الشبكي (أقل من ٥٠ سنة / بالعينين)',tests:[t.cbc,t.esr,t.crp,t.fbs,t.hba1c,t.lipid,t.pt,t.ptt,t.inr,t.ddimer,t.homocysteine,t.apl,t.thrombophilia,t.ana]},
  {id:'rao',group:'Retina & vascular',name:'Retinal artery occlusion',nameAr:'انسداد الشريان الشبكي',tests:[t.esr,t.crp,t.cbc,t.fbs,t.hba1c,t.lipid,t.pt,t.ptt,t.inr,t.ecg,t.echo,t.carotid]},
  {id:'ocular-ischemic',group:'Retina & vascular',name:'Ocular ischemic syndrome',nameAr:'متلازمة نقص تروية العين',tests:[t.carotid,t.lipid,t.fbs,t.hba1c,t.esr,t.crp,t.ecg,t.echo]},
  {id:'hypertensive',group:'Retina & vascular',name:'Hypertensive retinopathy',nameAr:'اعتلال الشبكية بارتفاع الضغط',tests:[t.creat,t.lytes,t.urine,t.lipid,t.fbs,t.ecg]},
  // Neuro-ophthalmology
  {id:'gca',group:'Neuro-ophthalmology',name:'Giant cell arteritis / arteritic AION',nameAr:'التهاب الشريان ذو الخلايا العملاقة',tests:[t.esr,t.crp,t.cbc,t.fbs,t.alt]},
  {id:'naion',group:'Neuro-ophthalmology',name:'Non-arteritic AION',nameAr:'اعتلال العصب البصري الإقفاري غير الشرياني',tests:[t.esr,t.crp,t.cbc,t.fbs,t.hba1c,t.lipid]},
  {id:'optic-neuritis',group:'Neuro-ophthalmology',name:'Optic neuritis',nameAr:'التهاب العصب البصري',tests:[t.mriOrbits,t.cbc,t.esr,t.crp,t.ana,t.ace,t.vdrl,t.tpha,t.aqp4,t.mog]},
  {id:'iih',group:'Neuro-ophthalmology',name:'Papilloedema / IIH',nameAr:'وذمة الحليمة / ارتفاع الضغط داخل الجمجمة',tests:[t.mriOrbits,t.mrv,t.cbc,t.lytes,t.fbs]},
  {id:'myasthenia',group:'Neuro-ophthalmology',name:'Ocular myasthenia gravis',nameAr:'الوهن العضلي الوبيل العيني',tests:[t.achr,t.musk,t.tsh,t.ft4,t.ctChest]},
  {id:'chiasmal',group:'Neuro-ophthalmology',name:'Chiasmal / pituitary lesion',nameAr:'آفة التصالب البصري / الغدة النخامية',tests:[t.mriPituitary,t.prolactin,t.tsh,t.ft4,t.cortisol,t.lhfsh]},
  // Orbit & external
  {id:'thyroid-eye',group:'Orbit & external',name:'Thyroid eye disease',nameAr:'مرض العين الدرقي',tests:[t.tsh,t.ft4,t.ft3,t.trab,t.thyroidAb,t.cbc,t.alt,t.ast,t.fbs,t.hbsag,t.hcv]},
  {id:'dry-eye-sjogren',group:'Orbit & external',name:'Severe dry eye / Sjögren',nameAr:'جفاف العين الشديد / متلازمة شوجرن',tests:[t.ana,t.ena,t.rf,t.esr,t.cbc,t.tsh]},
  // Surgery & paediatrics
  {id:'cataract-preop',group:'Surgery work-up',name:'Cataract surgery (local anaesthesia)',nameAr:'جراحة المياه البيضاء (تخدير موضعي)',tests:[t.cbc,t.rbs,t.hba1c,t.pt,t.inr,t.hbsag,t.hcv,t.hiv,t.ecg]},
  {id:'ga-preop',group:'Surgery work-up',name:'Vitreoretinal / general anaesthesia surgery',nameAr:'جراحة الشبكية / تخدير كلي',tests:[t.cbc,t.fbs,t.hba1c,t.pt,t.ptt,t.inr,t.creat,t.lytes,t.alt,t.ast,t.hbsag,t.hcv,t.hiv,t.ecg,t.cxr]},
  {id:'paediatric-ga',group:'Surgery work-up',name:'Paediatric EUA / surgery under GA',nameAr:'فحص / جراحة الأطفال تحت التخدير الكلي',tests:[t.cbc,t.pt,t.ptt,t.inr,t.rbs,t.bloodGroup]},
  {id:'congenital-cataract',group:'Surgery work-up',name:'Congenital cataract (aetiology)',nameAr:'المياه البيضاء الخلقية (الأسباب)',tests:[t.toxo,t.rubella,t.cmv,t.vdrl,t.urineReducing,t.calcium,t.rbs]},
];

export const diseaseById=id=>DISEASE_LAB_PANELS.find(item=>item.id===id)||null;
const unique=list=>[...new Set(list.filter(Boolean))];

// Pure state transitions, unit tested.
// `autoTests` remembers which labs a disease added, so removing that disease
// never drops a lab the doctor had already chosen independently.
export function addDisease(form,id){
  const disease=diseaseById(id);
  if(!disease)return form;
  const current=form.selectedTests||[],added=disease.tests.filter(test=>!current.includes(test));
  const diseases=unique([...(form.diseases||[]),id]);
  return {...form,diseases,indication:indicationText(diseases),selectedTests:unique([...current,...disease.tests]),autoTests:unique([...(form.autoTests||[]),...added])};
}
export function removeDisease(form,id){
  const diseases=(form.diseases||[]).filter(item=>item!==id);
  const stillNeeded=new Set(diseases.flatMap(item=>diseaseById(item)?.tests||[]));
  const auto=new Set(form.autoTests||[]);
  const removed=new Set((diseaseById(id)?.tests||[]).filter(test=>auto.has(test)&&!stillNeeded.has(test)));
  return {...form,diseases,indication:indicationText(diseases),selectedTests:(form.selectedTests||[]).filter(test=>!removed.has(test)),autoTests:[...auto].filter(test=>!removed.has(test))};
}
export function toggleTest(form,test,checked){
  const tests=form.selectedTests||[];
  const on=checked??!tests.includes(test);
  return {...form,selectedTests:on?unique([...tests,test]):tests.filter(item=>item!==test)};
}
export function setDiseaseTests(form,id,checked){
  const disease=diseaseById(id);if(!disease)return form;
  const tests=form.selectedTests||[];
  return {...form,selectedTests:checked?unique([...tests,...disease.tests]):tests.filter(test=>!disease.tests.includes(test))};
}
export function indicationText(ids){return ids.map(id=>diseaseById(id)?.name).filter(Boolean).join('; ');}

export function createDiseaseLabPicker({React,useLanguage}){
  const h=React.createElement;
  const groups=[...new Set(DISEASE_LAB_PANELS.map(item=>item.group))];
  return function DiseaseLabPicker({form,setForm}){
    const language=(typeof useLanguage==='function'?useLanguage()?.language:null)||'en';
    const ar=language==='ar';
    const [choice,setChoice]=React.useState('');
    const chosen=(form.diseases||[]).map(diseaseById).filter(Boolean);
    const selected=new Set(form.selectedTests||[]);
    const label=item=>ar?`${item.nameAr} · ${item.name}`:item.name;
    return h('div',{className:'form-section disease-labs'},
      h('h3',{className:'section-title'},ar?'التحاليل المطلوبة حسب المرض':'Required labs by disease'),
      h('div',{className:'form-group'},
        h('label',{className:'form-label',htmlFor:'disease-lab-select'},ar?'اختر المرض أو سبب الطلب — تضاف التحاليل المطلوبة تلقائيًا':'Select a disease or indication — its required labs are added automatically'),
        h('select',{id:'disease-lab-select',className:'form-input',value:choice,onChange:event=>{const id=event.target.value;setChoice('');if(id)setForm(prev=>addDisease(prev,id));}},
          h('option',{value:''},ar?'اختر مرضًا…':'Choose a disease…'),
          groups.map(group=>h('optgroup',{key:group,label:group},
            DISEASE_LAB_PANELS.filter(item=>item.group===group).map(item=>h('option',{key:item.id,value:item.id,disabled:(form.diseases||[]).includes(item.id)},label(item))))))),
      chosen.length===0?h('p',{className:'disease-labs-empty'},ar?'لم يتم اختيار مرض بعد.':'No disease selected yet.'):null,
      chosen.map(item=>{
        const all=item.tests.every(test=>selected.has(test));
        return h('div',{key:item.id,className:'disease-lab-card'},
          h('div',{className:'disease-lab-head'},
            h('strong',{dir:'auto'},label(item)),
            h('span',{className:'disease-lab-count'},`${item.tests.filter(test=>selected.has(test)).length}/${item.tests.length}`),
            h('button',{type:'button',className:'btn-link',onClick:()=>setForm(prev=>setDiseaseTests(prev,item.id,!all))},all?(ar?'إلغاء الكل':'Clear all'):(ar?'تحديد الكل':'Select all')),
            h('button',{type:'button',className:'test-remove','aria-label':(ar?'إزالة ':'Remove ')+item.name,title:ar?'إزالة المرض':'Remove disease',onClick:()=>setForm(prev=>removeDisease(prev,item.id))},'×')),
          h('div',{className:'disease-lab-tests'},
            item.tests.map(test=>h('label',{key:test,className:'test-checkbox disease-lab-test'},
              h('input',{type:'checkbox',checked:selected.has(test),onChange:event=>setForm(prev=>toggleTest(prev,test,event.target.checked))}),
              h('span',null,test)))));
      }),
      chosen.length?h('p',{className:'form-hint'},ar?'راجع التحاليل وألغِ تحديد غير المطلوب قبل الحفظ.':'Review the suggested work-up and untick anything not needed before saving.'):null);
  };
}
