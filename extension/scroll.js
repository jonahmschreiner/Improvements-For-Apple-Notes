(() => {
  'use strict';
  const once = Symbol.for('ifan.scroll');
  if (window[once]) return;
  window[once] = true;
  const key = 'ifanScrollById';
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

 function record(row) {
    try {
        const model = row?.view?.model;

        if (!model) return null;

        for (const value of [model.recordID, model.id]) {
            if (value == null) continue;

            const id = JSON.parse(JSON.stringify(value));

            if (typeof id === 'string' && id.includes('::')) {
                return id;
            }
        }

        return null;
    } catch {
        return null;
    }
}
  document.addEventListener('ifan-identify', () => {
    for (const row of document.querySelectorAll('.list-item.on-screen')) {
      const id = record(row);
      if (!id) row.removeAttribute('data-ifan-id');
      else if (row.getAttribute('data-ifan-id') !== id)
        row.setAttribute('data-ifan-id',id);
    }
  });
  function selection() {
    const list = document.querySelectorAll('.list-item.is-selected.on-screen');
    if (list.length === 1) return record(list[0]);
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


  // Native Apple Notes text selection restoration.
  const marks = new Map();
const markKey = 'ifanSelectionsV1';

function readMarks() {
    try {
        const data = JSON.parse(
            localStorage.getItem(markKey) || '[]'
        );

        return new Map(data.slice(-100).filter(([k, m]) =>
            typeof k === 'string' &&
            Number.isSafeInteger(m?.length) &&
            Number.isSafeInteger(m.a?.pos) &&
            Number.isSafeInteger(m.b?.pos) &&
            m.a.pos >= 0 &&
            m.a.pos < m.b.pos &&
            m.b.pos <= m.length
        ));
    } catch {
        return new Map();
    }
}

function persistMark(key) {
    try {
        const saved = readMarks();
        const mark = marks.get(key);

        if (!saved.delete(key) && !mark) return;

        if (mark) saved.set(key, mark);

        if (saved.size) {
            localStorage.setItem(
                markKey,
                JSON.stringify([...saved].slice(-100))
            );
        } else {
            localStorage.removeItem(markKey);
        }
    } catch (err) {
        console.warn('[IFAN storage]', err.name);
    }
}

  let timer;
  let id;
  let pendingMark;
  let lastText;
  let revision = 0;

  function nativeSelection() {
    const plugins =
      editor()?.frameRenderManager?.pluginManager?.plugins;

    const manager = plugins?.find(
      p => p?.selectionManager?.setSelection
    )?.selectionManager;

    const s = manager?.selection;
    const r = s?.selectedRanges?.[0];
    const text = r?.start?.iterator?.string;

    if (text?.iteratorAt && r.end.iterator.string === text) {
      return { manager, s, r, text };
    }
  }

  function saveMark(key) {
    if (!key || key !== selection()) return;

    const n = nativeSelection();
    if (!n) return;

    const { s, r, text } = n;

    marks.delete(key);

    if (s.selectedRanges.length !== 1) return;

    const point = p => ({
      pos: p.iterator.distanceFromStart(),
      affinity: p.iterator.affinity,
      stick: p.stickToPrevious
    });

    const a = point(r.start);
    const b = point(r.end);

    // A collapsed selection means the user deselected.
    if (a.pos >= b.pos) return;

    marks.set(key, {
      a,
      b,
      state: s.selectionState,
      length: text.atEnd().distanceFromStart()
    });

    if (marks.size > 100) {
      marks.delete(marks.keys().next().value);
    }
  }

  function onEdit(ev) {
    if (!timer || !ev.isTrusted) return;

    const inside = ev.target.closest?.('.editor-container');

    if (!inside) return;

    const key = selection();
    const token = ++revision;

    // Give deliberate user interactions priority.
    pendingMark = null;
    id = key;

    if (ev.type === 'pointerdown' ||
        ev.type === 'keydown') return;

    setTimeout(() => {
      if (token === revision && timer) {
        try {
          saveMark(key);
	  persistMark(key);
        } catch (err) {
          console.warn('[IFAN save]', err.name);
        }
      }
    });
  }

  for (const type of [
    'pointerdown',
    'pointerup',
    'keydown',
    'keyup',
    'input'
  ]) {
    document.addEventListener(type, onEdit, true);
  }

  function trackMark() {
    const key = selection();
    const now = Date.now();

    if (key !== id) {
      id = key;
      ++revision;

      pendingMark = marks.has(key)
        ? { at: now, old: lastText }
        : null;
    }

    if (!key || document.hidden) return;

    const n = nativeSelection();
    if (!n) return;

    const { manager, s, r, text } = n;

    lastText = new WeakRef(text);

    if (!pendingMark) return;

    const age = now - pendingMark.at;

    if (age > 3000) {
      pendingMark = null;
      return;
    }

    // Wait for the new document to load.
    if (age < 400 ||
        pendingMark.old?.deref() === text) return;

    const mark = marks.get(key);

    // Skip restoration if document length changed.
    if (!mark ||
        text.atEnd().distanceFromStart() !== mark.length) {
      return;
    }

    pendingMark = null;

    const make = p => {
      const it = text.iteratorAt(p.pos, p.affinity);

      if (it.distanceFromStart() !== p.pos) {
        throw Error('Offset mismatch');
      }

      return r.start.constructor.create(
        it,
        p.stick,
        p.affinity
      );
    };

    const range = r.constructor.create(
      make(mark.a),
      make(mark.b)
    );

    let next = s.withSelectedRanges([range]);

    if (typeof mark.state === 'string' &&
        next.selectionState !== mark.state) {
      next = next.withSelectionState(mark.state);
    }

    const e = editor();
    const y = e?.scrollY;

    manager.setSelection(next, {
      desiresInputFocus: true
    });

    // Preserve the independently restored scroll position.
    if (valid(e) && e.scrollY !== y) {
      move(e, y);
    }
  }

  document.addEventListener('ifan-selection', ev => {
    if (typeof ev.detail !== 'boolean' ||
        !!timer === ev.detail) return;

    if (ev.detail) {
        for (const [k, m] of readMarks()) {
            marks.set(k, m);
        }

    timer = setInterval(() => {
        try {
          trackMark();
        } catch (err) {
          pendingMark = null;
          console.warn('[IFAN restore]', err.name);
        }
      }, 75);
    } else {
      clearInterval(timer);
      ++revision;

      timer = id = pendingMark = lastText = null;

      marks.clear();
    }
  });

  document.dispatchEvent(new Event('ifan-ready'));
})();
  