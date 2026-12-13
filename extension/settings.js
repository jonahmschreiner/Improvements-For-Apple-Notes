const $ = q => document.querySelector(q);
document.title = $('h1').textContent = chrome.runtime.getManifest().name;
const statusLine = $('p');
const inputs = [...document.querySelectorAll('input')];
const storage = chrome.storage.local;
function render(data) {
  for (const input of inputs) {
    input.checked = input.id === 'session'
      ? data.folder !== false && data.note !== false
      : data[input.id] !== false;
    input.disabled = false;
  }
}
function fail() { statusLine.textContent = 'Storage unavailable. Reopen settings to retry.'; }
chrome.storage.onChanged.addListener((changes,area)=>{
  if (area !== 'local') return;
  for (const input of inputs)
    if (input.id === 'session' && (changes.folder || changes.note))
      input.checked = changes.folder?.newValue !== false && changes.note?.newValue !== false;
    else if (changes[input.id]) input.checked = changes[input.id].newValue !== false;
});
storage.get(null).then(data=>{
  render(data);
  statusLine.textContent = 'Settings save automatically on this device.';
}).catch(fail);
$('form').onchange = async ({target})=>{
  try {
    await storage.set(target.id === 'session'
      ? {folder:target.checked,note:target.checked}
      : {[target.id]:target.checked});
    statusLine.textContent = target.id==='cursor'
      ? 'Saved. Reload Notes to update WebGL. If Notes was closed, refresh after opening.'
      : 'Saved. Reopen Notes to test restoration.';
  } catch { target.checked = !target.checked; fail(); }
};
const dialog = $('dialog');
$('#clear').onclick = ()=>{ dialog.returnValue=''; dialog.showModal(); };
dialog.onclose = async ()=>{
  if (dialog.returnValue!=='yes') return;
  try {
    await storage.set({reset:crypto.randomUUID()});
    statusLine.textContent='Reset requested. Open Notes, then reload to resume saving.';
  } catch { fail(); }
};
