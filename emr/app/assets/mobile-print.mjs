// Phone and tablet PDF preview / print.
//
// Desktop browsers show the generated PDF in an iframe and print it through the
// built-in PDF viewer, which hands the A5 page size straight to the macOS print
// dialog. iPhone, iPad and Android browsers cannot do that: iOS shows only a flat
// first-page image in an iframe (no links, wrong paper when printed) and Android
// Chrome cannot display PDFs inline at all. This preview renders every page with
// pdf.js inside the current page (no pop-up, so it also works from a Home Screen
// web app and the native iOS app), keeps PDF links such as the patient QR
// tappable, and prints the PDF itself so the printer receives A5 pages:
//   - native OphthaEMR iOS app: hands the PDF bytes to UIPrintInteractionController
//     (best printer paper for the PDF page size, as macOS does);
//   - iOS/iPadOS Safari: the system share sheet with the PDF file (Print uses
//     the PDF page size);
//   - Android: prints high-resolution page images with an A5 @page size.

export function isTouchDevice(nav=globalThis.navigator){
  const ua=String(nav?.userAgent||'');
  return /iPhone|iPad|iPod|Android/i.test(ua)||(/Macintosh/.test(ua)&&Number(nav?.maxTouchPoints||0)>1);
}
export function isAppleTouch(nav=globalThis.navigator){
  const ua=String(nav?.userAgent||'');
  return /iPhone|iPad|iPod/i.test(ua)||(/Macintosh/.test(ua)&&Number(nav?.maxTouchPoints||0)>1);
}
export const pdfFileName=name=>{
  const base=String(name||'document').replace(/[\\/:*?"<>|]+/g,'-').replace(/\s+/g,' ').trim()||'document';
  return /\.pdf$/i.test(base)?base:base+'.pdf';
};
// A5 portrait in PostScript points (148 x 210 mm).
export const A5_POINTS={width:419.53,height:595.28};

const STYLE_ID='emr-mobile-print-style';
const CSS=`
.mpp{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:#e8edf3;color:#172033;font:14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left)}
.mpp *{box-sizing:border-box}
.mpp-bar{flex:0 0 auto;background:#fff;border-bottom:1px solid #d7dee8;box-shadow:0 1px 8px rgba(15,23,42,.08);padding:10px 12px;display:flex;flex-direction:column;gap:8px;max-height:52vh;overflow:auto}
.mpp-top{display:flex;align-items:center;gap:8px}
.mpp-title{flex:1;min-width:0;font-weight:700;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mpp button,.mpp a.mpp-btn,.mpp select,.mpp input{font:inherit;color:#172033}
.mpp button,.mpp a.mpp-btn{appearance:none;border:1px solid #cbd5e1;border-radius:10px;background:#fff;min-height:44px;padding:8px 14px;font-weight:650;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;-webkit-tap-highlight-color:transparent}
.mpp button.primary{background:#0e7490;border-color:#0e7490;color:#fff}
.mpp button:disabled{opacity:.45}
.mpp-close{min-width:44px;font-size:22px;line-height:1}
.mpp-actions{display:flex;flex-wrap:wrap;gap:8px}
.mpp-actions>*{flex:1 1 30%}
.mpp-controls{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:13px;color:#334155}
.mpp-controls label{display:inline-flex;align-items:center;gap:6px;font-weight:650}
.mpp-controls input[type=date],.mpp-controls select{min-height:40px;border:1px solid #cbd5e1;border-radius:8px;padding:4px 8px;background:#fff;max-width:100%}
.mpp-controls input[type=checkbox]{width:20px;height:20px}
.mpp-font{display:inline-flex;align-items:center;gap:6px}
.mpp-font button{min-width:44px;padding:0;font-size:20px}
.mpp-font output{min-width:48px;text-align:center;font-weight:750}
.mpp-settings{font-size:12px;color:#475569;background:#f8fafc;border:1px solid #d8e0eb;border-radius:10px;padding:8px 10px}
.mpp-settings summary{font-weight:700;color:#0f172a;cursor:pointer}
.mpp-settings ul{margin:6px 0 0;padding-inline-start:18px}
.mpp-status{font-size:12px;color:#0f766e;min-height:1em}
.mpp-pages{flex:1 1 auto;overflow:auto;-webkit-overflow-scrolling:touch;padding:12px 10px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:12px}
.mpp-page{position:relative;background:#fff;box-shadow:0 2px 10px rgba(15,23,42,.18);max-width:100%}
.mpp-page canvas{display:block;width:100%;height:100%}
.mpp-page a{position:absolute;display:block;border-radius:2px;-webkit-tap-highlight-color:rgba(14,116,144,.25)}
.mpp-page a:focus-visible{outline:3px solid #0e7490}
.mpp-print{display:none}
@media print{
  @page{size:A5 portrait;margin:0}
  body.mpp-printing>*:not(.mpp-print){display:none!important}
  body.mpp-printing .mpp-print{display:block!important}
  .mpp-print img{display:block;width:148mm;height:210mm;page-break-after:always;break-after:page}
  .mpp-print img:last-child{page-break-after:auto;break-after:auto}
}`;

function ensureStyle(doc){
  if(doc.getElementById(STYLE_ID))return;
  const style=doc.createElement('style');style.id=STYLE_ID;style.textContent=CSS;doc.head.appendChild(style);
}
function el(doc,tag,props={},children=[]){
  const node=doc.createElement(tag);
  for(const [key,value] of Object.entries(props)){
    if(value==null||value===false)continue;
    if(key==='text')node.textContent=value;
    else if(key in node&&typeof value!=='string')node[key]=value;
    else node.setAttribute(key,value===true?'':String(value));
  }
  for(const child of children)if(child)node.append(child);
  return node;
}
function toBase64(bytes){
  let binary='';const chunk=0x8000;
  for(let i=0;i<bytes.length;i+=chunk)binary+=String.fromCharCode.apply(null,bytes.subarray(i,i+chunk));
  return btoa(binary);
}

export function createMobilePrintPreview({getDocument,settings={},documentDate=()=>'' ,today=()=>new Date().toISOString().slice(0,10),clampScale=v=>Math.min(1.4,Math.max(.8,Number(v)||1)),minScale=.8,maxScale=1.4,step=.05,win=globalThis.window}={}){
  async function renderPages(container,bytes,signal){
    if(typeof getDocument!=='function')throw Error('PDF renderer unavailable');
    const task=getDocument({data:bytes.slice(0),isEvalSupported:false});
    const pdf=await task.promise;
    const doc=container.ownerDocument,ratio=Math.min(3,Math.max(1,win.devicePixelRatio||1));
    const available=Math.max(240,Math.min(container.clientWidth-20,760));
    const frag=doc.createDocumentFragment();
    try{
      for(let number=1;number<=pdf.numPages;number++){
        if(signal.cancelled)return;
        const page=await pdf.getPage(number);
        const base=page.getViewport({scale:1}),scale=available/base.width,view=page.getViewport({scale:scale*ratio}),css=page.getViewport({scale});
        const canvas=el(doc,'canvas',{width:Math.floor(view.width),height:Math.floor(view.height),'aria-label':'Page '+number});
        const box=el(doc,'div',{class:'mpp-page',style:`width:${css.width}px;height:${css.height}px`},[canvas]);
        await page.render({canvas,canvasContext:canvas.getContext('2d'),viewport:view}).promise;
        // Keep PDF links (patient QR, portal links) tappable in the preview.
        for(const note of await page.getAnnotations({intent:'display'})){
          if(note.subtype!=='Link'||!/^https?:\/\//i.test(note.url||note.unsafeUrl||''))continue;
          const [x1,y1,x2,y2]=css.convertToViewportRectangle(note.rect);
          const link=el(doc,'a',{href:note.url||note.unsafeUrl,target:'_blank',rel:'noopener noreferrer',title:'Open link','aria-label':'Open link from PDF'});
          link.style.cssText=`left:${Math.min(x1,x2)}px;top:${Math.min(y1,y2)}px;width:${Math.abs(x2-x1)}px;height:${Math.abs(y2-y1)}px`;
          box.append(link);
        }
        frag.append(box);
        page.cleanup?.();
      }
      if(!signal.cancelled)container.replaceChildren(frag);
    }finally{pdf.destroy?.();}
  }
  async function printImages(bytes){
    // Android: Chrome honours @page size, so print 250 dpi page images at A5.
    const doc=win.document,pdf=await getDocument({data:bytes.slice(0),isEvalSupported:false}).promise,holder=el(doc,'div',{class:'mpp-print'});
    try{
      for(let number=1;number<=pdf.numPages;number++){
        const page=await pdf.getPage(number),base=page.getViewport({scale:1}),view=page.getViewport({scale:(250/72)*(A5_POINTS.width/base.width)});
        const canvas=el(doc,'canvas',{width:Math.floor(view.width),height:Math.floor(view.height)});
        await page.render({canvas,canvasContext:canvas.getContext('2d'),viewport:view}).promise;
        holder.append(el(doc,'img',{src:canvas.toDataURL('image/png'),alt:''}));
      }
    }finally{pdf.destroy?.();}
    doc.body.append(holder);doc.body.classList.add('mpp-printing');
    await Promise.all([...holder.querySelectorAll('img')].map(img=>img.decode?.().catch(()=>{})));
    const done=()=>{doc.body.classList.remove('mpp-printing');holder.remove();win.removeEventListener('afterprint',done);};
    win.addEventListener('afterprint',done);
    win.print();
    win.setTimeout(done,60000);
  }

  return function open(pdfDoc,filename='document.pdf',previewBuilder=null,options={}){
    const doc=win.document;ensureStyle(doc);
    const title=String(filename||'document.pdf'),file=pdfFileName(title);
    let blob=pdfDoc.output('blob'),bytes=null,url=URL.createObjectURL(blob),scale=1,generation=0;
    let date=documentDate(options)||today(),arabic=!!options.arabicMedicationDetails,medMode=options.medicationDateMode||'today';
    const signal={cancelled:false};
    const status=el(doc,'div',{class:'mpp-status',role:'status','aria-live':'polite'});
    const pages=el(doc,'div',{class:'mpp-pages'},[el(doc,'p',{text:'Preparing pages…'})]);
    const close=el(doc,'button',{type:'button',class:'mpp-close','aria-label':'Close preview',text:'×'});
    const printBtn=el(doc,'button',{type:'button',class:'primary',text:'Print'});
    const shareBtn=el(doc,'button',{type:'button',text:'Share / Save'});
    const openLink=el(doc,'a',{class:'mpp-btn',href:url,target:'_blank',rel:'noopener',download:file,text:'Open PDF'});
    const dateInput=el(doc,'input',{type:'date',value:date,'aria-label':'Document date'});
    const minus=el(doc,'button',{type:'button','aria-label':'Decrease PDF font size',text:'−'});
    const plus=el(doc,'button',{type:'button','aria-label':'Increase PDF font size',text:'+'});
    const scaleOut=el(doc,'output',{text:'100%'});
    const medSelect=options.showMedicationDateOption?el(doc,'select',{'aria-label':'Medication date'},[['today','Today only'],['document-date','Selected document date'],['all','All medications']].map(([value,text])=>el(doc,'option',{value,text}))):null;
    if(medSelect)medSelect.value=medMode;
    const arabicBox=options.showArabicMedicationDetailsOption?el(doc,'input',{type:'checkbox'}):null;
    if(arabicBox)arabicBox.checked=arabic;
    const s=settings||{};
    const settingsBox=el(doc,'details',{class:'mpp-settings'},[
      el(doc,'summary',{text:`Clinic printer: ${s.printer||'default'} · ${s.paperSize||'A5'}`}),
      el(doc,'ul',{},[
        el(doc,'li',{text:`Printer: ${s.printer||'clinic printer'} (preset ${s.preset||'default'})`}),
        el(doc,'li',{text:`Paper: ${s.paperSize||'A5 (148 by 210 mm)'}, ${s.orientation||'Portrait'}, scale ${s.scale||'100%'}`}),
        el(doc,'li',{text:`Double-sided: ${s.doubleSided||'Off'} · Copies: ${s.copies||1}`}),
        el(doc,'li',{text:'The PDF pages are A5, so iPhone, iPad and Android print sheets select A5 paper automatically when the printer offers it. Keep scaling at 100%.'})
      ])
    ]);
    const bar=el(doc,'div',{class:'mpp-bar'},[
      el(doc,'div',{class:'mpp-top'},[el(doc,'div',{class:'mpp-title',text:title}),close]),
      el(doc,'div',{class:'mpp-actions'},[printBtn,shareBtn,openLink]),
      el(doc,'div',{class:'mpp-controls'},[
        el(doc,'label',{},[doc.createTextNode('Date'),dateInput]),
        medSelect&&el(doc,'label',{},[doc.createTextNode('Medications'),medSelect]),
        arabicBox&&el(doc,'label',{},[arabicBox,doc.createTextNode('Arabic dose & duration')]),
        previewBuilder&&el(doc,'span',{class:'mpp-font'},[doc.createTextNode('Font'),minus,scaleOut,plus])
      ]),
      settingsBox,status
    ]);
    const root=el(doc,'div',{class:'mpp',role:'dialog','aria-modal':'true','aria-label':'PDF preview'},[bar,pages]);
    const previousOverflow=doc.documentElement.style.overflow;
    doc.documentElement.style.overflow='hidden';
    doc.body.append(root);

    const refreshBytes=async()=>{bytes=new Uint8Array(await blob.arrayBuffer());return bytes;};
    const render=async()=>{
      try{await renderPages(pages,await refreshBytes(),signal);}
      catch(error){console.error('Mobile PDF preview error:',error);pages.replaceChildren(el(doc,'p',{text:'Preview unavailable on this device. Use Open PDF or Print.'}));}
    };
    const syncControls=(busy=false)=>{
      const pct=Math.round(scale*100)+'%';scaleOut.textContent=busy?pct+'…':pct;
      minus.disabled=busy||!previewBuilder||scale<=minScale;plus.disabled=busy||!previewBuilder||scale>=maxScale;
      printBtn.disabled=shareBtn.disabled=busy;
    };
    const rebuild=async next=>{
      if(!previewBuilder)return;
      scale=clampScale(next);const run=++generation;syncControls(true);
      try{
        const result=await previewBuilder(scale,date,arabic,medMode);
        if(!result||run!==generation||signal.cancelled)return;
        const previous=url;blob=result.output('blob');url=URL.createObjectURL(blob);openLink.href=url;
        win.setTimeout(()=>URL.revokeObjectURL(previous),1000);
        await render();
      }catch(error){console.error('PDF font-size preview error:',error);win.alert('Could not update the PDF. Please try again.');}
      finally{if(run===generation)syncControls(false);}
    };
    const closePreview=()=>{
      signal.cancelled=true;root.remove();doc.documentElement.style.overflow=previousOverflow;
      win.removeEventListener('keydown',onKey);win.setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
    const onKey=event=>{if(event.key==='Escape')closePreview();};
    const shareFile=async()=>{
      const shareable=new win.File([blob],file,{type:'application/pdf'});
      if(win.navigator.canShare?.({files:[shareable]})){
        try{await win.navigator.share({files:[shareable],title});return true;}
        catch(error){if(error?.name==='AbortError')return true;}
      }
      return false;
    };
    const nativePrint=win.webkit?.messageHandlers?.ophthaPrint;
    printBtn.addEventListener('click',async()=>{
      status.textContent='';
      if(nativePrint){
        try{nativePrint.postMessage({data:toBase64(bytes||await refreshBytes()),jobName:file,widthPoints:A5_POINTS.width,heightPoints:A5_POINTS.height});return;}
        catch(error){console.error('Native print error:',error);}
      }
      if(isAppleTouch(win.navigator)){
        status.textContent='Choose Print in the share sheet. A5 paper is selected from the PDF.';
        if(await shareFile())return;
        win.open(url,'_blank','noopener');status.textContent='Use the Share button, then Print.';return;
      }
      try{await printImages(bytes||await refreshBytes());}
      catch(error){console.error('Print error:',error);win.open(url,'_blank','noopener');}
    });
    shareBtn.addEventListener('click',async()=>{
      if(await shareFile())return;
      const a=el(doc,'a',{href:url,download:file});doc.body.append(a);a.click();a.remove();
    });
    close.addEventListener('click',closePreview);
    win.addEventListener('keydown',onKey);
    minus.addEventListener('click',()=>rebuild(scale-step));
    plus.addEventListener('click',()=>rebuild(scale+step));
    dateInput.addEventListener('change',()=>{date=dateInput.value||today();rebuild(scale);});
    medSelect?.addEventListener('change',()=>{medMode=medSelect.value;rebuild(scale);});
    arabicBox?.addEventListener('change',()=>{arabic=arabicBox.checked;rebuild(scale);});
    syncControls(false);
    render();
    return title;
  };
}
