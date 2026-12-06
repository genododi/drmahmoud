async function admin(path,body,signal){
  const response=await fetch('/api/portal/admin/'+path,{method:body?'POST':'GET',signal,cache:'no-store',headers:{'X-EMR-Portal-Admin':'1','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  if(!response.ok)throw new Error(response.status===404?'Install the clinic portal update to enable welcome messages.':'Cannot reach the clinic. Reconnect and try again.');
  return response.json();
}
export function createWelcomePanel({React,LegacyPanel}){
  const h=React.createElement;
  const states={excluded:'SEC patient: messages and portal are off · مريض SEC: الرسائل والبوابة متوقفة',queued:'Queued · قيد الانتظار',sending:'Submitting · جارٍ الإرسال',accepted:'Accepted by SMS provider · قُبلت للإرسال',review:'Check SMS provider before resending · راجع حالة الإرسال',missing_phone:'Check mobile number · راجع رقم الهاتف',draft:'Draft ready · المسودة جاهزة'};
  return function WelcomePanel({patientId='',initialOpen=false}){
    const [open,setOpen]=React.useState(initialOpen),[people,setPeople]=React.useState([]),[status,setStatus]=React.useState(null);
    const [selected,setSelected]=React.useState([]),[query,setQuery]=React.useState(''),[results,setResults]=React.useState([]),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(false),[link,setLink]=React.useState('');
    const attempt=React.useRef(null),current=React.useRef(true);
    React.useEffect(()=>{current.current=true;return()=>{current.current=false;};},[]);
    React.useEffect(()=>{
      if(!open)return;
      const abort=new AbortController();
      async function load(){
        try{
          const config=await admin('status',null,abort.signal);
          if(!config.passwordless){setStatus(config);throw new Error('The clinic backend is running the previous portal. Install the portal update to enable passwordless sign-in and messaging.');}
          setStatus(config);const rows=await admin('welcomes',null,abort.signal);setPeople(rows);setError('');
        }catch(e){if(!abort.signal.aborted)setError(e.message);}
      }
      load();const timer=setInterval(()=>{if(!document.hidden)load();},15000);
      return()=>{abort.abort();clearInterval(timer);};
    },[open]);
    const ids=patientId?[patientId]:selected;
    const visible=people.filter(p=>patientId?p.id===patientId:[p.name,p.id,p.contact].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
    async function send(channel){
      if(busy || !ids.length)return;
      if(channel==='sms' && !window.confirm('Queue a welcome SMS for '+ids.length+' selected patient(s)?'))return;
      setBusy(true);setError('');
      const signature=JSON.stringify([channel,ids]);
      if(attempt.current?.signature!==signature)attempt.current={signature,id:crypto.randomUUID()};
      try{
        const rows=await admin('welcomes',{ids,channel,requestId:attempt.current.id});
        if(!current.current)return;
        setResults(rows);attempt.current=null;
        if(channel==='sms'){setSelected([]);setPeople(await admin('welcomes'));}
      }catch(e){if(current.current)setError(e.message);}finally{if(current.current)setBusy(false);}
    }
    async function privateLink(){
      setBusy(true);setError('');
      try{const data=await admin('accounts/'+encodeURIComponent(patientId)+'/link',{});if(current.current)setLink(data.url);}
      catch(e){if(current.current)setError(e.message);}finally{if(current.current)setBusy(false);}
    }
    return h('details',{open,onToggle:e=>setOpen(e.currentTarget.open),className:'care-portal-account'},
      h('summary',null,patientId?'Patient portal · بوابة المريض':'Welcome messages · رسائل الترحيب'),
      open&&h(React.Fragment,null,error&&h('p',{role:'alert'},error),
        status && !status.passwordless && patientId && LegacyPanel && h(LegacyPanel,{patientId}),
        status?.passwordless&&h(React.Fragment,null,!status.smsConfigured&&h('p',{role:'status'},'SMS gateway is off. SMS welcomes stay queued.'),
          patientId&&h('div',{className:'care-context'},h('a',{href:status.loginUrl,target:'_blank',rel:'noopener noreferrer'},'Open patient portal'),status.privateLinks===true&&h('button',{type:'button',disabled:busy,onClick:privateLink},'Issue one-time sign-in link'),link&&h('label',null,'Share privately · صالح لمدة ١٠ دقائق',h('input',{readOnly:true,value:link,onFocus:e=>e.target.select()}))),
          !patientId&&h('input',{type:'search',placeholder:'Name, ID or mobile · الاسم أو رقم الملف أو الهاتف','aria-label':'Filter patients',value:query,onChange:e=>setQuery(e.target.value)}),
          h('div',{className:'welcome-patients'},visible.map(p=>h('label',{key:p.id},!patientId&&h('input',{type:'checkbox',checked:ids.includes(p.id),disabled:busy,onChange:()=>setSelected(old=>old.includes(p.id)?old.filter(id=>id!==p.id):[...old,p.id])}),h('span',null,p.name+' · '+p.id+' · '+(p.contact||'No mobile')),h('small',null,states[p.state])))),
          h('div',{className:'care-context'},h('button',{type:'button',className:'btn btn-primary',disabled:busy||!ids.length,onClick:()=>send('sms')},'Queue SMS ('+ids.length+')'),h('button',{type:'button',className:'btn btn-secondary',disabled:busy||!ids.length,onClick:()=>send('whatsapp')},'Prepare WhatsApp drafts ('+ids.length+')')),
          !status.smsConfigured&&h('button',{type:'button',className:'btn btn-secondary',disabled:busy||!ids.length,onClick:()=>send('device_sms')},'Prepare device SMS drafts ('+ids.length+')'),
          results.length>0&&h('ul',{'aria-live':'polite'},results.map(row=>h('li',{key:row.id},row.id+' · ',row.url?h('a',{href:row.url,target:'_blank',rel:'noopener noreferrer'},row.state==='sms_draft'?'Review in Messages · مراجعة الرسالة النصية':'Review and send in WhatsApp · مراجعة وإرسال'):states[row.state]))))));
  };
}
