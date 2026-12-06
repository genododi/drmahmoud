// Close the phone navigation drawer after choosing a module.
document.addEventListener('click',event=>{
  if (!window.matchMedia('(max-width:720px)').matches) return;
  if (event.target.closest('.sidebar .nav-item')) {
    const sidebar = document.querySelector('.sidebar:not(.collapsed)');
    sidebar?.querySelector('.sidebar-toggle')?.click();
  }
});
// Keep shared Mac and iPhone releases current without discarding open forms.
// A new release is downloaded in the background. It is applied automatically
// (a plain reload) only when nothing is being edited: when the app is reopened
// or after two quiet minutes. While a form has unsaved typing, the notice waits
// for the user to tap Reload.
export const editingState = (() => {
  let dirty = false;
  const ignore = el => !el || el.closest('#emr-update-notice, .mpp, .global-search, [role="search"], [role="combobox"], input[type="search"]');
  const mark = event => { if (!ignore(event.target) && event.target.closest('input, textarea, select, [contenteditable="true"]')) dirty = true; };
  document.addEventListener('input', mark, true);
  document.addEventListener('change', mark, true);
  // Saving, cancelling or changing screen ends the edit.
  document.addEventListener('click', event => {
    const button = event.target.closest('button, a');
    if (button && (button.type === 'submit' || /^(save|update|cancel|register|حفظ|تحديث|إلغاء)/i.test((button.textContent || '').trim()))) setTimeout(() => { dirty = false; }, 1500);
  }, true);
  for (const method of ['pushState', 'replaceState']) {
    const original = history[method];
    history[method] = function (...args) { const before = location.pathname; const result = original.apply(this, args); if (location.pathname !== before) dirty = false; return result; };
  }
  window.addEventListener('popstate', () => { dirty = false; });
  return { get dirty() { return dirty || !!document.querySelector('.mpp'); }, reset() { dirty = false; } };
})();

if ('serviceWorker' in navigator) {
  let hadController = !!navigator.serviceWorker.controller;
  let updateReady = false, lastActivity = Date.now();
  for (const type of ['pointerdown', 'keydown', 'input', 'scroll']) document.addEventListener(type, () => { lastActivity = Date.now(); }, {capture: true, passive: true});
  const applyIfSafe = reason => {
    if (!updateReady || editingState.dirty) return false;
    try { sessionStorage.setItem('emr-auto-updated', reason); } catch { /* storage may be blocked */ }
    location.reload();
    return true;
  };
  const showNotice = () => {
    if (document.getElementById('emr-update-notice')) return;
    const notice = document.createElement('aside');
    notice.id = 'emr-update-notice';
    notice.setAttribute('role','status');
    notice.style.cssText = 'position:fixed;top:calc(12px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:10000;max-width:90vw;padding:12px 16px;border-radius:12px;background:#0f766e;color:white;box-shadow:0 4px 20px #0003;display:flex;gap:12px;align-items:center;';
    const text = document.createElement('span');
    text.textContent = 'An EMR update is ready. It installs automatically when you finish editing, or reload now.';
    const button = document.createElement('button');
    button.textContent = 'Reload';
    button.style.cssText = 'background:white;color:#0f766e;border:0;border-radius:6px;padding:8px;cursor:pointer;';
    button.onclick = () => location.reload();
    notice.append(text,button);
    document.body.append(notice);
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) { hadController = true; return; }
    updateReady = true;
    if (document.visibilityState === 'hidden') return; // applied when the app is reopened
    if (Date.now() - lastActivity > 120000 && applyIfSafe('idle')) return;
    showNotice();
  });
  const check = async () => {
    if (!navigator.onLine || document.visibilityState !== 'visible') return;
    try { const registration = await navigator.serviceWorker.getRegistration(); await registration?.update(); } catch { /* Offline edits continue in the existing store. */ }
  };
  window.addEventListener('online',check);
  document.addEventListener('visibilitychange',() => {
    if (document.visibilityState === 'visible' && applyIfSafe('reopened')) return;
    check();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) applyIfSafe('reopened'); });
  window.addEventListener('load',check);
  setInterval(() => { if (Date.now() - lastActivity > 120000) applyIfSafe('idle'); }, 30000);
  setInterval(check,5*60*1000);
}
