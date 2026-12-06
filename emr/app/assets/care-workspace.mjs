import {modules, queueStages, sampleStages, readinessItems, patientTimeline, recordTitle, recordDate, linkedSample, stageUpdate, linkedInvoice, stockAvailability} from './care-model.mjs';

export function patientModulePath(path, location) {
  const supported = ['/examinations','/glasses','/medications-treatments','/investigations','/surgeries','/labs','/care-workspace'];
  if (!supported.includes(path)) return path;
  const id = new URLSearchParams(location.search).get('patientId') || location.pathname.match(/^\/patients\/([^/]+)$/)?.[1];
  return id ? path+'?patientId='+encodeURIComponent(decodeURIComponent(id)) : path;
}

// Uses the recovered application's own repository and offline queue.
export function createCareWorkspace({React, db, useLocation, useNavigate, useLanguage, readCollections, PortalAccountPanel}) {
  const h = React.createElement;
  const button = (text, onClick, props = {}) => h('button', {type:'button', className:'btn btn-secondary', onClick, ...props}, text);
  const field = (label, child) => h('label', {className:'care-field'}, h('span',null,label), child);
  const options = list => list.map(value => h('option', {key:value,value},value));
  const card = (title, ...children) => h('section',{className:'care-card'},h('h2',null,title),...children);
  const today = () => new Date().toLocaleDateString('en-CA');

  function ContextBar() {
    const location = useLocation();
    const navigate = useNavigate();
    const id = new URLSearchParams(location.search).get('patientId') || location.pathname.match(/^\/patients\/([^/]+)$/)?.[1];
    if (!id || location.pathname === '/care-workspace') return null;
    return h(React.Fragment,null,h('div',{className:'care-context'}, h('span',null,'Shared patient record · ',decodeURIComponent(id)),
      button('Timeline & workflows',()=>navigate('/care-workspace?patientId='+encodeURIComponent(decodeURIComponent(id)))),
      button('Patient chart',()=>navigate('/patients/'+encodeURIComponent(decodeURIComponent(id)))),
      new URLSearchParams(location.search).has('patientId') && button('Show all patients',()=>navigate(location.pathname))),PortalAccountPanel&&h(PortalAccountPanel,{patientId:decodeURIComponent(id)}));
  }

  function Workspace() {
    const location = useLocation(), navigate = useNavigate();
    const ar = useLanguage().language==='ar';
    const patientId = new URLSearchParams(location.search).get('patientId') || '';
    const [patients, setPatients] = React.useState([]);
    const [collections, setCollections] = React.useState({});
    const [visitId,setVisitId] = React.useState('');
    const [tab,setTab] = React.useState('timeline');
    const [error,setError] = React.useState('');
    const [notice,setNotice] = React.useState('');
    const [busy,setBusy] = React.useState(false);
    const [orderKey,setOrderKey] = React.useState('');
    const [surgeryId,setSurgeryId] = React.useState('');
    const [itemId,setItemId] = React.useState('');
    const [quantity,setQuantity] = React.useState('1');
    const [invoiceKey,setInvoiceKey] = React.useState('');
    const [amount,setAmount] = React.useState('');
    const [sync,setSync] = React.useState(null);
    const refresh = React.useCallback(async () => {
      try {
        const types = [...new Set([...modules.map(m=>m[0]), 'inventoryItems'])];
        const snapshot=readCollections(types);
        setPatients(snapshot.people);setCollections(snapshot.collections);
      } catch(e) {setError(e.message);}
    },[]);
    React.useEffect(()=>{
      refresh();
      let frame;const changed = event => {setSync(event.detail);cancelAnimationFrame(frame);frame=requestAnimationFrame(refresh);};
      window.addEventListener('emr-sync-status',changed);
      window.addEventListener('focus',refresh);
      const timer = setInterval(()=>{if(!document.hidden)refresh();},30000);
      return ()=>{cancelAnimationFrame(frame);clearInterval(timer);window.removeEventListener('emr-sync-status',changed);window.removeEventListener('focus',refresh);};
    },[refresh]);
    React.useEffect(()=>{setVisitId('');setOrderKey('');setSurgeryId('');setInvoiceKey('');setNotice('');},[patientId]);
    const act = async action => {
      if(busy) return;
      setBusy(true);setError('');setNotice('');
      try {await action();await refresh();setNotice('Saved on this device. The EMR will sync it when the Mac is reachable.');}
      catch(e){setError(e.message);} finally{setBusy(false);}
    };
    const records = type => (collections[type]||[]).filter(r=>!r._deleted && String(r.patientId)===String(patientId));
    const timeline = patientTimeline(collections,patientId,visitId);
    const orders = timeline.filter(item=>['labs','investigations'].includes(item.type));
    const surgeries = records('surgeries');
    const surgery = surgeries.find(s=>s.id===surgeryId);
    const stock = stockAvailability(collections.inventoryItems||[],collections.surgeries||[]);
    const [todayOnly,setTodayOnly]=React.useState(false);
    const todayIds=new Set([...(collections.visits||[]),...(collections.appointments||[])].filter(r=>String(r.date||r.visitDate||r.appointmentDate||r.createdAt||'').slice(0,10)===today()).map(r=>r.patientId));
    const patientChoices=todayOnly?patients.filter(p=>p.id===patientId||todayIds.has(p.id)):patients;
    const patient = patients.find(p=>p.id===patientId);
    const pickRecord = (label,value,onChange,list) => field(label,h('select',{value,onChange:e=>onChange(e.target.value),className:'form-input'},h('option',{value:''},label==='Visit filter'?'All visits':'Select…'),...list));
    const link = (text,path) => button(text,()=>navigate(path+'?patientId='+encodeURIComponent(patientId)));

    return h('div',{className:'care-workspace'},
      h('header',{className:'care-heading'},h('div',null,h('h1',null,ar?'مسار رعاية المريض':'Care workspace'),h('p',null,'One patient, connected clinical and clinic workflows.')),
        button(ar?'مزامنة الآن':'Sync now',()=>act(()=>db.syncNow()),{disabled:busy})),
      error && h('p',{className:'care-error',role:'alert'},error),
      notice && h('p',{className:'care-notice',role:'status'},notice),
      sync && h('p',{className:'care-muted'},sync.backendOnline===false?'Offline · changes stay in the existing sync queue.':'Uses the same sync queue as the patient chart.'),
      h('label',{className:'care-check'},h('input',{type:'checkbox',checked:todayOnly,onChange:e=>setTodayOnly(e.target.checked)}),ar?'زيارات اليوم':'Today’s visits'),
      h('div',{className:'care-selectors'},pickRecord(ar?'المريض':'Patient',patientId,id=>navigate('/care-workspace'+(id?'?patientId='+encodeURIComponent(id):'')),patientChoices.map(p=>h('option',{key:p.id,value:p.id},p.name+' · '+p.id))),
        pickRecord('Visit filter',visitId,setVisitId,records('visits').map(v=>h('option',{key:v.id,value:v.id},recordDate(v)+' · '+(v.reason||v.id))))),
      !patientId&&h(PortalAccountPanel,{initialOpen:new URLSearchParams(location.search).has('welcomes')}),
      !patientId ? card('Select a patient',h('p',null,'Choose a patient to view their connected record and worklists.')) : h(React.Fragment,null,
        PortalAccountPanel&&h(PortalAccountPanel,{key:patientId,patientId}),
        h('div',{className:'care-context'},h('strong',null,patient?.name||patientId),link('Patient chart','/patients/'+encodeURIComponent(patientId)),...modules.filter(m=>['examinations','investigations','labs','surgeries','medications'].includes(m[0])).map(m=>h('span',{key:m[0]},link(m[1],m[2])))),
        h('nav',{className:'care-tabs','aria-label':'Patient workflows'},...['timeline','reception','samples','surgery','billing'].map(name=>button(ar?({timeline:'السجل الزمني',reception:'الاستقبال',samples:'العينات',surgery:'العمليات',billing:'الفواتير'})[name]:name[0].toUpperCase()+name.slice(1),()=>setTab(name),{'aria-pressed':tab===name,className:tab===name?'btn btn-primary':'btn btn-secondary'}))),
        tab==='timeline' && card('Patient timeline',timeline.length===0?h('p',null,'No records for this selection.'):h('ol',{className:'care-timeline'},...timeline.map(({type,label,path,record})=>h('li',{key:type+record.id},h('small',null,recordDate(record).slice(0,10)+' · '+label),h('strong',null,recordTitle(type,record)),h('span',null,record.status||'',record.visitId?' · Linked visit':''),link('Open '+label,path))))),
        tab==='reception' && card('Reception & dilation',h('p',{className:'care-muted'},'Track arrival and dilation readiness. Clinical instructions remain in the chart.'),
          records('appointments').length===0?h('p',null,'No appointments. Create one in Secretary, then track it here.'):records('appointments').map(record=>h('div',{className:'care-row',key:record.id},h('strong',null,recordDate(record)+' '+(record.time||'')),
            field('Queue stage',h('select',{className:'form-input',value:record.workflowStage||'Booked',disabled:busy,onChange:e=>act(()=>db.appointments.update(record.id,{workflowStage:e.target.value,workflowHistory:[...(record.workflowHistory||[]),{stage:e.target.value,at:new Date().toISOString()}]}))},...options(queueStages))),
            field('Dilation status',h('select',{className:'form-input',value:record.dilationStatus||'Not started',disabled:busy,onChange:e=>act(()=>db.appointments.update(record.id,{dilationStatus:e.target.value,dilationUpdatedAt:new Date().toISOString()}))},...options(['Not started','In progress','Ready','Not required']))),
            h('small',null,record.dilationUpdatedAt?'Last dilation update: '+new Date(record.dilationUpdatedAt).toLocaleString():''))),link('Open Secretary','/secretary')),
        tab==='samples' && card('Linked sample processing',
          pickRecord('Investigation / lab order',orderKey,setOrderKey,orders.map(({type,record})=>h('option',{key:type+record.id,value:type+':'+record.id},recordTitle(type,record)+' · '+recordDate(record).slice(0,10)))),
          button('Create sample from order',()=>act(async()=>{const order=orders.find(o=>o.type+':'+o.record.id===orderKey);if(!order)throw new Error('Select an order.');if(records('sampleRecords').some(s=>s.sourceType===order.type&&s.sourceRecordId===order.record.id))throw new Error('A sample is already linked to this order.');await db.sampleRecords.create(linkedSample(order.type,order.record,patientId));}),{disabled:busy||!orderKey}),
          ...records('sampleRecords').map(record=>h('div',{className:'care-row',key:record.id},h('strong',null,record.title||'Sample'),h('small',null,record.sourceType?'Linked to '+record.sourceType:'Existing sample'),
            field('Processing stage',h('select',{className:'form-input',value:record.status||'Requested',disabled:busy,onChange:e=>act(()=>db.sampleRecords.update(record.id,stageUpdate(record,e.target.value,sampleStages)))},...(!sampleStages.includes(record.status)&&record.status?[h('option',{value:record.status,key:record.status},record.status)]:[]),...options(sampleStages))),
            h('small',null,(record.stageHistory||[]).map(stage=>stage.status+' '+new Date(stage.at).toLocaleString()).join(' → '))))),
        tab==='surgery' && card('Surgery preparation & planned stock',
          pickRecord('Surgery',surgeryId,setSurgeryId,surgeries.map(s=>h('option',{key:s.id,value:s.id},recordTitle('surgeries',s)+' · '+recordDate(s).slice(0,10)))),
          surgery && h(React.Fragment,null,h('p',{className:'care-muted'},'Checklist entries record staff review. They do not grant clinical clearance.'),
            ...readinessItems.map(item=>h('label',{className:'care-check',key:item},h('input',{type:'checkbox',checked:!!surgery.readinessChecklist?.[item],disabled:busy,onChange:e=>act(()=>db.surgeries.update(surgery.id,{readinessChecklist:{...surgery.readinessChecklist,[item]:e.target.checked},readinessUpdatedAt:new Date().toISOString()}))}),item)),
            pickRecord('Inventory item',itemId,setItemId,stock.map(item=>h('option',{key:item.id,value:item.id},item.itemName+' · available after plans: '+item.available))),
            field('Planned quantity',h('input',{type:'number',min:1,step:1,className:'form-input',value:quantity,onChange:e=>setQuantity(e.target.value)})),
            button('Add to surgery plan',()=>act(async()=>{const item=stock.find(i=>i.id===itemId),qty=Number(quantity);if(!item||!Number.isInteger(qty)||qty<=0)throw new Error('Select stock and enter a whole quantity greater than zero.');if(qty>item.available)throw new Error('Planned quantity exceeds available stock.');await db.surgeries.update(surgery.id,{consumablePlan:[...(surgery.consumablePlan||[]),{id:crypto.randomUUID(),inventoryItemId:item.id,itemName:item.itemName,quantity:qty,plannedAt:new Date().toISOString()}]});}),{disabled:busy||!itemId}),
            h('p',{className:'care-muted'},'Plans help coordinate stock; they do not deduct physical inventory.'),
            ...(surgery.consumablePlan||[]).map(line=>h('div',{className:'care-row',key:line.id},h('span',null,line.itemName+' × '+line.quantity),button('Remove from plan',()=>act(()=>db.surgeries.update(surgery.id,{consumablePlan:surgery.consumablePlan.filter(l=>l.id!==line.id)})),{disabled:busy}))))),
        tab==='billing' && card('Billing linked to clinical work',
          pickRecord('Clinical record',invoiceKey,setInvoiceKey,timeline.filter(r=>['examinations','investigations','labs','surgeries','treatments'].includes(r.type)).map(({type,record})=>h('option',{key:type+record.id,value:type+':'+record.id},recordTitle(type,record)+' · '+recordDate(record).slice(0,10)))),
          field('Amount (clinic currency)',h('input',{type:'number',min:0,step:'0.01',className:'form-input',value:amount,onChange:e=>setAmount(e.target.value)})),
          button('Create linked draft invoice',()=>act(async()=>{const source=timeline.find(r=>r.type+':'+r.record.id===invoiceKey);if(!source)throw new Error('Select a clinical record.');if(records('serviceInvoices').some(i=>i.sourceType===source.type&&i.sourceRecordId===source.record.id&&i.status!=='Cancelled'))throw new Error('An active invoice is already linked to this record.');await db.serviceInvoices.create(linkedInvoice(source.type,source.record,amount));}),{disabled:busy||!invoiceKey}),
          ...records('serviceInvoices').map(invoice=>h('div',{className:'care-row',key:invoice.id},h('strong',null,invoice.service||'Invoice'),h('span',null,String(invoice.amount??'')+' · '+(invoice.status||'Draft')),h('small',null,invoice.sourceType?'Linked to '+invoice.sourceType:'Existing invoice'))),link('Review invoices & approvals','/comrec-operations'))));
  }
  function SecPatients(){
    const ar=useLanguage().language==='ar', navigate=useNavigate();
    const [people,setPeople]=React.useState([]),[query,setQuery]=React.useState('');
    React.useEffect(()=>{
      const refresh=()=>setPeople(readCollections([]).people.filter(p=>p.subsection==='SEC' && !p._deleted));
      refresh();
      window.addEventListener('focus',refresh);
      window.addEventListener('emr-sync-status',refresh);
      return ()=>{window.removeEventListener('focus',refresh);window.removeEventListener('emr-sync-status',refresh);};
    },[]);
    const term=query.trim().toLocaleLowerCase();
    const matches=people.filter(p=>[p.name,p.id,p.comrecId].some(value=>String(value??'').toLocaleLowerCase().includes(term)));
    return h('main',{className:'care-workspace'},h('h1',null,'SEC'),
      card(ar?'مرضى كومريك':'Comrec patients',
        people.length>0 && field(ar?'الاسم أو رقم الملف':'Name or file ID',h('input',{type:'search',className:'form-input',value:query,onChange:e=>setQuery(e.target.value)})),
        matches.length?h('ul',null,...matches.map(p=>h('li',{key:p.id},button([p.name,p.comrecId||p.id].join(' · '),()=>navigate('/patients/'+encodeURIComponent(p.id)))))):
        h('p',null,people.length?(ar?'لا توجد نتائج':'No matching patients.'):(ar?'لم تُستورد سجلات كومريك إلى هذا القسم بعد.':'No Comrec records have been imported into SEC yet.'))));
  }
  return {SecPatients,Workspace,ContextBar};
}
