// Translate complete recorded phrases. Partial replacements can change the meaning
// of a qualification or a negative instruction in a clinician's free text.
const prescriptionPhrases = new Map(Object.entries({
  bid:'مرتين يوميًا', tid:'ثلاث مرات يوميًا', qid:'أربع مرات يوميًا',
  prn:'عند الحاجة', 'once daily':'مرة واحدة يوميًا', 'twice daily':'مرتين يوميًا',
  'at bedtime':'قبل النوم', 'as needed':'عند الحاجة',
  'right eye':'العين اليمنى', 'left eye':'العين اليسرى',
  'both eyes':'كلتا العينين', 'until follow-up':'حتى موعد المتابعة',
  'until finished':'حتى انتهاء العلاج', continuous:'بصفة مستمرة',
  'shake well before use':'تُرج العبوة جيدًا قبل الاستخدام',
  'warm compresses':'كمادات دافئة', 'cold compresses':'كمادات باردة',
  'lid hygiene':'تنظيف الجفون', 'artificial tears':'دموع صناعية',
}));
const arabicDigits = value => String(value).replace(/\d/g, digit => '٠١٢٣٤٥٦٧٨٩'[digit]);
const englishDigits = value => value.replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));

// Match the whole dosage field so qualifications and other medicine units survive.
function dropCount(value) {
  const text=englishDigits(String(value ?? '').normalize('NFKC').trim().toLowerCase())
    .replace(/[–—−]/g,'-').replace(/\s+/g,' ');
  if (/^(?:one drop|نقطة واحدة|قطرة واحدة|نقطة|قطرة|1 (?:نقطة|قطرة))$/.test(text)) return '1';
  if (/^(?:two drops|نقطتين|نقطتان|قطرتين|قطرتان)$/.test(text)) return '2';
  const canonical=text.replace(/^drops? (.+)$/, '$1 drops');
  const match=/^(\d+(?:\s*(?:-|to)\s*\d+)?) drops?$/.exec(canonical);
  return match ? match[1].replace(/\s*(?:-|to)\s*/g,'-') : '';
}

function arabicDropCount(count) {
  if (count==='1') return 'نقطة واحدة';
  if (count==='2') return 'نقطتين';
  if (count.includes('-')) return count.split('-').map(arabicDropCount).join(' إلى ');
  return arabicDigits(count)+(Number(count)%100>=3 && Number(count)%100<=10?' نقاط':' نقطة');
}

export function prescriptionArabic(value, translate = text => text) {
  const text=String(value ?? '').trim();
  const key=text.toLowerCase().replace(/\s+/g,' ');
  const drops=dropCount(text);
  if(drops)return arabicDropCount(drops);
  const direct=prescriptionPhrases.get(key);
  if(direct)return direct;
  const interval=/^every (\d+) hours?$/.exec(key);
  if(interval){
    const n=Number(interval[1]);
    if(n===1)return 'كل ساعة';
    if(n===2)return 'كل ساعتين';
    return 'كل '+arabicDigits(interval[1])+(n>=3&&n<=10?' ساعات':' ساعة');
  }
  return translate(text) || text;
}

function durationLine(value, arabic, translate) {
  if(!value)return '';
  if(!arabic)return /^(?:for|until|continuous|لمدة|حتى)\b/iu.test(value) || /^[\u0600-\u06ff]/u.test(value) ? value : 'for '+value;
  const input=englishDigits(value).replace(/^for\s+/i,'');
  const parsed=/^(\d+)\s+(day|week|month)s?$/i.exec(input);
  if(!parsed)return prescriptionArabic(value,translate);
  const count=Number(parsed[1]);
  const units={day:['يوم','يومين','أيام','يومًا'],week:['أسبوع','أسبوعين','أسابيع','أسبوعًا'],month:['شهر','شهرين','أشهر','شهرًا']}[parsed[2].toLowerCase()];
  if(count===1 || count===2)return 'لمدة '+units[count-1];
  const suffix=count%100;
  return 'لمدة '+arabicDigits(parsed[1])+' '+units[suffix>=3&&suffix<=10?2:suffix>=11?3:0];
}

export function medicationTextLines(medication, {arabic=false,translate=text=>text,steroidWarning=''}={}) {
  const clean=value=>String(value??'').trim();
  const local=value=>arabic?prescriptionArabic(value,translate):clean(value);
  const name=clean(medication.name||medication.genericName||medication.generic)||(arabic?'دواء':'Medication');
  const eye=clean(medication.eye||medication.laterality);
  const sides={OD:'العين اليمنى',OS:'العين اليسرى',OU:'كلتا العينين'};
  const side=arabic?(sides[eye.toUpperCase()]||local(eye)):eye;
  const phases=[medication,...(Array.isArray(medication.regimenEntries)?medication.regimenEntries:[])];
  // A taper that changes quantity must still say when to return to one drop.
  const singleIsExplicit=phases.some(phase=>clean(phase?.dosage) && dropCount(phase.dosage)!=='1');
  const lines=phases.filter(Boolean).map((phase,index)=>[
    dropCount(phase.dosage)==='1' && !singleIsExplicit?'':local(phase.dosage),index===0?side:'',local(phase.frequency),
    durationLine(clean(phase.duration),arabic,translate),
  ].filter(Boolean).join(' - ')).filter(Boolean);
  const extra=[medication.instructions,medication.tapering,medication.notes].map(local).filter(Boolean);
  if(steroidWarning)extra.push(steroidWarning);
  return {name,lines:[...lines,...new Set(extra)]};
}

export function createMedicationPrint(pdf) {
  const {GT,Pt,jL,WL,AN,IN,Zt,tt,ZL,WC,NI,NO,ct,mI,iI,L0,Yr,IP,Dr,yl,VN,WR,BAA,g8,Z3A,Kx,qT,filterMedicationDate}=pdf;

  const runs=text=>String(text).match(/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]+(?:\s+[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]+)*|[^\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]+/g)||[];
  function mixedRuns(doc,text,bold=false){
    return runs(text).map(value=>{
      const arabic=VN(value);if(arabic){IP(doc);doc.setFont(Dr,'normal');}else doc.setFont('helvetica',bold?'bold':'normal');
      const rendered=arabic?yl(value):value;
      return {rendered,arabic,width:doc.getTextWidth(rendered)};
    });
  }
  function drawMixed(doc,original,text,x,y,options={}){
    const font=doc.getFont(),parts=mixedRuns(doc,text,font.fontStyle==='bold');
    const width=parts.reduce((sum,part)=>sum+part.width,0);
    let cursor=options.align==='right'?x:options.align==='center'?x+width/2:x+width;
    try{
      for(const part of parts){
        doc.setFont(part.arabic?Dr:'helvetica',part.arabic?'normal':font.fontStyle);
        cursor-=part.width;
        const {maxWidth,align,...rest}=options;
        original.call(doc,part.rendered,cursor,y,{...rest,align:'left'});
      }
      return doc;
    }finally{doc.setFont(font.fontName,font.fontStyle);}
  }

  function shapedText(doc,draw) {
    const original=doc.text;
    doc.text=function(text,...args){
      const hasArabic=Array.isArray(text)?text.some(value=>VN(String(value))):VN(String(text));
      if(!hasArabic)return original.call(this,text,...args);
      if(!Array.isArray(text)&&/[A-Za-z0-9]/.test(String(text)))return drawMixed(this,original,String(text),...args);
      const font=this.getFont();IP(this);this.setFont(Dr,'normal');
      const shaped=Array.isArray(text)?text.map(value=>VN(String(value))?yl(String(value)):value):yl(String(text));
      try{return original.call(this,shaped,...args);}finally{this.setFont(font.fontName,font.fontStyle);}
    };
    const restore=()=>{doc.text=original;};
    try{const result=draw();if(result?.finally)return result.finally(restore);restore();return result;}catch(error){restore();throw error;}
  }
  function letterhead(doc,width,arabic) {
    const fontSize=doc.setFontSize,scale=doc.__pdfFontScale;
    doc.setFontSize=doc.__setFontSizeRaw||fontSize;doc.__pdfFontScale=1;
    try{return shapedText(doc,()=>Pt(doc,width,arabic));}finally{doc.setFontSize=fontSize;doc.__pdfFontScale=scale;}
  }
  function pageRoom(doc,width,arabic,y,needed){
    const bottom=Yr(doc.internal.pageSize.getHeight()).contentMaxY;
    if(y+needed<=bottom)return y;
    doc.addPage();letterhead(doc,width,arabic);return mI(doc,45);
  }

  function writer(doc,{startY,pageWidth,isArabic,patientLabel=''}) {
    let y=startY;
    const width=NO(pageWidth),right=NI+width;
    const prepare=(text,bold=false)=>{
      const arabic=VN(String(text));
      if(arabic){IP(doc);doc.setFont(Dr,'normal');}else doc.setFont('helvetica',bold?'bold':'normal');
      return arabic;
    };
    const wrap=(text,size,bold=false)=>{
      doc.setFontSize(size);prepare(text,bold);
      if(VN(String(text))){
        const result=[];
        for(const paragraph of String(text).split('\n')){
          let current='';
          for(const word of paragraph.split(/\s+/)){
            const candidate=current?current+' '+word:word;
            const measured=mixedRuns(doc,candidate,bold).reduce((sum,part)=>sum+part.width,0);
            if(current&&measured>width-3){result.push(current);current=word;}else current=candidate;
          }
          if(current)result.push(current);
        }
        return result;
      }
      return doc.splitTextToSize(String(text),width-3);
    };
    const height=size=>iI(doc,size*0.352778*1.35);
    const room=needed=>{
      const next=pageRoom(doc,pageWidth,isArabic,y,needed);
      if(next!==y){
        y=next;
        if(patientLabel){
          doc.setFontSize(8);const ar=prepare(patientLabel);
          if(ar)drawMixed(doc,doc.text,patientLabel,right,y,{align:'right'});
          else doc.text(patientLabel,NI,y,{maxWidth:width});
          y+=iI(doc,7);
        }
      }
    };
    const line=(text,{size=10,bold=false}={})=>{
      const lines=wrap(text,size,bold);
      for(const logicalLine of lines){
        room(height(size)+iI(doc,1));doc.setFontSize(size);
        const ar=prepare(logicalLine,bold);
        doc.setTextColor(0);doc.setCharSpace(0);
        if(ar&&/[A-Za-z0-9]/.test(logicalLine))drawMixed(doc,doc.text,logicalLine,right,y,{align:'right',charSpace:0});
        else doc.text(ar?yl(logicalLine):logicalLine,ar?right:NI,y,{align:ar?'right':'left',maxWidth:width,charSpace:0});
        y+=height(size);
      }
    };
    const medication=(record,index,arabicDetails)=>{
      const block=medicationTextLines(record,{arabic:arabicDetails,translate:WR,duration:BAA,steroidWarning:g8(record)?Z3A(arabicDetails):''});
      const name=`${index+1}. ${block.name}`;
      const nameHeight=wrap(name,11,true).length*height(11);
      const bodyHeight=block.lines.reduce((sum,text)=>sum+wrap(text,10).length*height(10),0);
      const availablePage=Yr(doc.internal.pageSize.getHeight()).contentMaxY-mI(doc,45)-iI(doc,8);
      room(Math.min(nameHeight+bodyHeight+iI(doc,6),availablePage));
      line(name,{size:11,bold:true});
      block.lines.forEach(text=>line(text));
      y+=iI(doc,6);
    };
    return {line,medication,gap:()=>{y+=iI(doc,5);},get y(){return y;}};
  }

  async function medicationPDF(records,patient,options={}) {
    const {isArabic=false,arabicMedicationDetails=false,forPrint=false,returnDoc=false,patientId=null,referenceId=null}=options;
    const medications=(Array.isArray(records)?records:[records]).filter(Boolean);
    const id=AN(medications[0],patient,{patientId,referenceId});
    const person=IN(patient,id),doc=GT(options),width=doc.internal.pageSize.getWidth();
    letterhead(doc,width,isArabic);doc.setFontSize(14);doc.setFont('helvetica','bold');
    const title=WC[isArabic?'ar':'en'].medicationPrescription;
    if(VN(title)){IP(doc);doc.setFont(Dr,'normal');}
    doc.text(VN(title)?yl(title):title,ct(width),mI(doc,48),{align:'center',maxWidth:NO(width)});
    const start=await shapedText(doc,()=>jL(doc,person,NI,mI(doc,58),{isArabic,pageWidth:width,recordDate:Zt(options,tt()),patientId:id,referenceId:id,sourceRecord:medications[0]}));
    const out=writer(doc,{startY:start+iI(doc,5),pageWidth:width,isArabic,patientLabel:[person.name,id].filter(Boolean).join(' - ')});
    medications.forEach((record,index)=>out.medication(record,index,isArabic||arabicMedicationDetails));
    const visitInstructions=Kx(medications,options);
    if(visitInstructions.length){out.line(isArabic?'تعليمات الزيارة':'Visit instructions',{bold:true});visitInstructions.forEach(text=>out.line(isArabic?(WR(text)||text):text));}
    doc.setFont('helvetica','normal');
    await shapedText(doc,()=>qT(doc,width,isArabic,id,out.y,{prescriptionSignature:true}));
    return WL(doc,`medication_rx_${ZL(person)}_${Date.now()}.pdf`,{forPrint,returnDoc,previewBuilder:options.previewBuilder,previewOptions:options.previewOptions});
  }

  async function combinedPDF(records=[],title='Medications & Treatments',options={}) {
    const {isArabic=false,arabicMedicationDetails=false,forPrint=false,returnDoc=false,patientId=null,referenceId=null}=options;
    const selected=filterMedicationDate(records,options),doc=GT(options),width=doc.internal.pageSize.getWidth();
    letterhead(doc,width,isArabic);doc.setFontSize(13);doc.setFont('helvetica','bold');
    if(VN(title)){IP(doc);doc.setFont(Dr,'normal');}
    doc.text(VN(title)?yl(title):title.toUpperCase(),ct(width),mI(doc,48),{align:'center',maxWidth:NO(width)});
    const groups=new Map();
    selected.forEach(record=>{const key=String(record.patientId??record.patient_id??record.patientName??'');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(record);});
    let y=mI(doc,58),lastId=patientId??referenceId;
    for(const group of groups.values()){
      const first=group[0],id=AN(first,{name:first.patientName,id:first.patientId??first.patient_id},{patientId,referenceId});
      y=pageRoom(doc,width,isArabic,y,iI(doc,40));
      y=await shapedText(doc,()=>jL(doc,IN(first.patientName||'Unknown Patient',id),NI,y,{isArabic,pageWidth:width,recordDate:Zt(options,tt()),patientId:id,referenceId:id,sourceRecord:first}));
      const out=writer(doc,{startY:y+iI(doc,5),pageWidth:width,isArabic,patientLabel:[first.patientName,id].filter(Boolean).join(' - ')});
      let medicationIndex=0;
      for(const record of group){
        if(record.itemType==='medication')out.medication(record,medicationIndex++,isArabic||arabicMedicationDetails);
        else{
          out.line(record.surgical_treatment||record.surgicalTreatment?(isArabic?'خطة جراحية':'Surgical plan'):(isArabic?'خطة العلاج':'Treatment plan'),{bold:true});
          [record.medical_treatment||record.medicalTreatment,record.surgical_treatment||record.surgicalTreatment,record.investigations,record.followup_date||record.followupDate,record.notes].filter(Boolean).forEach(text=>out.line(text));out.gap();
        }
      }
      const instructions=Kx(group.filter(record=>record.itemType==='medication'),options);
      if(instructions.length){out.line(isArabic?'تعليمات الزيارة':'Visit instructions',{bold:true});instructions.forEach(text=>out.line(isArabic?(WR(text)||text):text));}
      y=out.y+iI(doc,6);lastId=id;
    }
    if(!selected.length){const out=writer(doc,{startY:y,pageWidth:width,isArabic});out.line(isArabic?'لا توجد سجلات محددة':'No records selected.');y=out.y;}
    doc.setFont('helvetica','normal');
    await shapedText(doc,()=>qT(doc,width,isArabic,lastId,y,{prescriptionSignature:groups.size<=1}));
    return WL(doc,`${title.replace(/[^a-z0-9_-]+/gi,'_').toLowerCase()}_${Date.now()}.pdf`,{forPrint,returnDoc,previewBuilder:options.previewBuilder,previewOptions:options.previewOptions});
  }
  return {medicationPDF,combinedPDF};
}
