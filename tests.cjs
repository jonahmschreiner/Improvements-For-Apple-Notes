const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const dir = require('node:path').resolve('extension');
const id = require('node:crypto').createHash('sha256').update(dir,process.platform==='win32'?'utf16le':'utf8')
  .digest('hex').slice(0,32).replace(/./g,c=>String.fromCharCode(97+parseInt(c,16)));
const url='https://www.icloud.com/notes/';
const base='https://www.icloud.com/applications/notes3/';
const fixture = `<!doctype html><body>
<div id="folders"></div><div id="list"></div><input type=search>
<div class=editor-container><canvas width=400 height=230></canvas><textarea>test</textarea></div>
<script>
const F='appleNotesLastOpenedFolderId',N='appleNotesLastOpenedNote',S='appleNotesScrollPositions';
const clicks=[], canvas=document.querySelector('canvas'), gl=canvas.getContext('webgl');
const e={scrollY:31,scrollMinY:0,scrollMaxY:200,height:100,doScrollBy(x,y){this.scrollY+=y}};
canvas.parentNode.view={editor:e};
function show(names) {
 list.replaceChildren();
 for (const title of names) {
  const row=document.createElement('button');
  row.className='list-item on-screen'+(list.children.length?'':' is-selected');
  row.title=row.textContent=title;
  row.onclick=()=>{clicks.push(title);for(const item of list.children)item.classList.toggle('is-selected',item===row);e.scrollY=31};
  list.append(row);
 }
}
function folder(name) {
 const box=document.createElement('div');
 box.className='folder-list-item-container';
 box.dataset.id=name;
 box.setAttribute('aria-selected',name==='all');
 const b=document.createElement('button');
 b.className='folder-title-select-button';
 b.textContent=name;
 b.onclick=()=>{clicks.push(name);for(const item of folders.children)item.setAttribute('aria-selected',item===box);
 setTimeout(()=>show(['A','B']),350)};
 box.append(b);folders.append(box);
}
folder('all');show(['A','B']);setTimeout(()=>folder('work'),400);
let focused=true, dark=true, blink=false;
document.hasFocus=()=>focused;
function focusState(value){focused=value;window.dispatchEvent(new Event(value?'focus':'blur'))}
function draw(){
 const bg=dark?0:1;
 gl.disable(gl.SCISSOR_TEST);gl.clearColor(bg,bg,bg,1);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.enable(gl.SCISSOR_TEST);gl.scissor(10,10,50,10);gl.clearColor(1-bg,1-bg,1-bg,1);gl.clear(gl.COLOR_BUFFER_BIT);
 blink=!blink;gl.scissor(80,10,1,24);gl.clearColor(blink?1-bg:0.5,blink?1-bg:0.5,blink?1-bg:0.5,1);gl.clear(gl.COLOR_BUFFER_BIT);
}
draw();const blinking=setInterval(draw,160);
</script>`;
(async()=>{
 const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,
 args:['--disable-extensions-except='+dir,'--load-extension='+dir,'--enable-unsafe-swiftshader']});
 try {
 ctx.setDefaultTimeout(4500);
 const errors=[];
 ctx.on('page',p=>p.on('pageerror',err=>errors.push(err.message)));
 await ctx.route('**/*',route=>{
   const u=route.request().url();
   if(u===url||u===base)return route.fulfill({contentType:'text/html',body:u===base?fixture:'<iframe width=900 height=620 src="'+base+'"></iframe>'});
   if(u.startsWith('chrome-extension:'))return route.continue();
   errors.push(u);return route.abort();
 });
 const settings=async()=>{
   const p=await ctx.newPage();
   await p.goto('chrome-extension://'+id+'/settings.html');
   await p.waitForSelector('input:enabled');
   return p;
 };
 assert(fs.readFileSync('README.md','utf8').includes('https://buy.stripe.com/7sY00j7s7741aqPcGO33W00?client_reference_id=apple_notes_github)'));
 const ui=await settings(), other=await settings();
 await ui.setViewportSize({width:350,height:600});
 fs.mkdirSync('output/playwright',{recursive:true});
 await ui.screenshot({path:'output/playwright/settings.png'});
 assert.equal(await ui.locator(':checked').count(),4);
 assert.equal(await ui.locator('a').getAttribute('href'),'https://buy.stripe.com/7sY00j7s7741aqPcGO33W00?client_reference_id=improvements_for_apple_notes_settings');
 let page,f;
 async function open(){
   await page?.close();
   page=await ctx.newPage();await page.goto(url);
   f=page.frame({url:base});
   await f.waitForFunction(()=>localStorage.ifanCursor);
 }
 const wait=ms=>page.waitForTimeout(ms);
 const check=async(expr,expected)=>assert.deepEqual(await f.evaluate(expr),expected,expr);
 await open();
 await f.waitForFunction(()=>localStorage[N]==='A');
 await check('gl.getContextAttributes().preserveDrawingBuffer',true);
 await page.evaluate(()=>{localStorage.appleNotesLastOpenedFolderId='work';localStorage.appleNotesLastOpenedNote='B';localStorage.appleNotesScrollPositions='[["B",405],["A",202]]'});
 for(let i=0;i<2;i++){
  await open();await f.waitForFunction(()=>clicks.includes('B'));
  await check('clicks',['work','B']);
  await wait(120);await check('e.scrollY',31);
  await f.evaluate('e.scrollMaxY=1200');await f.waitForFunction(()=>e.scrollY===405);
 }
 console.log('PASS fresh, upgrade, late folder, stale list, two reopens, delayed editor');
 await f.locator('.folder-list-item-container[data-id="all"] .folder-title-select-button').click();
 await wait(450);
 await f.waitForFunction(()=>document.querySelector('.folder-list-item-container[data-id="all"][aria-selected="true"]')&&
   localStorage.getItem('appleNotesLastOpenedNoteByFolder')?.includes('"all":"A"'));
 await f.locator('.folder-list-item-container[data-id="work"] .folder-title-select-button').click();
 await wait(450);
 await f.waitForFunction(()=>document.querySelector('.list-item.is-selected')?.title==='B');
 await f.locator('.folder-list-item-container[data-id="all"] .folder-title-select-button').click();
 await wait(450);
 await f.waitForFunction(()=>document.querySelector('.list-item.is-selected')?.title==='A');
 await check("JSON.parse(localStorage.appleNotesLastOpenedNoteByFolder)", {work:'B',all:'A'});
 await ui.click('#folderNotes');
 await other.waitForFunction(()=>!document.querySelector('#folderNotes').checked);
 await f.locator('.folder-list-item-container[data-id="work"] .folder-title-select-button').click();
 await wait(450);
 await f.waitForFunction(()=>document.querySelector('.list-item.is-selected')?.title==='A');
 await ui.click('#folderNotes');
 await other.waitForFunction(()=>document.querySelector('#folderNotes').checked);
 await f.locator('.folder-list-item-container[data-id="all"] .folder-title-select-button').click();
 await wait(450);
 await f.locator('.folder-list-item-container[data-id="work"] .folder-title-select-button').click();
 await wait(450);
 await f.waitForFunction(()=>document.querySelector('.list-item.is-selected')?.title==='B');
 console.log('PASS independent per-folder note setting');
 await ui.click('#session');
 await ui.click('#scroll');
 await other.waitForFunction(()=>!document.querySelector('#session').checked && !document.querySelector('#scroll').checked);
 await f.locator('.folder-list-item-container[data-id="all"] .folder-title-select-button').click();
 await wait(450);
 await f.waitForFunction(()=>document.querySelector('.list-item.is-selected')?.title==='A');
 await f.locator('.folder-list-item-container[data-id="work"] .folder-title-select-button').click();
 await wait(450);
 await f.waitForFunction(()=>document.querySelector('.list-item.is-selected')?.title==='B');
 await ui.click('#scroll');
 await ui.click('#session');
 await other.waitForFunction(()=>document.querySelector('#session').checked && document.querySelector('#scroll').checked);
 for(const title of ['A','B','A','B']){
   await f.click('[title='+title+']');
   await f.waitForFunction(y=>e.scrollY===y,title==='A'?202:405);
 }
 await f.evaluate('e.scrollY=31');await wait(1100);await check('new Map(JSON.parse(localStorage[S])).get("B")',405);
 await f.focus('textarea');
 await page.keyboard.press('Control+Home');await check('new Map(JSON.parse(localStorage[S])).get("B")',0);
 await page.keyboard.press('Control+Shift+End');await check('e.scrollY',0);
 await f.focus('input');await page.keyboard.press('Control+End');await check('e.scrollY',0);
 await f.focus('textarea');await page.keyboard.press('Control+End');
 await open();await check('new Map(JSON.parse(localStorage[S])).get("B")',1100);
 await f.waitForFunction(()=>clicks.includes('B'));
 await f.waitForFunction(()=>e.scrollY===100,null,{timeout:6500});
 console.log('PASS switches, 31, shortcuts, immediate close, shortened note');
 await f.focus('textarea');
 await f.evaluate("document.querySelector('textarea').setSelectionRange(2,2)");
 for(const theme of [true,false]){
  await f.evaluate('window.beforeBlink=blink');
  await f.waitForFunction(()=>blink!==window.beforeBlink);
  await f.evaluate(v=>{dark=v;canvas.style.width=v?'400px':'500px';focusState(false)},theme);
  await f.waitForSelector('canvas[aria-hidden]');
  await check("document.querySelector('canvas[aria-hidden]').getContext('2d').getImageData(0,0,1,1).data[0]",theme?0:255);
  await check("document.querySelector('canvas[aria-hidden]').width",1);
  await check("(()=>{const px=new Uint8Array(4);gl.readPixels(20,15,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return px[0]})()",theme?255:0);
  await check("document.querySelector('textarea').selectionStart",2);
  await f.evaluate("document.dispatchEvent(new Event('scroll'));focusState(true);focusState(false);focusState(true)");
  await wait(300);await check("document.querySelectorAll('canvas').length",1);
 }
 await page.keyboard.type('!');
 await check("document.querySelector('textarea').value",'te!st');
 await f.evaluate('clearInterval(blinking)');
 const session=await ctx.newCDPSession(page);
 await session.send('Performance.enable');
 const duration=async()=> (await session.send('Performance.getMetrics')).metrics.find(m=>m.name==='ScriptDuration').value;
 const initial=await duration();
 await wait(2000);
 console.log('Idle page script time over 2s (ms)',Math.round(1000*((await duration())-initial)));
 console.log('PASS WebGL, two themes/scales, simulated blur, cleanup');
 for(const key of ['session','folderNotes','scroll','cursor']){
   await ui.click('#'+key);
   await other.waitForFunction(k=>document.querySelector('#'+k).checked===false,key);
   await other.reload();await other.waitForFunction(k=>!document.querySelector('#'+k).checked,key);
 }
 await f.waitForFunction(()=>localStorage.ifanCursor==='false');
 await f.focus('textarea');await page.keyboard.press('Control+Home');await check('e.scrollY',100);
 await open();await wait(1100);await check('clicks',[]);await check('gl.getContextAttributes().preserveDrawingBuffer',false);
 for(const key of ['cursor','scroll','folderNotes','session'])await other.click('#'+key);
 await ui.waitForFunction(()=>document.querySelectorAll(':checked').length===4);
 const second=await ctx.newPage();
 await second.goto(url);
 const sibling=second.frame({url:base});
 await sibling.waitForFunction(()=>clicks.includes('B'));
 await sibling.focus('textarea');
 await second.keyboard.press('Control+End');
 await ui.click('#clear');await ui.click('[value=yes]');
 await f.waitForFunction(()=>!localStorage[S]&&!localStorage[N]&&!localStorage[F]&&!localStorage.appleNotesLastOpenedNoteByFolder);
 console.log('PASS toggles, sync, reload, reset');
 await sibling.evaluate('e.scrollY=70');
 await wait(1200);
 await check('[localStorage.getItem(S),localStorage.getItem(F),localStorage.getItem(N)]',[null,null,null]);
 await second.close();
 await page.evaluate(()=>{localStorage.appleNotesLastOpenedFolderId='gone';localStorage.appleNotesLastOpenedNote='B';localStorage.appleNotesScrollPositions='{bad'});
 await open();await wait(700);await check('clicks',[]);
 await f.click('[title=A]');await wait(400);await check('localStorage[N]','A');
 await check('localStorage[F]','all');
 await f.evaluate("localStorage[N]='B';localStorage.removeItem('appleNotesLastOpenedNoteByFolder')");
 await open();await f.evaluate("show(['A','B','B'])");await wait(600);await check('clicks',[]);
 await f.evaluate("show(['A','B']);list.lastChild.classList.add('is-selected')");
 await wait(450);await check('clicks',[]);
 await f.evaluate("show(['A','B'])");await f.waitForFunction(()=>clicks.includes('B'));
 await f.evaluate("localStorage[S]='[[\"B\",800]]'");
 await open();await f.waitForFunction(()=>clicks.includes('B'));
 await f.evaluate("canvas.dispatchEvent(new WheelEvent('wheel',{bubbles:true}));e.scrollY=70;e.scrollMaxY=1200");
 await wait(1150);await check("new Map(JSON.parse(localStorage[S])).get('B')",70);
 await f.evaluate("localStorage[N]='missing'");
 await open();
 await f.click('[title=B]');
 await wait(800);await check('clicks',['B']);
 await check('localStorage[N]','B');
 await page.evaluate(()=>{localStorage.appleNotesLastOpenedFolderId='work'});
 await open();await f.waitForFunction(()=>clicks.includes('B'));await wait(600);
 await check('clicks',['work','B']);await check('localStorage[F]','work');
 await f.evaluate("localStorage[F]='all';localStorage[N]='missing';localStorage.removeItem('appleNotesLastOpenedNoteByFolder')");
 await open();await wait(10400);await check('clicks',[]);await check('localStorage[N]','missing');
 await f.click('[title=B]');await f.waitForFunction(()=>localStorage[N]==='B');
 await f.evaluate('focusState(false)');await f.waitForSelector('canvas[aria-hidden]');
 await ui.click('#cursor');await f.waitForSelector('canvas[aria-hidden]',{state:'detached'});
 console.log('PASS concurrent reset, manual overrides, corrupt state, duplicates, multi-select, missing target timeout, live disable');
 assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

