// Checks an OphthaEMR download approval: "<username>.<signature>", signed by the
// clinic admin's private key (ECDSA P-256). Only the public key is published here,
// so this page can check codes but cannot create them.
(function(){
  'use strict';
  var KEY={"kty":"EC","crv":"P-256","x":"HyaWhilGlttI5w9UuAK-BwoHZIkOCfNH84TFpZFlLoM","y":"R2gh3sgWoqkEw2H411UQ87W1jjnYRviVN5i34oUvySU"}, PREFIX='ophtha-emr-app:v1:', STORE='ophtha-emr-approval', NAME=/^[a-z0-9][a-z0-9._-]{2,31}$/;
  function bytes(b64){var s=atob(b64.replace(/-/g,'+').replace(/_/g,'/'));var out=new Uint8Array(s.length);for(var i=0;i<s.length;i++)out[i]=s.charCodeAt(i);return out;}
  function parse(text){
    var raw=String(text||'').trim();var m=/(?:approve=|approval=)([^&#\s]+)/.exec(raw);if(m)raw=decodeURIComponent(m[1]);
    var dot=raw.lastIndexOf('.');if(dot<1)return null;
    var name=raw.slice(0,dot).toLowerCase(),sig=raw.slice(dot+1);
    return NAME.test(name)&&/^[A-Za-z0-9_-]{80,90}$/.test(sig)?{username:name,signature:sig,code:name+'.'+sig}:null;
  }
  async function verify(text){
    var p=parse(text);if(!p||!window.crypto||!crypto.subtle)return null;
    try{
      var key=await crypto.subtle.importKey('jwk',KEY,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
      var ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,bytes(p.signature),new TextEncoder().encode(PREFIX+p.username));
      return ok?p:null;
    }catch(e){return null;}
  }
  function saved(){try{return localStorage.getItem(STORE)||'';}catch(e){return '';}}
  function save(code){try{localStorage.setItem(STORE,code);}catch(e){}}
  function forget(){try{localStorage.removeItem(STORE);}catch(e){}}
  window.OphthaApproval={parse:parse,verify:verify,saved:saved,save:save,forget:forget};
})();
