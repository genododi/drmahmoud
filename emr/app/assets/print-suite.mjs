import {patientPrintPortal,placePortalQr} from './print-portal.mjs';
import {hasValue,valueText,labelFor,fieldLabel,eyeRows,identityFor,reportBlocks} from './clinical-model.mjs';
import {medicationTextLines,prescriptionArabic} from './medication-print.mjs';
import {printBounds} from './print-layout.mjs';

const AR=/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/;
// Keep a signed value, range, fraction, date or percentage together during bidi reordering.
const numericExpression=/\([A-Za-z][A-Za-z0-9 .+/−-]{0,30}\)|[+−-]?[0-9٠-٩۰-۹]+(?:[./:٬٫,–−-][0-9٠-٩۰-۹]+)*(?:[%٪°])?/gu;
const fontRuns=/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]+|[^\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]+/g;
export function visualLine(text,shape,Bidi){
  const rtl=/\p{Script=Arabic}/u.test(text.match(/\p{Letter}/u)?.[0]||'');
  const engine=new Bidi({isInputVisual:false,isInputRtl:rtl,isOutputVisual:true,isOutputRtl:false,isSymmetricSwapping:true});
  const numbers=new Map(),shaped=shape(text);
  let input='',last=0;
  for(const match of shaped.matchAll(numericExpression)){
    input+=shaped.slice(last,match.index);
    numbers.set(input.length,match[0]);input+=match[0].startsWith('(')?'A':'0';last=match.index+match[0].length;
  }
  input+=shaped.slice(last);
  const positions=[],visual=engine.doBidiReorder(input,positions);
  return visual.split('').map((char,index)=>numbers.get(positions[index])??char).join('');
}
const clean=value=>String(value??'').replace(/\r\n/g,'\n').replace(/\u00a0/g,' ').trim();
const normalOptions=options=>typeof options==='boolean'?{isArabic:options}:options||{};
export function createPrintSuite({resolvePrintPortal=patientPrintPortal,encodePortalQr,createPortalQr,DI,Bidi=DI.__bidiEngine__,IP,Dr,yl,We,Oi,L3A,WL,Zt,tt,ZL,WR,phrases={},BAA,g8,Z3A,Kx,filterMedicationDate,translateTitle}){
  const glossary=new Map(Object.entries(phrases).map(([key,value])=>[key.toLowerCase(),value]));
  const exactArabic=text=>glossary.get(text.toLowerCase())||text;
  function typography(doc){
    function parts(text,size,bold=false){
      doc.setFontSize(size);
      const visual=AR.test(text)?visualLine(String(text),yl,Bidi):String(text);
      return (visual.match(fontRuns)||[]).map(text=>{
        const ar=AR.test(text);if(ar){IP(doc);doc.setFont(Dr,'normal');}else doc.setFont('helvetica',bold?'bold':'normal');
        return {ar,rendered:text,width:doc.getTextWidth(text)};
      });
    }
    const measure=(text,size,bold=false)=>parts(text,size,bold).reduce((sum,part)=>sum+part.width,0);
    function wrap(text,width,size,bold=false){
      const lines=[];
      for(const paragraph of String(text).split('\n')){
        if(!paragraph.trim()){lines.push('');continue;}
        let line='';
        for(const word of paragraph.trim().split(/\s+/)){
          const candidate=line?line+' '+word:word;
          if(measure(candidate,size,bold)<=width){line=candidate;continue;}
          if(line){lines.push(line);line='';}
          if(measure(word,size,bold)<=width){line=word;continue;}
          for(const character of Array.from(word)){if(line&&measure(line+character,size,bold)>width){lines.push(line);line='';}line+=character;}
        }
        if(line)lines.push(line);
      }
      return lines;
    }
    function draw(text,x,y,width,size,{bold=false,align,role='body',audit}={}){
      const ar=AR.test(text),spans=parts(text,size,bold),length=spans.reduce((sum,part)=>sum+part.width,0);
      const side=align||(ar?'right':'left');let cursor=side==='right'?x+width-length:side==='center'?x+(width-length)/2:x;
      const left=cursor;doc.setTextColor(20,28,40);doc.setCharSpace(0);
      for(const part of spans){
        doc.setFont(part.ar?Dr:'helvetica',part.ar?'normal':bold?'bold':'normal');
        doc.text(part.rendered,cursor,y,{charSpace:0,isInputVisual:true,isOutputVisual:true,isInputRtl:false,isOutputRtl:false});
        cursor+=part.width;
      }
      if(audit)audit.push({page:doc.internal.getCurrentPageInfo().pageNumber,role,x:left,y:y-size*.35278,width:length,height:size*.35278,text:String(text)});
      return length;
    }
    return {measure,wrap,draw};
  }

  async function document(title,record={},patient,options={}){
    options=normalOptions(options);
    const ar=options.isArabic??record.language==='ar',scale=Math.max(.8,Math.min(1.4,Number(options.fontScale)||1));
    const doc=new DI({unit:'mm',format:'a5',orientation:'portrait'}),width=doc.internal.pageSize.getWidth(),height=doc.internal.pageSize.getHeight(),bounds=printBounds(width,height),{left,right,width:bodyWidth}=bounds;
    const text=typography(doc),audit=options.debugLayout?[]:null,person=identityFor(record,patient,options),date=Zt(options,options.recordDate||record.date||record.date_prescribed||record.datePerformed||record.dateScheduled||String(record.createdAt||'').slice(0,10)||tt());
    const signature=options.signature!==false,limit=height-(signature?48:28);let y=0;
    const draw=(value,x,baseline,w,size,opts={})=>text.draw(clean(value),x,baseline,w,size,{...opts,audit});
    function placeImage(source,format,x,y,width,height,role){
      doc.addImage(source,format,x,y,width,height);
      if(audit)audit.push({page:doc.internal.getCurrentPageInfo().pageNumber,role,x,y,width,height});
    }
    function fixedLines(value,x,start,w,size,{bold=false,align,role='header'}={}){
      const lines=text.wrap(clean(value),w,size,bold),step=size*.35278*1.3;
      lines.forEach((line,index)=>draw(line,x,start+index*step,w,size,{bold,align,role}));return start+lines.length*step;
    }
    function letterhead(){
      let top=15;top=fixedLines(ar?We.nameAr:We.name,left,top,bodyWidth,14,{bold:true,align:'center'});
      for(const value of [ar?We.title1Ar:We.title1,ar?We.title2Ar:We.title2,ar?We.title3Ar:We.title3])top=fixedLines(value,left,top+1,bodyWidth,8,{align:'center'});
      doc.setDrawColor(15,118,110);doc.setLineWidth(.45);doc.line(left,top+2,right,top+2);return top+8;
    }
    let pagePatient=person;
    const pagePatients=[person];
    function newPage(nextPatient=pagePatient){
      pagePatient=nextPatient;pagePatients.push(nextPatient);
      doc.addPage();y=letterhead();
      y=fixedLines(title,left,y,bodyWidth,9,{bold:true,role:'continuation'});
      y=fixedLines([pagePatient.name,pagePatient.id?`ID: ${pagePatient.id}`:''].filter(Boolean).join(' - '),left,y+1,bodyWidth,8,{role:'continuation'})+5;
    }
    function room(needed){if(y+needed>limit)newPage();}
    function paragraph(value,{size=10,bold=false,gap=3,role='body',indent=0,keep=0,align}={}){
      if(!hasValue(value))return;
      size*=scale;const lineHeight=size*.35278*1.4,lines=text.wrap(valueText(value),bodyWidth-indent,size,bold);
      room(Math.min(lines.length*lineHeight+gap,Math.max(keep,limit-y)));
      for(const line of lines){room(lineHeight);draw(line,left+indent,y+size*.35278,bodyWidth-indent,size,{bold,role,align});y+=lineHeight;}
      y+=gap;
    }
    function prescriptionEntry(name, directions) {
      const headingSize=11*scale, detailSize=10*scale, inset=3;
      const heading=text.wrap(name,bodyWidth,headingSize,true);
      const rows=directions.flatMap(line=>text.wrap(line,bodyWidth-inset,detailSize));
      const headingStep=headingSize*.35278*1.4, rowStep=detailSize*.35278*1.4;
      const required=heading.length*headingStep+rows.length*rowStep+2;
      // Move short prescriptions together. Longer ones flow with the medicine
      // name repeated before any directions on the next sheet.
      if(y+required>limit && (required<=limit-62 || y+heading.length*headingStep+rowStep+2>limit))newPage();
      paragraph(name,{size:11,bold:true,gap:1,align:ar?'right':undefined});
      for(const line of rows){
        if(y+rowStep>limit){
          newPage();
          paragraph(name+(ar?' (تابع)':' (continued)'),{size:9,bold:true,gap:1});
        }
        const rightAligned=ar||AR.test(line);
        draw(line,rightAligned?left:left+inset,y+detailSize*.35278,bodyWidth-inset,detailSize,{align:rightAligned?'right':'left'});
        y+=rowStep;
      }
      y+=4;
    }
    function section(label,value,{arLabel,gap=4}={}){
      if(!hasValue(value))return;
      room(13*scale);paragraph(ar&&arLabel?arLabel:label,{bold:true,size:9.3,gap:1,role:'section'});paragraph(value,{gap});
    }
    // Short facts print as one "Label: value" line instead of a heading block.
    function detail(label,value){
      if(!hasValue(value))return;
      const size=9.6*scale,step=size*.35278*1.45,lead=label+':  ',labelWidth=Math.min(text.measure(lead,size,true),bodyWidth*.45);
      const lines=text.wrap(valueText(value),bodyWidth-labelWidth,size);
      room(lines.length*step+1.5);
      draw(lead,left,y+size*.35278,labelWidth,size,{bold:true,role:'section',align:'left'});
      lines.forEach((line,index)=>{draw(line,left+labelWidth,y+size*.35278,bodyWidth-labelWidth,size,{role:'body',align:AR.test(line)?'right':'left'});if(index<lines.length-1)y+=step;});
      y+=step+1.5;
    }
    function heading(label,date){
      room(16*scale);y+=1.5;
      paragraph([label,date].filter(hasValue).join(' — '),{bold:true,size:10.6,gap:1.2,role:'section'});
      doc.setDrawColor(190,214,212);doc.setLineWidth(.25);doc.line(left,y,right,y);y+=3;
    }
    function eyes(rows){
      const assigned=rows.filter(row=>hasValue(row.right)||hasValue(row.left)),unassigned=rows.filter(row=>row.unassigned);
      if(assigned.length){
        const gap=4,cell=(bodyWidth-40-gap*2)/2,center=40;let rowStart=0;
        const headings=()=>{room(12);draw(ar?'العين اليمنى (OD)':'RIGHT EYE · OD',left,y+3,cell,8.2,{bold:true,align:'left',role:'eye-heading'});draw(ar?'القياس':'MEASUREMENT',left+cell+gap,y+3,center,7.5,{align:'center',role:'eye-heading'});draw(ar?'العين اليسرى (OS)':'LEFT EYE · OS',right-cell,y+3,cell,8.2,{bold:true,align:'right',role:'eye-heading'});y+=8;rowStart=y;};
        headings();
        for(const row of assigned){
          const size=9.2*scale,lineHeight=size*.35278*1.35;
          const columns=[text.wrap(hasValue(row.right)?valueText(row.right):'-',cell,size),text.wrap(ar?row.ar:row.label,center,8.3*scale),text.wrap(hasValue(row.left)?valueText(row.left):'-',cell,size)];
          let offset=0,total=Math.max(...columns.map(v=>v.length));
          if(y>rowStart&&y+total*lineHeight+4>limit){newPage();headings();}
          while(offset<total){
            if(y+lineHeight+4>limit){newPage();headings();}
            const count=Math.min(total-offset,Math.max(1,Math.floor((limit-y-4)/lineHeight)));
            doc.setDrawColor(225,231,237);doc.setLineWidth(.15);doc.line(left,y-1,right,y-1);
            columns.forEach((lines,column)=>{
              const segment=column===1&&offset>=lines.length?text.wrap((ar?row.ar:row.label)+(ar?' (تابع)':' (cont.)'),center,8.3*scale).slice(0,count):lines.slice(offset,offset+count);
              segment.forEach((value,index)=>draw(value,[left,left+cell+gap,right-cell][column],y+size*.35278+index*lineHeight,column===1?center:cell,column===1?8.3*scale:size,{align:column===1?'center':column===0?'left':'right',role:'eye-value'}));
            });
            y+=count*lineHeight+4;offset+=count;
            if(offset<total){newPage();headings();}
          }
        }
        y+=4;
      }
      unassigned.forEach(row=>section(row.label,row.unassigned,{arLabel:row.ar}));
    }
    function table(headers,rows,widths){
      const padding=2,size=9*scale,lineHeight=size*.35278*1.4;
      const wrapRow=(values,header=false)=>widths.map((width,index)=>text.wrap(hasValue(values[index])?valueText(values[index]):'-',width-padding*2,size,header||index===0));
      const headerLines=headers.length?wrapRow(headers,true):null;
      const headerHeight=headerLines?Math.max(...headerLines.map(lines=>lines.length))*lineHeight+padding*2:0;
      function cells(columns,offset,count,header=false){
        const rowHeight=count*lineHeight+padding*2;let x=left;
        columns.forEach((lines,index)=>{
          doc.setDrawColor(140,157,169);doc.setLineWidth(.2);
          if(header)doc.setFillColor(235,244,244);
          doc.rect(x,y,widths[index],rowHeight,header?'FD':'S');
          if(audit)audit.push({page:doc.internal.getCurrentPageInfo().pageNumber,role:'table-cell',x,y,width:widths[index],height:rowHeight});
          lines.slice(offset,offset+count).forEach((value,line)=>draw(value,x+padding,y+padding+size*.35278+line*lineHeight,widths[index]-padding*2,size,{bold:header||index===0,align:'center',role:header?'table-heading':'table-value'}));
          x+=widths[index];
        });
        y+=rowHeight;
      }
      function heading(){if(headerLines)cells(headerLines,0,Math.max(...headerLines.map(lines=>lines.length)),true);}
      const first=rows.length?Math.max(...wrapRow(rows[0]).map(lines=>lines.length))*lineHeight+padding*2:0;
      room(headerHeight+first);heading();let rowStart=y;
      const continuedPage=()=>{newPage();heading();rowStart=y;};
      for(const values of rows){
        const columns=wrapRow(values),total=Math.max(...columns.map(lines=>lines.length));let offset=0;
        while(offset<total){
          // Keep ordinary rows intact; repeat column headings on continued pages.
          if(offset===0&&y>rowStart&&y+total*lineHeight+padding*2>limit)continuedPage();
          if(y+lineHeight+padding*2>limit)continuedPage();
          const count=Math.min(total-offset,Math.max(1,Math.floor((limit-y-padding*2)/lineHeight)));
          cells(columns,offset,count);offset+=count;
          if(offset<total)continuedPage();
        }
      }
      y+=5;
    }
    async function image(source,caption='Clinical image'){
      if(!/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(source||'')){section(caption,ar?'توجد صورة مرفقة في الملف الطبي.':'An attached image is available in the patient chart.');return;}
      try{
        const info=doc.getImageProperties(source),maxHeight=limit-72,s=Math.min(bodyWidth/info.width,maxHeight/info.height),h=info.height*s,w=info.width*s;
        const captionHeight=text.wrap(caption,bodyWidth,9*scale).length*9*scale*.35278*1.4+7;
        if(y+h+captionHeight>limit)newPage();
        paragraph(caption,{bold:true,size:9,gap:2});if(y+h>limit){newPage();paragraph(ar?'صورة سريرية — تابع':'Clinical image — continued',{bold:true,size:9,gap:2});}placeImage(source,info.fileType,left+(bodyWidth-w)/2,y,w,h,'image');y+=h+6;
      }catch{section(caption,ar?'تعذر عرض الصورة. راجع الملف الطبي الأصلي.':'The image could not be rendered. Refer to the original image in the patient chart.');}
    }
    y=letterhead();
    paragraph(title,{bold:true,size:12,gap:5,role:'title'});
    const qrSize=24,metaStart=y,metaWidth=bodyWidth-qrSize-3;
    if(person.name||person.id){
    y=fixedLines(ar?'المريض':'PATIENT',left,y+2,metaWidth,7.2,{role:'metadata'});
    y=fixedLines(person.name||'-',left,y+1,metaWidth,11,{bold:true,role:'metadata'});
    if(person.id)y=fixedLines(`ID: ${person.id}`,left,y+1,metaWidth,8.5,{role:'metadata',align:ar?'right':'left'});
    }
    y=fixedLines(`${ar?'التاريخ':'Date'}: ${date}`,left,y+1,metaWidth,8,{role:'metadata'});
    const owners=[person.id,patient?.id,patient?.patientId,record.patientId,record.patient_id,...(options.printOwners||[])].filter(Boolean);
    const singleOwner=!options.clinicWide && new Set(owners.map(String)).size===1;
    const target=await resolvePrintPortal(singleOwner?person.id:null,encodePortalQr);
    // 24 mm keeps each module large enough for phone cameras at arm's length.
    // A deployment without a patient portal (resolvePrintPortal returns null) prints no QR.
    const vectorQr=target&&placePortalQr(doc,target,right-qrSize,metaStart,qrSize,{create:createPortalQr,placeImage});
    if(audit&&vectorQr)audit.push({page:doc.internal.getCurrentPageInfo().pageNumber,role:'qr',x:right-qrSize,y:metaStart,width:qrSize,height:qrSize});
    if(singleOwner&&target)draw(target.url.includes('#')?(ar?'امسح أو اضغط':'Scan or tap'):(ar?'بوابة المريض':'Portal home'),right-qrSize,metaStart+qrSize+2.4,qrSize,6.5,{align:'center',role:'metadata'});
    y=Math.max(y,metaStart+qrSize+3)+5;
    doc.setProperties({title,subject:person.id?`Patient ${person.id}`:title,author:We.name});
    async function finish(){
      if(signature){
        const signing=clean(options.signatureText||Oi),lines=text.wrap(signing,58,7),step=2.8;
        const textHeight=lines.length*step+3;
        if(y+3+textHeight+5>height-25)newPage();
        let sy=y+3,imageHeight=0;
        const availableImageHeight=Math.min(8,Math.max(0,height-25-sy-textHeight-2));
        try{const source=availableImageHeight>=3?await L3A():null;if(source){const info=doc.getImageProperties(source),s=Math.min(26/info.width,availableImageHeight/info.height);placeImage(source,'PNG',right-58+(58-info.width*s)/2,sy,info.width*s,info.height*s,'signature-image');imageHeight=info.height*s+2;}}catch{}
        sy+=imageHeight;lines.forEach(line=>{draw(line,right-58,sy+2.5,58,7,{align:'center',role:'signature'});sy+=step;});
      }
      const total=doc.internal.getNumberOfPages();
      for(let page=1;page<=total;page++){
        const footerLeft=bounds.footerLeft,footerWidth=right-footerLeft;
        doc.setPage(page);doc.setDrawColor(212,222,229);doc.setLineWidth(.2);doc.line(footerLeft,height-23,right,height-23);
        draw(`${We.name} · ${We.phone}`,footerLeft,height-19,footerWidth,6.8,{align:'center',role:'footer'});
        const address=ar?We.addressAr:We.address;
        text.wrap(address,footerWidth,6.5).slice(0,2).forEach((line,index)=>draw(line,footerLeft,height-15+index*3,footerWidth,6.5,{align:'center',role:'footer'}));
        // Full identity/title is already printed in the page header; fit the
        // repeated footer label without extending into the stationery gutter.
        const footerId=pagePatients[page-1].id;
        let footerLabel=footerId?`ID: ${footerId}`:title;
        while(text.measure(footerLabel,6.5)>footerWidth-22)footerLabel=footerLabel.slice(0,-2)+'…';
        draw(footerLabel,footerLeft,bounds.bottom,footerWidth-22,6.5,{role:'footer'});draw(`${page} / ${total}`,right-20,bounds.bottom,20,6.5,{align:'right',role:'footer'});
      }
      doc.__printBounds=bounds;if(audit)doc.__layoutAudit=audit;return doc;
    }
    return {doc,person,ar,scale,bodyWidth,paragraph,prescriptionEntry,section,detail,heading,eyes,table,image,room,newPage,finish,get y(){return y;}};
  }
  function result(doc,prefix,record,patient,options,builder){
    if(options.returnDoc)return doc;
    const filename=`${prefix}_${ZL(patient||'patient')}_${record?.id||Date.now()}.pdf`;
    const previewBuilder=options.previewBuilder||((fontScale,documentDate,arabicMedicationDetails,medicationDateMode)=>builder({...options,returnDoc:true,forPrint:false,fontScale,documentDate,arabicMedicationDetails,medicationDateMode}));
    return WL(doc,filename,{...options,previewBuilder,previewOptions:options.previewOptions||{documentDate:Zt(options,tt())}});
  }
  async function attachments(out,record){
    const entries=[...(Array.isArray(record.clinicalPhotos)?record.clinicalPhotos:[]),...(Array.isArray(record.clinicalImages)?record.clinicalImages:[]),...(Array.isArray(record.clinicalImaging)?record.clinicalImaging:[])];
    if(record.imageDataUrl)entries.push({dataUrl:record.imageDataUrl,title:record.title});
    for(const entry of entries.filter(entry=>entry&&typeof entry==='object'))await out.image(entry.dataUrl||entry.imageDataUrl,[entry.eye,entry.caption||entry.title||entry.name||'Clinical image'].filter(Boolean).join(' · '));
  }
  async function examinationPDF(record,patient,options={}){
    options=normalOptions(options);const out=await document(options.isArabic?'تقرير فحص العيون':'Eye examination report',record,patient,options);
    fields(out,record,[['Visit type','نوع الزيارة','visitType'],['Reason for this visit','سبب الزيارة','reasonForVisit'],['Past ocular history','التاريخ المرضي للعين','pastOcularHistory'],['Systemic disease','الأمراض العامة','systemicDisease'],['Prior surgery','الجراحات السابقة','priorSurgery'],['Current medications','الأدوية الحالية','currentMedications'],['Allergies reviewed at this visit','الحساسية المراجعة بالزيارة','visitAllergies'],['Additional history','تاريخ مرضي إضافي','additionalHistory'],['Current refractive aid','وسيلة تصحيح الإبصار الحالية','refractiveAid'],['Type of glasses','نوع النظارة','glassesType'],['Using since','تستخدم منذ','glassesSince']]);
    out.eyes(eyeRows(record));out.section('Vital signs',valueText(record.vitalSigns),{arLabel:'العلامات الحيوية'});out.section('Diagnosis',record.diagnosis,{arLabel:'التشخيص'});
    fields(out,record,[['Diagnoses by eye','التشخيص لكل عين','diagnoses'],['Glaucoma assessment comments','ملاحظات تقييم الجلوكوما','glaucomaComments'],['Advice','النصائح','advice'],['Next review','المتابعة التالية','nextReview'],['Next review date','تاريخ المتابعة التالية','nextReviewDate']]);
    if(record.icdCode)out.section('Diagnosis code',record.icdCode,{arLabel:'كود التشخيص'});
    out.section('Additional notes',record.notes,{arLabel:'ملاحظات إضافية'});await attachments(out,record);
    return result(await out.finish(),'examination',record,out.person,options,o=>examinationPDF(record,patient,o));
  }
  async function glassesDoc(record,patient,options={}){
    options=normalOptions(options);const old=record.glassesType==='old',out=await document(options.isArabic?(old?'وصفة النظارة السابقة':'وصفة النظارة الطبية'):(old?'Old glasses prescription':'Optical prescription'),record,patient,options);
    writeGlasses(out,record);
    out.section('Notes',record.notes,{arLabel:'ملاحظات'});return out.finish();
  }
  function writeGlasses(out,record){
    const width=out.bodyWidth;
    const eyeLabel=side=>out.ar?(side==='right'?'اليمنى (OD)':'اليسرى (OS)'):(side==='right'?'Right (OD)':'Left (OS)');
    out.table([out.ar?'العين':'Eye','SPH','CYL','AXIS','VA','ADD'],['right','left'].map(side=>[
      eyeLabel(side),...['sph','cyl','axis','va'].map(key=>record[key+'_'+side]??record[side+'Eye']?.[key]??''),record.add_power
    ]),[30,...Array(5).fill((width-30)/5)]);
    if(hasValue(record.pd))out.table([],[[out.ar?'المسافة الحدقية (PD)':'Pupillary distance (PD)',record.pd]],[width*.7,width*.3]);
    if(record.contactLensEnabled){out.room(38*out.scale);out.section('Contact lens design',record.contactLensType,{arLabel:'نوع العدسات اللاصقة'});out.table([out.ar?'العين':'Eye','SPH','CYL','AXIS'],['right','left'].map(side=>[eyeLabel(side),...['sph','cyl','axis'].map(key=>record['cl_'+key+'_'+side]??'')]),[30,...Array(3).fill((width-30)/3)]);out.paragraph(out.ar?'محسوبة من وصفة النظارات (تعويض مسافة الرأس 12 مم) — تحقق بالتجربة.':'Derived from spectacles Rx (12 mm vertex) — confirm with trial lenses.',{size:8,gap:4});}
  }
  function writeMedicine(out,record,index,options){
    const arabic=Boolean(out.ar||options.arabicMedicationDetails);
    const block=medicationTextLines(record,{arabic,translate:exactArabic,
      steroidWarning:g8(record)?Z3A(arabic):''});
    out.prescriptionEntry(index ? index+'. '+block.name : block.name,block.lines);
  }
  function visitDirections(out,list,options){
    const notes=Kx(list,options);
    const arabic=out.ar||options.arabicMedicationDetails;
    if(notes.length)out.section(arabic?'تعليمات الزيارة':'Visit instructions',
      notes.map(note=>arabic?prescriptionArabic(note,exactArabic):note).join('\n'));
  }
  async function medicationPDF(records,patient,options={}){
    options=normalOptions(options);
    const list=(Array.isArray(records)?records:[records]).filter(Boolean);
    const out=await document(options.isArabic?'وصفة الأدوية':'Medication prescription',list[0]||{},patient,{...options,printOwners:list.map(r=>r.patientId||r.patient_id)});
    list.forEach((record,index)=>writeMedicine(out,record,index+1,options));
    visitDirections(out,list,options);
    return result(await out.finish(),'medication',list[0],out.person,options,o=>medicationPDF(records,patient,o));
  }
  const treatmentFields=[['Medical treatment','العلاج الدوائي',r=>r.medical_treatment||r.medicalTreatment],['Surgical treatment','العلاج الجراحي',r=>r.surgical_treatment||r.surgicalTreatment],['Investigations','الفحوصات',r=>r.investigations],['Follow-up','موعد المتابعة',r=>r.followup_date||r.followupDate],['Notes','ملاحظات',r=>r.notes]];
  function fields(out,record,definitions){for(const [label,ar,get]of definitions)out.section(label,typeof get==='function'?get(record):record[get],{arLabel:ar});}
  function writePlan(out,record){
    for(const [en,ar,get] of treatmentFields){
      const value=get(record);
      if(!hasValue(value))continue;
      const lines=valueText(value).split('\n').map(line=>out.ar?prescriptionArabic(line,exactArabic):line);
      out.prescriptionEntry(out.ar?ar:en,lines);
    }
  }
  async function treatmentPDF(record,patient,options={}){options=normalOptions(options);const out=await document(options.isArabic?'خطة العلاج':'Treatment plan',record,patient,options);writePlan(out,record);return result(await out.finish(),'treatment',record,out.person,options,o=>treatmentPDF(record,patient,o));}
  async function investigationPDF(record,patient,options={}){options=normalOptions(options);const imaging=record.type==='Imaging'||/^img_/.test(record.subtype||'');const out=await document(options.isArabic?(imaging?'طلب وتقرير الأشعة':'طلب وتقرير الفحوصات'):(imaging?'Diagnostic imaging':'Investigation request / report'),record,patient,options);fields(out,record,[['Study','الفحص',r=>r.subtypeName||r.subtype||r.type],['Eye','العين','eye'],['Status','الحالة','status'],['Clinical indication / details','التفاصيل','details'],['Results','النتائج','results'],['Recommendations','التوصيات','recommendations']]);await attachments(out,record);return result(await out.finish(),imaging?'imaging':'investigation',record,out.person,options,o=>investigationPDF(record,patient,o));}
  async function labPDF(record,patient,options={}){options=normalOptions(options);const out=await document(options.isArabic?'تقرير التحاليل المعملية':'Laboratory request / results',record,patient,options);fields(out,record,[['Panel','مجموعة التحاليل','panelType'],['Purpose','الغرض','purpose'],['Indication','دواعي الطلب','indication'],['Referred to','الجهة المحال إليها','referredTo']]);const tests=[...(Array.isArray(record.selectedTests)?record.selectedTests:hasValue(record.selectedTests)?[record.selectedTests]:[]),...(Array.isArray(record.customTests)?record.customTests:String(record.customTests||'').split('\n'))].map(valueText).filter(Boolean);out.section('Required tests',[...new Set(tests)].map((value,index)=>`${index+1}. ${value}`).join('\n'),{arLabel:'التحاليل المطلوبة'});fields(out,record,[['Results','النتائج','results'],['Fitness status','اللياقة','fitnessStatus'],['Fitness notes','ملاحظات اللياقة','fitnessNotes'],['Notes','ملاحظات','notes']]);return result(await out.finish(),'laboratory',record,out.person,options,o=>labPDF(record,patient,o));}
  async function surgeryPDF(record,patient,options={}){options=normalOptions(options);const out=await document(options.isArabic?'التقرير الجراحي':'Surgical report',record,patient,options);fields(out,record,[['Procedure','العملية','procedureName'],['Surgery type','نوع الجراحة','surgeryType'],['Eye','العين','eye'],['Status','الحالة','status'],['Scheduled','الموعد المحدد','dateScheduled'],['Performed','تاريخ الإجراء','datePerformed'],['Surgeon','الجراح','surgeonName'],['Anesthesia','التخدير','anesthesiaType'],['Pre-operative diagnosis','التشخيص قبل العملية','preOpDiagnosis'],['Post-operative diagnosis','التشخيص بعد العملية','postOpDiagnosis'],['IOL / implant','العدسة المزروعة',r=>[r.iolType,r.iolModel,hasValue(r.iolPower)?`${r.iolPower} D`:''].filter(Boolean).join(' - ')],['Biometry','القياسات الحيوية',r=>valueText(Object.fromEntries(['axialLength','kReadings','targetRefraction','aConstant','biometryMethod'].filter(key=>hasValue(r[key])).map(key=>[key,r[key]])))],['Surgical notes','وصف العملية','surgicalNotes'],['Complications','المضاعفات','complications'],['Post-operative instructions','تعليمات ما بعد العملية','postOpInstructions'],['Readiness checklist','قائمة التحضير','readinessChecklist'],['Consumables plan','خطة المستلزمات','consumablePlan'],['Notes','ملاحظات','notes']]);await attachments(out,record);return result(await out.finish(),'surgery',record,out.person,options,o=>surgeryPDF(record,patient,o));}
  async function reportPDF(record,patient,options={}){
    options=normalOptions(options);const ar=options.isArabic??record.language==='ar',flags=record.sectionInclusion||{},rawTitle=record.title||record.reportType||record.type||'Medical report',title=ar?(translateTitle(rawTitle,'ar')||rawTitle):rawTitle;
    const out=await document(title,record,patient,{...options,isArabic:ar,signature:flags.__signature__!==false,signatureText:record.signature||Oi});
    for(const block of reportBlocks(record))out.section(ar&&block.title?(translateTitle(block.title,'ar')||block.title):block.title,block.body);
    if(flags.__clinicalImaging__!==false)await attachments(out,record);
    return result(await out.finish(),'report',record,out.person,options,o=>reportPDF(record,patient,o));
  }
  const privateFields=new Set(['diseases','autoTests','id','patientId','patientName','patient_id','createdAt','updatedAt','portalAccess','password','password_hash','activationUrl','token','imageDataUrl','clinicalPhotos','clinicalImages','clinicalImaging','genericName','generic']);
  // Administrative / sync bookkeeping that never belongs on a clinical printout.
  const adminFields=new Set(['ageManual','clinicAdvertSmsOptIn','insuranceProviderId','insuranceCardDiscount','welcomeSmsSentAt','welcomeMessageChannel','portalWelcomePending','_previousId','lastSyncedAt','syncStatus','deviceId','version']);
  const glassesKeys=/^(?:cl_)?(?:sph|cyl|axis|va)_(?:right|left)$|^(?:rightEye|leftEye|add_power|pd|contactLensEnabled|contactLensType)$/;
  function printable(key,value,record,person){
    if(privateFields.has(key)||adminFields.has(key)||key.startsWith('_')||!hasValue(value))return false;
    if(key==='insurancePolicyLevel'&&String(value).toLowerCase()==='standard')return false;
    if(key==='name'&&person?.name&&String(value).trim()===String(person.name).trim())return false;
    return true;
  }
  function writeFields(out,record,skip=()=>false){
    for(const [key,value]of Object.entries(record||{})){
      if(skip(key)||!printable(key,value,record,out.person))continue;
      const text=valueText(value);
      if(typeof value!=='object'&&text.length<=70&&!text.includes('\n'))out.detail(fieldLabel(key),text);
      else out.section(fieldLabel(key),text);
    }
  }
  async function genericPDF(record,options={}){options=normalOptions(options);const out=await document(options.title||'Clinic record',record,options.patientName||record.patientName||'',{...options,signature:options.signature??false});if(options.subtitle)out.paragraph(options.subtitle);writeFields(out,record);await attachments(out,record);return result(await out.finish(),options.filePrefix||'clinic_record',record,out.person,options,o=>genericPDF(record,o));}
  async function selectedPDF(patient,selection=[],options={}){options=normalOptions(options);const out=await document(options.title||'Selected patient records',{},patient,{...options,printOwners:selection.map(r=>r.item?.patientId||r.item?.patient_id)});for(const {type,item}of selection){if(!item)continue;out.heading(fieldLabel(type),item.date||item.date_prescribed||'');if(type==='medication'){
      writeMedicine(out,item,null,options);
    }else if(type==='treatment'){
      writePlan(out,item);
    }else if(type==='glasses'){
      writeGlasses(out,item);writeFields(out,item,key=>glassesKeys.test(key)||key==='date'||key==='glassesType');
    }else{
      const eyeKeys=new Set(type==='examination'?['unaided_va','old_glasses','autorefraction','subjective','iop','lids','adnexa','anterior_segment','anteriorSegment','pupils','ocular_motility','posterior_segment','posteriorSegment','neuro_ophthalmic','pinholeVa','nearVa','nearAdd','tonometryMethod','pachymetry','gonioscopy','fingerTension','cupDiscRatio','endothelialCellDensity','anteriorChamberDepth','colourVision','coverTest','conjunctiva','cornea','anteriorChamber','lens','vitreous','retina','opticDisc']:[]);
      if(type==='examination')out.eyes(eyeRows(item));
      writeFields(out,item,key=>eyeKeys.has(key)||key==='date');
    }await attachments(out,item);}return result(await out.finish(),options.filePrefix||'selected_records',{},out.person,options,o=>selectedPDF(patient,selection,o));}
  async function combinedPDF(records=[],title='Medications & treatments',options={}){
    options=normalOptions(options);if(options.isArabic){
      const titles={'all entries':'جميع الوصفات والخطط','medications':'وصفات الأدوية','medical treatments':'خطط العلاج الدوائي','surgical plans':'خطط العلاج الجراحي'};
      title=title.replace(/^medications?\s*(?:&|and)\s*treatments?(?: - (.+))?$/i,(_,section)=>titles[section?.toLowerCase()]||'الأدوية والخطة العلاجية');
    }
    const selected=filterMedicationDate(records,options);
    const groups=new Map();
    for(const record of selected){
      const key=record.patientId||record.patient_id||record.patientName||'';
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(record);
    }
    const first=selected[0]||{};
    const single=groups.size<=1;
    const patient={name:first.patientName,id:first.patientId||first.patient_id};
    const out=await document(title,first,patient,{...options,clinicWide:!single});
    for(const group of groups.values()){
      const owner=group[0];
      if(!single && owner!==first)out.newPage(identityFor(owner));
      let index=0;
      for(const record of group){
        if(record.itemType==='medication')writeMedicine(out,record,++index,options);
        else writePlan(out,record);
      }
      visitDirections(out,group,options);
    }
    return result(await out.finish(),'medications_treatments',first,out.person,options,o=>combinedPDF(records,title,o));
  }
  async function queuePDF(records=[],title='Patient queue',options={}){options=normalOptions(options);const out=await document(title,{},null,{...options,clinicWide:true,signature:false});for(const [index,record]of records.entries()){out.section(`${index+1}. ${record.patientName||'-'}`,`${record.arrivalTime||record.time||''} - ${record.workflowStage||record.status||''}`);out.section('Reason',record.reason);}return result(await out.finish(),'queue',{},null,{...options,forPrint:options.forPrint??!options.returnDoc},o=>queuePDF(records,title,o));}
  async function catalogPDF(records=[],options={}){options=normalOptions(options);const out=await document('Clinic operations',{},null,{...options,clinicWide:true,signature:false});for(const record of records){out.section(record.title,record.description);out.paragraph((record.features||[]).join(' · '));}return result(await out.finish(),'operations',{},null,{...options,forPrint:options.forPrint??!options.returnDoc},o=>catalogPDF(records,o));}
  return {examinationPDF,glassesDoc,medicationPDF,combinedPDF,treatmentPDF,investigationPDF,labPDF,surgeryPDF,reportPDF,genericPDF,selectedPDF,queuePDF,catalogPDF,reportBlocks};
}
