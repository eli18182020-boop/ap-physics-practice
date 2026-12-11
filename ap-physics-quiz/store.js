/* Saved progress. Three places, best first: the artifact database (private to each signed-in person, follows them
   across devices), this browser's localStorage, or memory only.

   Rules this file keeps:
   - Nothing is written before the first read has answered, so an empty or slow read cannot overwrite real progress.
   - The database is trusted only when every read answered for certain. A timeout, an error, or "nothing found" that
     came from a cache puts this visit in local mode; what it saves locally is merged in on the next visit.
   - In database mode this browser keeps a copy of the newest value of a document (key "sync.<name>") while a write of
     it is queued, in flight, hung or failed, so closing the tab cannot lose it. The copy goes once the newest value is
     confirmed written. The copy also records which stored version it was built on (base) and the versions this
     browser sent but never heard back about (sent). On the next open, a copy whose stored version is still base or one
     of sent is newer than what is stored and wins outright; otherwise another device saved since, and the copy is
     only merged in (merge gets { stale: true }). A copy saved in local mode (key "<name>") has no such record and is
     merged with { stale: null }.
   - Copies of other documents (past attempts) that are left over are sent on, or dropped if another device changed
     the stored document since, shortly after a database open.
   - One write at a time per document; a newer value waits and replaces any older one that is still waiting.
   - Two devices open at once: before writing a document opened with open(), the stored copy is read again. If another
     device saved it since this one last read or wrote it, the two are merged (opts.merge gets { stale: true, base },
     base being the version this device last saw, for a three-way merge), the merged value is written, and onRemote
     listeners get it so the page can show it. refresh() does the same check without a write, for when the page
     comes back into view.
   - A write that has not answered after HUNG_MS is reported through error()/onChange, and the copy stays.
   - Someone who may read but not write the database (a Viewer, or anyone from outside the owner's organization,
     whatever the share menu says) saves in this browser instead: the page switches to local mode when the platform
     says they cannot write, or when a write is refused as not allowed, and remembers that for RECHECK_MS before
     trying the database again. When the platform says they can write (the owner made them a Contributor or an
     Editor), that note is dropped at once. No error is reported for this.
   - Copies belong to one person. A database-mode copy records the id it was saved under (uid), and the browser notes
     whose local-mode copies it holds (key "local-who"). Copies saved under another id are never merged into this
     person's progress, so two accounts on one browser cannot leak into each other; a local-mode visitor who finds
     another person's local copies starts fresh and replaces them. Copies saved with no id (no database at all) are
     taken as this person's. */
(function (g) {
  'use strict'
  var LS = 'ap1-final.', SYNC = 'sync.', READONLY = 'readonly', LOCALWHO = 'local-who'
  var mode = 'loading' // loading | db | local | memory
  var col = null, pending = {}, writing = {}, timers = {}, listeners = [], lastError = null, mem = {}
  var HUNG_MS = 10000, RECHECK_MS = 6 * 3600000, uidNow = null
  var known = {}, sent = {} // per document: the stored version last read or confirmed; versions sent, not yet confirmed
  var dropLocal = {} // local-mode copies merged into a database document, removed once that document is written
  var tracked = [], mergeFn = null, baseJson = {}, remotes = [] // documents checked for other devices' saves

  function lsGet(k) { try { var v = g.localStorage.getItem(LS + k); return v ? JSON.parse(v) : null } catch (e) { return null } }
  function lsSet(k, v) { try { if (v === null) g.localStorage.removeItem(LS + k); else g.localStorage.setItem(LS + k, JSON.stringify(v)); return true } catch (e) { return false } }
  function lsOk() { try { g.localStorage.setItem(LS + 'probe', '1'); g.localStorage.removeItem(LS + 'probe'); return true } catch (e) { return false } }
  function notify() { listeners.forEach(function (f) { try { f(mode, lastError) } catch (e) {} }) }
  function withTimeout(p, ms) { return new Promise(function (res, rej) { var t = setTimeout(function () { rej(new Error('timeout')) }, ms); Promise.resolve(p).then(function (v) { clearTimeout(t); res(v) }, function (e) { clearTimeout(t); rej(e) }) }) }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms) }) }
  function parse(snap) { var d = snap.data(); return d && typeof d.json === 'string' ? JSON.parse(d.json) : null }
  /** The stored version of a document: the time it was written, or 0 when it does not exist. */
  function atOf(snap) { var d = snap.exists && snap.data(); return d ? (typeof d.at === 'number' ? d.at : 1) : 0 }
  function lsKeys() { var out = []; try { for (var i = 0; i < g.localStorage.length; i++) { var k = g.localStorage.key(i); if (k && k.indexOf(LS) === 0) out.push(k.slice(LS.length)) } } catch (e) {} return out }
  /** Database mode: keeps the newest value of a document on this device until the database confirms it. */
  function keep(name, value) { var k = { v: value, base: known[name] || 0, sent: (sent[name] || []).slice(-5) }; if (uidNow) k.uid = uidNow; return lsSet(SYNC + name, k) }
  /** Whether a kept copy may be used by the person signed in now (one saved under another id may not). */
  function keptFor(k, uid) { return isKept(k) && (!k.uid || !uid || k.uid === uid) }
  /** Whether this browser's local-mode copies belong to someone else. */
  function localForeign(uid) { var w = lsGet(LOCALWHO); return !!(w && uid && w !== uid) }
  /** Whether a kept copy was built on the stored version at (or sent it), so nothing newer came from elsewhere. */
  function builtOn(k, at) { return at === (k.base || 0) || (Array.isArray(k.sent) && k.sent.indexOf(at) >= 0) }
  function isKept(k) { return !!k && typeof k === 'object' && 'v' in k }
  /** A refused write: the database rejects a write it does not allow as invalid_argument. A document over the size
      limit is rejected the same way, so a large value does not count as a refusal. */
  function refused(e, value) {
    if (!e || e.code !== 'invalid_argument') return false
    try { return JSON.stringify(value === undefined ? null : value).length < 200000 } catch (x) { return false }
  }
  /** This visitor cannot write the database: save in this browser from now on. The newest value of each document
      (its sync copy) becomes the local copy, and values waiting to be written are saved locally. */
  function goLocal() {
    if (mode !== 'db') return
    mode = 'local'
    col = null
    if (uidNow) lsSet(READONLY, { uid: uidNow, at: Date.now() })
    if (localForeign(uidNow)) tracked.forEach(function (n) { lsSet(n, null) }) // another person's local copies
    lsKeys().forEach(function (key) {
      if (key.indexOf(SYNC) !== 0) return
      var k = lsGet(key)
      if (!keptFor(k, uidNow)) return // another person's unsent copy stays for them
      lsSet(key.slice(SYNC.length), k.v)
      lsSet(key, null)
    })
    if (uidNow) lsSet(LOCALWHO, uidNow)
    Object.keys(pending).forEach(function (n) { clearTimeout(timers[n]); flush(n) })
    lastError = null
    notify()
  }
  /** A read is certain when the document was found, or when "not found" did not come from a cache. */
  function certain(snap) { return snap.exists || !(snap.metadata && snap.metadata.fromCache) }
  function getSure(ref, tries) {
    return ref.get().then(function (snap) {
      if (certain(snap)) return snap
      if (tries <= 0) throw new Error('only a cached answer')
      return wait(900).then(function () { return getSure(ref, tries - 1) })
    })
  }

  /** Reads the named documents. opts.merge(name, stored, local, info) combines a stored value with one that was never
      synced; info.stale is false when nothing was saved elsewhere since that value was made (it should win), true
      when another device saved since, and null when unknown. Resolves { docs: {name: value|null}, mode,
      merged: [names] }. Never rejects. */
  function open(names, opts) {
    opts = opts || {}
    var docs = {}, hasLs = lsOk(), local = {}, kept = {}
    names.forEach(function (n) { local[n] = hasLs ? lsGet(n) : null; kept[n] = hasLs ? lsGet(SYNC + n) : null })
    function combine(n, stored, loc, stale) {
      if (opts.merge) return opts.merge(n, stored, loc, { stale: stale })
      return stale === false ? loc : (stored === null ? loc : stored)
    }
    function useLocal() {
      mode = hasLs ? 'local' : 'memory'
      if (hasLs && uidNow) {
        if (localForeign(uidNow)) names.forEach(function (n) { local[n] = null; lsSet(n, null) }) // another person's: start fresh
        lsSet(LOCALWHO, uidNow)
      }
      names.forEach(function (n) {
        var v = local[n], k = kept[n]
        if (keptFor(k, uidNow)) { // the newest value from a database visit whose last write was never confirmed
          v = k.v === null ? null : v === null ? k.v : combine(n, v, k.v, null)
          lsSet(n, v) // it becomes this browser's copy, merged with the database on a later visit
          lsSet(SYNC + n, null)
        }
        docs[n] = v
      })
      notify()
      return { docs: docs, mode: mode, merged: [] }
    }
    if (!g.claude || typeof g.claude.use !== 'function') return Promise.resolve(useLocal())
    var attempt = Promise.all([g.claude.use('db'), g.claude.use('user')]).then(function (ns) {
      var db = ns[0], user = ns[1]
      if (!db || !user) throw new Error('no database in this view')
      var canWrite = typeof user.can === 'function' ? Promise.resolve(user.can('data.write')).catch(function () { return null }) : null
      return Promise.all([user.id(), canWrite]).then(function (u) {
        var uid = u[0]
        if (!uid) throw new Error('not signed in')
        uidNow = uid
        var ro = hasLs ? lsGet(READONLY) : null
        if (u[1] === true && ro) { lsSet(READONLY, null); ro = null } // given access since that note was made
        // with this page's rules a viewer who may not write shared documents may not write their own either
        if (u[1] === false || (ro && ro.uid === uid && Date.now() - (ro.at || 0) < RECHECK_MS)) return { readOnly: true }
        var c = db.collection('data/users/' + uid)
        return Promise.all(names.map(function (n) { return getSure(c.doc(n), 2) })).then(function (snaps) { return { c: c, snaps: snaps } })
      })
    })
    return withTimeout(attempt, 10000).then(function (r) {
      if (mode !== 'loading') return { docs: docs, mode: mode, merged: [] } // the timeout already answered
      if (r.readOnly) return useLocal()
      var merged = [], foreignLocal = hasLs && localForeign(uidNow)
      r.snaps.forEach(function (snap, i) {
        var n = names[i], v = snap.exists ? parse(snap) : null, at = atOf(snap), k = keptFor(kept[n], uidNow) ? kept[n] : null, loc = foreignLocal ? null : local[n], touched = false
        known[n] = at
        baseJson[n] = snap.exists ? JSON.stringify(v) : 'null'
        if (k) { // left over from a database visit whose last write was never confirmed
          var mine = builtOn(k, at)
          if (Array.isArray(k.sent)) sent[n] = k.sent.slice(-5)
          v = combine(n, v, k.v, !mine)
          touched = true
        }
        if (loc !== null && loc !== undefined) { v = combine(n, v, loc, null); touched = true } // from a local-mode visit
        docs[n] = v
        if (touched) merged.push(n)
      })
      col = r.c
      mode = 'db'
      tracked = names.slice()
      mergeFn = opts.merge || null
      merged.forEach(function (n) {
        if (!foreignLocal && local[n] !== null && local[n] !== undefined) dropLocal[n] = true // removed once the merged value is written
        save(n, docs[n]) // keeps a sync copy of the merged value until the database confirms it
      })
      names.forEach(function (n) { if (merged.indexOf(n) < 0 && kept[n] !== null && (!isKept(kept[n]) || keptFor(kept[n], uidNow))) lsSet(SYNC + n, null) })
      notify()
      setTimeout(function () { sweep(names) }, 1500)
      return { docs: docs, mode: mode, merged: merged }
    }).catch(function (e) { col = null; lastError = e; return mode === 'loading' ? useLocal() : { docs: docs, mode: mode, merged: [] } })
  }

  /** Past attempts left on this device by an earlier visit: sends each on, or drops it if the stored copy changed
      elsewhere since (a copy saved in local mode is sent only when nothing is stored under its name). */
  function sweep(skip) {
    if (mode !== 'db' || !col) return
    lsKeys().forEach(function (key) {
      var isSync = key.indexOf(SYNC) === 0, name = isSync ? key.slice(SYNC.length) : key
      if (name.indexOf('att-') !== 0 || skip.indexOf(name) >= 0) return
      withTimeout(getSure(col.doc(name), 1), 10000).then(function (snap) {
        if (mode !== 'db' || name in pending || writing[name] || name in mem) return // switched to local, or saved since
        var val = lsGet(key), at = atOf(snap)
        if (val === null) return
        if (isSync && isKept(val) && !keptFor(val, uidNow)) return // another person's: left for them
        if (!isSync && localForeign(uidNow)) return
        if (isSync) {
          if (!isKept(val) || !builtOn(val, at)) { lsSet(key, null); return }
          known[name] = at
          if (Array.isArray(val.sent)) sent[name] = val.sent.slice(-5)
          save(name, val.v)
        } else {
          if (!snap.exists) { known[name] = 0; save(name, val) }
          lsSet(key, null)
        }
      }).catch(function () {}) // left for a later visit
    })
  }

  /** Reads a tracked document again. Resolves the snapshot, or null when the answer is missing, late or cached. */
  function fresh(name) {
    return withTimeout(col.doc(name).get(), 8000).then(function (snap) { return snap && !(snap.metadata && snap.metadata.fromCache) ? snap : null }, function () { return null })
  }
  /** Whether a fresh snapshot shows a save from another device since this one last read or wrote the document. */
  function savedElsewhere(name, snap) {
    var at = atOf(snap)
    return at !== (known[name] || 0) && (sent[name] || []).indexOf(at) < 0
  }
  /** Merges another device's save into this device's value; the result becomes what this device builds on. */
  function mergeIn(name, snap, local) {
    var stored = snap.exists ? parse(snap) : null, base
    try { base = baseJson[name] === undefined ? undefined : JSON.parse(baseJson[name]) } catch (e) { base = undefined }
    var out = mergeFn ? mergeFn(name, stored, local, { stale: true, base: base }) : local
    known[name] = atOf(snap)
    baseJson[name] = snap.exists ? JSON.stringify(stored) : 'null'
    return { value: out, stored: stored }
  }
  function tellRemote(name, value) { remotes.forEach(function (f) { try { f(name, value) } catch (e) {} }) }
  /** Checks the tracked documents for saves from another device (for when the page comes back into view). getLocal(name)
      gives this device's current value. Merged values go to onRemote listeners, and are written when this device had
      changes the database does not have. Resolves the names that changed. */
  function refresh(getLocal) {
    if (mode !== 'db' || !col || !mergeFn) return Promise.resolve([])
    return Promise.all(tracked.map(function (name) {
      if (name in pending || writing[name]) return null // the write will check
      return fresh(name).then(function (snap) {
        if (!snap || mode !== 'db' || name in pending || writing[name] || !savedElsewhere(name, snap)) return null
        var m = mergeIn(name, snap, getLocal(name))
        tellRemote(name, m.value)
        if (JSON.stringify(m.value) !== JSON.stringify(m.stored)) save(name, m.value)
        return name
      })
    })).then(function (list) { return list.filter(Boolean) })
  }

  // Documents are stored as one JSON string so that nested answer maps and arrays round-trip exactly.
  function flush(name) {
    if (!(name in pending)) return
    var value
    if (mode === 'local') { value = pending[name]; delete pending[name]; if (!lsSet(name, value) && value !== null) { lastError = new Error('This browser could not save (storage is full or blocked).'); notify() } return }
    if (mode !== 'db' || !col) return
    if (writing[name]) { keep(name, pending[name]); return } // one write at a time; this value goes when the current one answers
    value = pending[name]
    delete pending[name]
    writing[name] = true
    var at = value === null ? 0 : Math.max(Date.now(), (known[name] || 0) + 1)
    sent[name] = (sent[name] || []).concat([at]).slice(-5)
    keep(name, value) // kept on this device, with the version being sent, until the database confirms it
    var hung = setTimeout(function () { if (mode === 'db') { lastError = new Error('Saving is taking longer than usual.'); notify() } }, HUNG_MS)
    var check = value !== null && mergeFn && tracked.indexOf(name) >= 0 ? fresh(name) : Promise.resolve(null)
    var json
    check.then(function (snap) {
      if (mode !== 'db') throw { code: 'switched' }
      if (snap && savedElsewhere(name, snap)) { // another device saved since: write the merge of both
        var before = value, m = mergeIn(name, snap, value)
        value = m.value
        if (name in pending) pending[name] = mergeFn(name, value, pending[name], { stale: true, base: before })
        keep(name, name in pending ? pending[name] : value)
        tellRemote(name, value)
      } else if (snap && atOf(snap) !== (known[name] || 0)) { // an earlier write of ours landed
        known[name] = atOf(snap)
        baseJson[name] = snap.exists ? JSON.stringify(parse(snap)) : 'null'
      }
      if (value === null && at !== 0) { at = 0; sent[name] = (sent[name] || []).concat([0]).slice(-5) } // the merge removed it
      json = value === null ? null : JSON.stringify(value)
      return value === null ? col.doc(name).delete() : col.doc(name).set({ json: json, at: at })
    }).then(function () {
      if (mode !== 'db') return
      baseJson[name] = json === null ? 'null' : json
      known[name] = at
      sent[name] = []
      if (dropLocal[name]) { lsSet(name, null); delete dropLocal[name] }
      if (name in pending) keep(name, pending[name]) // a newer value waits: its copy now builds on this version
      else lsSet(SYNC + name, null) // the newest value is in the database
      if (lastError) { lastError = null; notify() }
    }, function (e) {
      if (e && e.code === 'switched') return
      if (mode === 'db' && refused(e, value)) goLocal()
      else if (mode === 'db') { lastError = e; notify() }
    }).then(function () {
      clearTimeout(hung)
      writing[name] = false
      if (name in pending) flush(name)
    })
  }
  /** Saves a document (null deletes it). delay: milliseconds to wait for further changes first. */
  function save(name, value, delay) {
    mem[name] = value
    if (mode === 'loading' || mode === 'memory') return
    pending[name] = value
    if (mode === 'db' && writing[name]) keep(name, value) // a write is in flight: the newest value is kept here too
    clearTimeout(timers[name])
    if (delay) timers[name] = setTimeout(function () { flush(name) }, delay)
    else flush(name)
  }
  function flushAll() { Object.keys(pending).forEach(function (n) { clearTimeout(timers[n]); flush(n) }) }
  /** Reads one more document on demand (a past attempt). Resolves null when missing or unreadable. */
  function read(name) {
    if (name in mem && mem[name] !== null) return Promise.resolve(mem[name])
    if (mode === 'local') return Promise.resolve(lsGet(name))
    if (mode !== 'db' || !col) return Promise.resolve(null)
    function fallback() { var k = lsGet(SYNC + name); return keptFor(k, uidNow) ? k.v : localForeign(uidNow) ? null : lsGet(name) }
    return withTimeout(col.doc(name).get(), 10000).then(function (snap) {
      if (!snap.exists) return fallback()
      var k = lsGet(SYNC + name)
      if (keptFor(k, uidNow) && builtOn(k, atOf(snap)) && k.v !== null) return k.v // a newer value from this device is still unsent
      return parse(snap)
    }).catch(fallback)
  }

  g.Store = { open: open, save: save, read: read, flushAll: flushAll, refresh: refresh, onRemote: function (f) { remotes.push(f) }, mode: function () { return mode }, error: function () { return lastError }, onChange: function (f) { listeners.push(f) } }
})(typeof window !== 'undefined' ? window : globalThis)
