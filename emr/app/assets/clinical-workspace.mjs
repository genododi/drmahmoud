import {eyeValue,latestExam,normaliseSearch} from './clinical-model.mjs';
import {patientModulePath} from './care-workspace.mjs';

export function createClinicalWorkspace({React,NavLink,useLocation,useNavigate,useLanguage,PortalAccountPanel,getAge=()=>null}){
  const h=React.createElement;
  let lastRaw, snapshot={};
  const read=()=>{
    try{
      const raw=localStorage.getItem('ophtho_emr_offline_store_v1');
      if(raw!==lastRaw){snapshot=JSON.parse(raw)||{};lastRaw=raw;}
    }catch{snapshot={};lastRaw=undefined;}
    return snapshot;
  };
  const destinations=[['/examinations','Examination','الفحص'],['/glasses','Glasses','النظارات'],['/medications-treatments','Medication & plan','الأدوية والخطة'],['/investigations','Investigations','الفحوصات'],['/labs','Labs','التحاليل'],['/surgeries','Surgery','الجراحة'],['/care-workspace','Care workspace','مسار الرعاية']];
  function ClinicalHeader(){
    const location=useLocation(),navigate=useNavigate(),{language}=useLanguage();const ar=language==='ar';
    const [store,setStore]=React.useState(read),[query,setQuery]=React.useState(''),[open,setOpen]=React.useState(false),[active,setActive]=React.useState(0);
    const input=React.useRef(null),search=React.useRef(null);
    const id=new URLSearchParams(location.search).get('patientId')||location.pathname.match(/^\/patients\/([^/]+)$/)?.[1]||'';
    const people=React.useMemo(()=>Object.values(store.patients||{}).filter(p=>!p._deleted)
      .sort((a,b)=>String(a.name||'').localeCompare(String(b.name||'')))
      .map(person=>({person,keys:[person.name,person.id,person.contact].map(normaliseSearch)})),[store.patients]);
    const patient=React.useMemo(()=>people.find(p=>String(p.person.id)===decodeURIComponent(id))?.person,[id,people]);
    const matches=React.useMemo(()=>{
      if(!open)return [];
      const q=normaliseSearch(query),result=[];
      for(const item of people){if(item.keys.some(key=>key.includes(q)))result.push(item.person);if(result.length===8)break;}
      return result;
    },[people,query,open]);
    const exam=React.useMemo(()=>patient?latestExam(Object.values(store.entities?.examinations||{}),patient.id):null,[patient,store.entities?.examinations]);
    React.useEffect(()=>{
      let frame;const refresh=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>setStore(read()));},keyboard=event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();input.current?.focus();input.current?.select();setOpen(true);}},outside=event=>{if(!search.current?.contains(event.target))setOpen(false);};
      window.addEventListener('emr-sync-status',refresh);window.addEventListener('focus',refresh);window.addEventListener('keydown',keyboard);document.addEventListener('pointerdown',outside);
      return()=>{cancelAnimationFrame(frame);window.removeEventListener('emr-sync-status',refresh);window.removeEventListener('focus',refresh);window.removeEventListener('keydown',keyboard);document.removeEventListener('pointerdown',outside);};
    },[]);
    React.useEffect(()=>{setQuery('');setOpen(false);setActive(0);setStore(read());},[location.pathname,location.search]);
    React.useLayoutEffect(()=>{
      if(!open)return;
      const list=search.current?.querySelector('[role=listbox]'),item=list?.querySelector('[aria-selected=true]');
      if(!item)return;
      const top=item.offsetTop,bottom=top+item.offsetHeight;
      if(top<list.scrollTop)list.scrollTop=top;
      else if(bottom>list.scrollTop+list.clientHeight)list.scrollTop=bottom-list.clientHeight;
    },[open,active,query]);
    const choose=person=>{setOpen(false);setQuery('');navigate('/patients/'+encodeURIComponent(person.id));};
    const page=destinations.find(([path])=>path===location.pathname)?.[ar?2:1]||({'/':['Overview','نظرة عامة'],'/patients':['Patients','المرضى'],'/reports':['Reports','التقارير'],'/secretary':['Reception','الاستقبال'],'/settings':['Settings','الإعدادات'],'/comrec-operations':['Clinic operations','إدارة العيادة'],'/insurance':['Insurance','التأمين'],'/topography-interpreter':['Topography','طبوغرافيا القرنية'],'/telexam':['Telexam','الفحص عن بُعد']}[location.pathname]?.[ar?1:0])||(ar?'الملف الطبي':'Patient chart');
    const badge=patient?.allergies||patient?.drugAllergies,patientAge=patient?getAge(patient):null;
    return h('section',{className:'clinical-shell'},
      h('div',{className:'clinical-appbar'},h('div',{className:'clinical-breadcrumb'},h('span',null,ar?'العيادة':'CLINIC WORKSPACE'),h('strong',null,page)),
        h('div',{className:'clinical-search',ref:search,onBlur:e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}},
          h('span',{className:'clinical-search-icon','aria-hidden':true},'⌕'),
          h('input',{ref:input,value:query,role:'combobox','aria-label':ar?'البحث عن مريض':'Find patient','aria-expanded':open,'aria-controls':'clinical-patient-results','aria-autocomplete':'list','aria-activedescendant':open&&matches[active]?'patient-option-'+matches[active].id:undefined,placeholder:ar?'الاسم أو رقم المريض':'Find patient by name or ID',onFocus:()=>setOpen(true),onChange:event=>{setQuery(event.target.value);setActive(0);setOpen(true);},onKeyDown:event=>{if(event.key==='Escape'){setOpen(false);return;}if(event.key==='ArrowDown'){event.preventDefault();setOpen(true);setActive(index=>open?Math.max(0,Math.min(index+1,matches.length-1)):0);}if(event.key==='ArrowUp'){event.preventDefault();setOpen(true);setActive(index=>Math.max(0,index-1));}if(event.key==='Enter'&&open&&matches[active]){event.preventDefault();choose(matches[active]);}}}),h('kbd',null,'⌘ K'),
          open&&h('div',{id:'clinical-patient-results',role:'listbox',className:'clinical-search-results'},matches.length?matches.map((person,index)=>h('button',{type:'button',role:'option',id:'patient-option-'+person.id,'aria-selected':index===active,key:person.id,tabIndex:-1,onMouseEnter:()=>setActive(index),onMouseDown:event=>event.preventDefault(),onClick:()=>choose(person)},h('span',{className:'clinical-search-avatar'},String(person.name||'?').slice(0,1)),h('span',null,h('strong',null,person.name),h('small',null,'ID '+person.id)))):h('p',null,ar?'لا توجد نتائج':'No matching patients'))),
        h('span',{className:'clinical-device-state'},store.backendOnline?(ar?'متصل':'Connected'):(ar?'محفوظ على الجهاز':'Saved on device'))),
      patient&&h('div',{className:'clinical-patient-banner'},
        h('div',{className:'clinical-patient-main'},h('span',{className:'clinical-avatar'},String(patient.name||'?').slice(0,1)),h('div',null,h('div',{className:'clinical-patient-name'},patient.name),h('div',{className:'clinical-patient-meta'},h('span',null,'ID '+patient.id),patient.dob&&h('span',null,(ar?'الميلاد: ':'DOB: ')+patient.dob),patientAge!=null&&h('span',null,String(patientAge)+(ar?' سنة':' years')),patient.contact&&h('span',null,patient.contact),patient._previousId&&h('span',null,(ar?'الرقم السابق: ':'Previous ID: ')+patient._previousId)))),
        h('div',{className:'clinical-patient-tools'},h('span',{className:badge?'clinical-allergy':'clinical-allergy-unrecorded'},badge?(ar?'الحساسية: ':'Allergies: ')+(Array.isArray(badge)?badge.join(', '):badge):(ar?'الحساسية غير مسجلة':'Allergies not recorded')),
          h('button',{type:'button',className:'btn btn-secondary',onClick:()=>navigate('/patients/'+encodeURIComponent(patient.id))},ar?'الملف الطبي':'Patient chart'),
          new URLSearchParams(location.search).has('patientId')&&h('button',{type:'button',className:'btn btn-secondary',onClick:()=>navigate(location.pathname)},ar?'كل المرضى':'All patients'))),
      patient&&h('nav',{className:'clinical-action-dock','aria-label':'Patient actions'},...destinations.map(([path,en,arabic])=>h(NavLink,{key:path,to:path+'?patientId='+encodeURIComponent(patient.id),className:({isActive})=>'clinical-dock-link'+(isActive?' active':'')},ar?arabic:en))),
      patient&&['/examinations','/patients/'+encodeURIComponent(patient.id)].includes(location.pathname)&&h('details',{className:'clinical-eye-summary',open:location.pathname.startsWith('/patients/')},
        h('summary',null,h('span',null,ar?'نظرة سريرية على العينين':'Ophthalmic snapshot'),h('small',null,exam?(ar?'فحص مسجل: ':'Recorded exam: ')+(exam.date||String(exam.createdAt||'').slice(0,10)):(ar?'لا يوجد فحص مسجل':'No examination recorded'))),
        h('div',{className:'clinical-eyes',dir:'ltr'},...['right','left'].map((side,index)=>h('section',{key:side,className:'clinical-eye clinical-eye-'+side,'aria-label':side==='right'?'Right eye OD':'Left eye OS'},h('div',{className:'clinical-eye-title'},h('span',null,index===0?'OD':'OS'),h('strong',null,index===0?(ar?'العين اليمنى':'Right eye'):(ar?'العين اليسرى':'Left eye'))),
          ...[[ar?'حدة الإبصار':'Unaided VA',exam?.unaided_va],[ar?'ضغط العين':'IOP (mmHg)',exam?.iop],[ar?'التصحيح الذاتي':'Subjective refraction',exam?.subjective]].map(([label,value])=>h('div',{className:'clinical-measurement',key:label},h('span',null,label),h('strong',null,eyeValue(value,side)||(ar?'غير مسجل':'Not recorded')))))))),
      patient&&location.pathname!=='/care-workspace'&&PortalAccountPanel&&h(PortalAccountPanel,{key:patient.id,patientId:patient.id}));
  }
  const READING_ROOM_URL='https://genododi.github.io/ophthalmology/';
  function renderClinicalNavigation(items,location,translate,language){
    const ar=language==='ar',groups=[['Workspace','مساحة العمل',['/','/patients','/care-workspace']],['Clinical','العيادة',['/examinations','/glasses','/medications-treatments','/investigations','/labs','/surgeries','/topography-interpreter','/telexam','/reports']],['Practice','الإدارة',['/secretary','/insurance','/comrec-operations','/settings']]];
    // The Ophthalmology Reading Room (infographic library) opens in a new tab;
    // it is a static public site, so nothing about the patient goes with it.
    const bookIcon=h('svg',{width:19,height:19,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:2,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':'true'},h('path',{d:'M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z'}),h('path',{d:'M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z'}));
    const learning=[h('div',{className:'clinical-nav-group',key:'Learning'},ar?'التعلم':'Learning'),
      h('a',{key:'infographics',href:READING_ROOM_URL,target:'_blank',rel:'noopener noreferrer',className:'nav-item nav-item-external',title:ar?'تفتح في نافذة جديدة':'Opens in a new tab'},bookIcon,h('span',{className:'nav-label'},ar?'إنفوجرافيك طب العيون':'Ophthalmology infographics'))];
    return [...groups.flatMap(([en,arabic,paths])=>[h('div',{className:'clinical-nav-group',key:en},ar?arabic:en),...paths.map(path=>items.find(item=>item.path===path)).filter(Boolean).map(item=>h(NavLink,{key:item.path,to:patientModulePath(item.path,location),end:item.path==='/',className:({isActive})=>'nav-item'+(isActive?' active':'')},h(item.icon,{size:19}),h('span',{className:'nav-label'},translate(item.label))))]),...learning];
  }
  return {ClinicalHeader,renderClinicalNavigation};
}
