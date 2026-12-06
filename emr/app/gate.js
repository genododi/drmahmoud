// Runs before the app: the EMR loads only for an approved username. The approval
// can arrive in the address (?approval=…, kept so "Add to Home Screen" carries it
// into the installed app) or be pasted here.
(function(){
  'use strict';
  var APP={"css":["/drmahmoud/emr/app/assets/index-Df0SHFJS.css","/drmahmoud/emr/app/assets/care-workspace.css","/drmahmoud/emr/app/assets/clinical-workspace.css"],"modules":["/drmahmoud/emr/app/assets/index-CzH0q5No.js","/drmahmoud/emr/app/assets/release-updates.mjs"]};
  function start(){
    APP.css.forEach(function(href){var l=document.createElement('link');l.rel='stylesheet';l.href=href;document.head.appendChild(l);});
    APP.modules.forEach(function(src){var s=document.createElement('script');s.type='module';s.src=src;document.head.appendChild(s);});
  }
  function form(message){
    var root=document.getElementById('root');
    root.innerHTML='<main class="gate"><img src="horus-eye-source-v5.png" alt=""><h1>OphthaEMR</h1><p>'+message+'</p>'+
      '<label for="gate-code">Approval link or code · رابط أو رمز الموافقة</label><textarea id="gate-code" rows="3" autocomplete="off" spellcheck="false"></textarea>'+
      '<button id="gate-go" type="button">Open the app · فتح التطبيق</button><p id="gate-msg" role="status"></p>'+
      '<p class="gate-small"><a href="../">Request access · طلب الوصول</a></p></main>';
    bindGate();
    addStyle();
  }
  function addStyle(){
    if(document.getElementById('gate-style'))return;
    var style=document.createElement('style');style.id='gate-style';
    style.textContent='.gate{max-width:440px;margin:0 auto;padding:calc(32px + env(safe-area-inset-top)) 20px 32px;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#172d34;text-align:center}.gate img{width:96px;border-radius:22px}.gate h1{margin:12px 0 4px}.gate label{display:block;text-align:start;font-weight:650;margin-top:18px}.gate textarea,.gate input{width:100%;box-sizing:border-box;border:1px solid #bcd3d1;border-radius:12px;padding:10px;font:14px ui-monospace,monospace}.gate button{width:100%;min-height:48px;margin-top:12px;border:0;border-radius:12px;background:#0f766e;color:#fff;font:inherit;font-weight:700}.gate-small{font-size:14px}#gate-msg{color:#8a2a1f;min-height:1.5em}';
    document.head.appendChild(style);
  }
  function bindGate(){
    document.getElementById('gate-go').onclick=async function(){
      var p=await OphthaApproval.verify(document.getElementById('gate-code').value);
      if(!p){document.getElementById('gate-msg').textContent='This code is not valid. Copy the whole link from your approval message. · الرمز غير صالح.';return;}
      OphthaApproval.save(p.code);location.replace(location.pathname+'?approval='+encodeURIComponent(p.code));
    };
  }
  // Each copy prints its own clinic's details, set here on first launch.
  var PROFILE='ophtha_emr_clinic_profile';
  var FIELDS=[['name','Doctor or clinic name (English)','text'],['nameAr','الاسم بالعربية','text'],['title1','Title, e.g. Consultant Ophthalmologist','text'],['title1Ar','اللقب بالعربية','text'],['address','Address','text'],['addressAr','العنوان بالعربية','text'],['phone','Clinic phone','tel']];
  function readProfile(){try{return JSON.parse(localStorage.getItem(PROFILE)||'null');}catch(e){return null;}}
  function esc(v){return String(v||'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function profileForm(p){
    var current=readProfile()||{};
    var root=document.getElementById('root');
    root.innerHTML='<main class="gate"><img src="horus-eye-source-v5.png" alt=""><h1>Clinic profile</h1><p>Printed on your prescriptions and reports. You can change it later from the sidebar. · تظهر هذه البيانات في المطبوعات.</p>'+
      FIELDS.map(function(f){return '<label for="pf-'+f[0]+'">'+f[1]+'</label><input id="pf-'+f[0]+'" type="'+f[2]+'" value="'+esc(current[f[0]])+'" maxlength="120"'+(/Ar$/.test(f[0])?' dir="rtl"':'')+'>';}).join('')+
      '<button id="pf-save" type="button">Save and open · حفظ وفتح</button><p id="gate-msg" role="status"></p></main>';
    document.getElementById('pf-save').onclick=function(){
      var data={};FIELDS.forEach(function(f){data[f[0]]=document.getElementById('pf-'+f[0]).value.trim();});
      if(!data.name){document.getElementById('gate-msg').textContent='Enter the doctor or clinic name.';return;}
      try{localStorage.setItem(PROFILE,JSON.stringify(data));}catch(e){}
      location.replace(location.pathname+'?approval='+encodeURIComponent(p.code));
    };
  }
  (async function(){
    var params=new URLSearchParams(location.search),fromUrl=params.get('approval');
    var p=await OphthaApproval.verify(fromUrl||OphthaApproval.saved());
    if(p&&(params.has('profile')||!readProfile())){OphthaApproval.save(p.code);addStyle();profileForm(p);return;}
    if(p){OphthaApproval.save(p.code);document.documentElement.dataset.approvedUser=p.username;start();return;}
    form(fromUrl?'This approval code is not valid. · رمز الموافقة غير صالح.':'This copy of OphthaEMR opens after the admin approves your request. · يعمل التطبيق بعد موافقة المسؤول على طلبك.');
  })();
})();
