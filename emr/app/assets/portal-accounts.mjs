export function createPortalAccountPanel({React}) {
  const h=React.createElement;
  return function PortalAccountPanel({patientId}){
    const [account,setAccount]=React.useState(null),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(false),[copied,setCopied]=React.useState(false);
    const currentPatient=React.useRef(patientId);currentPatient.current=patientId;
    async function load(){
      try{
        const response=await fetch('/api/portal/admin/accounts/'+encodeURIComponent(patientId),{cache:'no-store',headers:{'X-EMR-Portal-Admin':'1'}});
        if(currentPatient.current!==patientId)return;
        if(response.status===404){setAccount(null);setError('');return;}
        const body=await response.json();if(currentPatient.current!==patientId)return;if(!response.ok)throw new Error(body.error||'Portal account is unavailable.');setAccount(body);setError('');
      }catch(error){if(currentPatient.current===patientId)setError(error.message);}
    }
    React.useEffect(()=>{if(!patientId)return;currentPatient.current=patientId;setAccount(null);setCopied(false);setBusy(false);setError('');load();const focus=()=>load();window.addEventListener('focus',focus);return()=>{currentPatient.current=null;window.removeEventListener('focus',focus);};},[patientId]);
    if(!patientId)return null;
    async function invite(){
      if(account?.status==='active'&&!window.confirm('Create a password-reset link for this patient? Their current password stays valid until the new link is used.'))return;
      setBusy(true);setError('');setCopied(false);
      try{const response=await fetch('/api/portal/admin/accounts/'+encodeURIComponent(patientId)+'/invitation',{method:'POST',headers:{'Content-Type':'application/json','X-EMR-Portal-Admin':'1'},body:'{}'});const body=await response.json();if(currentPatient.current!==patientId)return;if(!response.ok)throw new Error(body.error||'Unable to create an activation link.');setAccount(body);}catch(error){if(currentPatient.current===patientId)setError(error.message);}finally{if(currentPatient.current===patientId)setBusy(false);}
    }
    async function copy(){try{await navigator.clipboard.writeText(account.activationUrl);setCopied(true);}catch{window.prompt('Copy this private patient activation link:',account.activationUrl);}}
    return h('details',{className:'care-portal-account'},h('summary',null,'Patient portal · '+(account?.status==='active'?'Active':account?'Awaiting activation':'Account setup')),
      h('p',null,account?'Patient ID: '+account.username:'New patient accounts are created automatically after registration syncs with the Mac.'),
      account&&h('p',null,account.status==='active'?'The patient can sign in with their ID and password. Their synced records are available automatically.':'Give the patient their private activation link to create a password.'),
      error&&h('p',{role:'alert',className:'care-error'},error),
      h('div',{className:'care-context'},
        account?.activationUrl&&h('button',{type:'button',className:'btn btn-secondary',onClick:copy},copied?'Link copied':'Copy private activation link'),
        h('button',{type:'button',className:'btn btn-secondary',disabled:busy,onClick:invite},account?.status==='active'?'Create password-reset link':account?'Renew activation link':'Create portal account'),
        account&&h('a',{href:account.loginUrl,target:'_blank',rel:'noopener noreferrer',className:'btn btn-secondary'},'Open account portal')),
      account?.activationExpiresAt&&h('p',{className:'care-muted'},'Activation link expires '+new Date(account.activationExpiresAt).toLocaleDateString()+'.'),
      h('p',{className:'care-muted'},'Available on the clinic network while the Mac is awake. Share activation links privately.'));
  };
}
