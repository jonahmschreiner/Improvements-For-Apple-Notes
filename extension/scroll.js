(() => {
  'use strict';
  const once = Symbol.for('ifan.scroll');
  if (window[once]) return;
  window[once] = true;
  const key = 'appleNotesScrollPositions';
  let active, last, start, pending, polling, writing, positions, dirty, generation;
  function read() {
    try {
      const entries = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(entries)) return new Map(entries.filter(pair =>
        Array.isArray(pair) && typeof pair[0] === 'string' && Number.isFinite(pair[1]) && pair[1] !== 31));
    } catch {}
    return new Map();
  }
  function persist() {
    if (!dirty?.size) return;
    try {
      if (generation !== localStorage.getItem('ifanReset')) return;
      const merged = read();
      for (const [title,y] of dirty) merged.set(title,y);
      localStorage.setItem(key,JSON.stringify([...merged]));
      dirty.clear();
    } catch {}
  }
  function save(y) {
    if (!active || !Number.isFinite(y) || y === 31) return;
    last = y;
    if (positions.get(active) === last) return;
    positions.set(active,last);
    dirty.set(active,last);
  }
  function selection() {
    const rows = document.querySelectorAll('.list-item.is-selected.on-screen');
    if (rows.length !== 1 || !rows[0].title) return;
    const title = rows[0].title;
    if (document.querySelectorAll('.list-item.on-screen[title="'+CSS.escape(title)+'"]').length===1)
      return title;
  }
  function select(title) {
    if (active === title) return;
    save(last);
    persist();
    active = title;
    last = null;
    start = Date.now();
    pending = true;
  }
  const editor = () => document.querySelector('.editor-container')?.view?.editor;
  const max = e => Math.max(e.scrollMinY,e.scrollMaxY-e.height);
  function valid(e) {
    return e && typeof e.doScrollBy === 'function' && Number.isFinite(e.scrollY) &&
      Number.isFinite(e.scrollMinY) && Number.isFinite(max(e));
  }
  function move(e,y) {
    try { e.doScrollBy(0,y-e.scrollY); } catch { return false; }
    return Math.abs(e.scrollY-y)<=2;
  }
  function tick() {
    if (document.hidden) return;
    select(selection());
    const e = editor();
    if (!active || !valid(e)) return;
    if (pending) {
      const age = Date.now()-start;
      if (age<50) return;
      if (positions.has(active)) {
        const y = positions.get(active);
        if (y>max(e)+1 && age<5000) return;
        if (!move(e,Math.max(e.scrollMinY,Math.min(y,max(e))))) {
          if (age>=6000) pending=false;
          return;
        }
      }
      pending=false;
    }
    save(e.scrollY);
  }
  function manual(event) {
    if (!polling || !event.target.closest?.('.editor-container')) return;
    select(selection());
    pending=false;
  }
  for (const type of ['wheel','touchmove'])
    document.addEventListener(type,manual,{capture:true,passive:true});
  document.addEventListener('pointermove',event=>{ if(event.buttons===1) manual(event); },true);
  window.addEventListener('keydown',event=>{
    if (!polling || event.shiftKey || event.altKey || event.metaKey || event.isComposing ||
        event.target.closest?.('input[type=search],[role=search],[role=searchbox]')) return;
    const inside = event.target.closest?.('.editor-container');
    if (!inside && event.target!==document.body && event.target!==document.documentElement) return;
    if (!event.ctrlKey) {
      if (['PageUp','PageDown','Home','End','ArrowUp','ArrowDown'].includes(event.key)) manual(event);
      return;
    }
    if (!['Home','End'].includes(event.key)) return;
    const e = editor(), title = selection();
    if (!valid(e) || !title) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    select(title);
    pending=false;
    move(e,event.key==='Home'?e.scrollMinY:max(e));
    save(e.scrollY);
    persist();
  },true);
  window.addEventListener('pagehide',persist);
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) persist(); });
  document.addEventListener('ifan-scroll',event=>{
    if (typeof event.detail!=='boolean' || !!polling===event.detail) return;
    if (event.detail) {
      try { generation=localStorage.getItem('ifanReset'); } catch {}
      positions=read();
      dirty=new Map();
      polling=setInterval(tick,25);
      writing=setInterval(persist,1000);
    } else {
      persist();
      clearInterval(polling);
      clearInterval(writing);
      polling=active=last=null;
    }
  });
  document.dispatchEvent(new Event('ifan-ready'));
})();
