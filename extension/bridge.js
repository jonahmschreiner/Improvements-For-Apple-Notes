(() => {
  if (globalThis.notesBridge) return;
  globalThis.notesBridge = true;
  const folderKey = 'appleNotesLastOpenedFolderId', noteKey = 'appleNotesLastOpenedNote';
  const notesByFolderKey = 'appleNotesLastOpenedNoteByFolder';
  const get = key => { try { return localStorage.getItem(key); } catch { return null; } };
  function save(key, value) {
    try { if (value && get(key) !== value) localStorage.setItem(key, value); } catch {}
  }

  const folderRow = '.folder-list-item-container';
  const noteRow = '.list-item.on-screen';
  const rows = selector => [...document.querySelectorAll(selector)];
  function unique(selector, attribute, value) {
    const found = rows(selector).filter(el => el.getAttribute(attribute) === value);
    return found.length === 1 ? found[0] : null;
  }
  let savedFolder, savedNote, observedFolder, observedNote;
  let notesByFolder = {};
  try {
    const parsed = JSON.parse(get(notesByFolderKey) || '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed))
      notesByFolder = Object.fromEntries(Object.entries(parsed).filter(([id,title]) => typeof id === 'string' && typeof title === 'string' && id && title));
  } catch {}
  let flags, folder, note, manual = false, paused = false, timer, unresolved, generation;
  let deadline, next = 0, attempts = 0, previousRows;
  function advance() {
    deadline = Date.now() + 10000;
    next = attempts = 0;
  }
  function cancel() {
    folder = note = previousRows = null;
    folderNotePending = false;
    advance();
  }
  function selectedTitle() {
    const selected = rows('.list-item.is-selected.on-screen');
    return selected.length === 1 ? selected[0].getAttribute('title') : null;
  }
  function saveFolderNote(id, title) {
    if (!id || !title || notesByFolder[id] === title) return;
    notesByFolder[id] = title;
    try { localStorage.setItem(notesByFolderKey, JSON.stringify(notesByFolder)); } catch {}
  }
  function choose(event) {
    if (!event.isTrusted || event.button > 0) return;
    if (event.type === 'keydown' && !['Enter',' ','ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
    const folderButton = event.target.closest?.('.folder-title-select-button');
    const clickedNote = event.target.closest?.('.list-item[title]');
    if (!folderButton && !clickedNote) return;
    if (reset) return;
    if (folderButton) {
      if (flags?.folderNotes) saveFolderNote(observedFolder, observedNote);
      const oldRows = new Map(rows(noteRow).map(el => [el, el.title]));
      cancel();
      previousRows = oldRows;
      next = Date.now() + 150;
      manual = true;
      savedFolder = savedNote = null;
      unresolved = null;
      paused = false;
      return;
    }
    manual = true;
    savedFolder = savedNote = null;
    unresolved = null;
    paused = false;
    cancel();
    next = Date.now() + 150;
  }
  for (const type of ['pointerdown','click','keydown']) document.addEventListener(type, choose, true);

  function tick() {
    if (paused || !flags || Date.now() < next) return;
    const current = document.querySelector(folderRow + '[aria-selected="true"]')?.getAttribute('data-id');
    const selected = rows('.list-item.is-selected.on-screen');
    const title = selected.length === 1 && selected[0].getAttribute('title');
    if (observedFolder && current && observedFolder !== current) {
      if (flags.folderNotes) saveFolderNote(observedFolder, observedNote);
      observedFolder = current;
      observedNote = null;
      savedNote = null;
      if (flags.folderNotes) {
        note = notesByFolder[current] || null;
        folderNotePending = !!note;
        attempts = 0;
        retryAt = 0;
        advance();
      }
      if (!previousRows) previousRows = new Map(rows(noteRow).map(el => [el, el.title]));
    }
    if (unresolved) {
      if (current === unresolved.current && (!title || title === unresolved.title)) return;
      unresolved = null;
    }
    if ((folder || note || previousRows) && Date.now() >= deadline) {
      cancel();
      unresolved = {current,title};
      return;
    }
    if (folder) {
      if (current !== folder) {
        const button = unique(folderRow+'[data-id]', 'data-id', folder)?.querySelector('.folder-title-select-button');
        if (button && attempts < 3 && Date.now() >= retryAt) {
          if (flags.note) previousRows = new Map(rows(noteRow).map(el => [el, el.title]));
          attempts++;
          retryAt = Date.now() + 500;
          button.click();
        }
        return;
      }
      folder = null;
      advance();
      retryAt = 0;
    }
    // Avoid competing writes from unchanged selections in other windows.
    if (flags.folder && current && current !== savedFolder) {
      save(folderKey, current);
      savedFolder = current;
    }
    if (!flags.note && !flags.folderNotes) return;
    if (previousRows) {
      // Don't click a matching title left over from the previous folder.
      if (rows(noteRow).some(el => previousRows.get(el) === el.title)) return;
      previousRows = null;
    }
    if (!title) return;
    if (note) {
      const target = unique(noteRow+'[title]', 'title', note);
      if (!target) return;
      if (title !== note) {
        if (attempts < 3 && Date.now() >= retryAt && target.getClientRects().length) {
          attempts++;
          retryAt = Date.now() + 1000;
          target.click();
        }
        return;
      }
      note = null;
      folderNotePending = false;
    }
    if (title !== savedNote && unique(noteRow+'[title]', 'title', title)) {
      if (flags.note) save(noteKey, title);
      if (flags.folderNotes) saveFolderNote(current, title);
      savedNote = title;
      observedNote = flags.folderNotes ? title : null;
    }
    if (current && !observedFolder) observedFolder = current;
  }

  let retryAt = 0, folderNotePending = false;
  function publish() {
    if (!flags) return;
    for (const key of ['cursor','scroll'])
      document.dispatchEvent(new CustomEvent('ifan-'+key, {detail: flags[key] && !(key === 'scroll' && reset)}));
  }
  let reset = false, revision = 0;
  async function refresh() {
    const version = ++revision;
    const data = await chrome.storage.local.get(null);
    if (version !== revision) return;
    const first = !flags;
    flags = Object.fromEntries(['folder','note','folderNotes','scroll','cursor'].map(k => [k, data[k] !== false]));
    save('ifanCursor', String(flags.cursor));
    const changed = !first && generation !== data.reset;
    generation = data.reset;
    if (generation && (changed || get('ifanReset') !== generation)) {
      reset = paused = true;
      cancel();
      publish();
      try {
        for (const key of [folderKey,noteKey,notesByFolderKey,'appleNotesScrollPositions']) localStorage.removeItem(key);
        notesByFolder = {};
        save('ifanReset', data.reset);
      } catch {}
    }
    if (first && !manual && !reset) {
      advance();
      folder = flags.folder && get(folderKey);
      const savedFolderId = get(folderKey);
      const legacyNote = get(noteKey);
      note = flags.note && ((flags.folderNotes && savedFolderId && notesByFolder[savedFolderId]) || legacyNote);
      if (flags.folderNotes && savedFolderId && legacyNote && !notesByFolder[savedFolderId]) saveFolderNote(savedFolderId, legacyNote);
      observedFolder = document.querySelector(folderRow+'[aria-selected="true"]')?.getAttribute('data-id') || null;
    }
    if (!flags.folder) savedFolder = null;
    if (!flags.note) savedNote = null;
    if (!flags.folder && folder) cancel();
    if ((!flags.note && !folderNotePending) || (!flags.folderNotes && folderNotePending)) {
      note = previousRows = null;
      folderNotePending = false;
    }
    publish();
    clearInterval(timer);
    if (!reset && (flags.folder || flags.note || flags.folderNotes)) timer = setInterval(tick, 200);
  }
  document.addEventListener('ifan-ready', publish);
  chrome.storage.onChanged.addListener((_, area) => { if (area === 'local') refresh(); });
  refresh();
})();
