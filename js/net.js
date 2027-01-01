// חשבונות, שמירה בענן ושחקנים בזמן אמת. המשחק מכיר רק את Net, ולא את Firebase
(function () {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname), cfg = window.FIREBASE_CONFIG;
  const err = code => Object.assign(new Error(code), { code });
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(err('network')) }; document.head.append(s) });
  const late = (p, ms = 15000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(err('network')), ms))]);

  function firebaseBackend() {
    let auth, db, room = null, mine = null, started;
    // ההתחברות של Firebase דורשת מייל. בונים כתובת פנימית מהשם, כך שלא מבקשים מייל מילדים
    const mail = n => 'u' + [...new TextEncoder().encode(n.toLowerCase())].map(b => b.toString(16).padStart(2, '0')).join('') + '@players.ariel-city.invalid';
    const map = e => { throw e.code === 'auth/email-already-in-use' ? err('taken') : /wrong-password|user-not-found|invalid-credential|invalid-login/.test(e.code || '') ? err('wrong') : /too-many/.test(e.code || '') ? err('wait') : /weak-password/.test(e.code || '') ? err('weak') : /network/.test(e.code || '') ? err('network') : (console.error(e), err('other')) };
    const start = () => started || (started = (async () => {
      await load(SDK + 'app-compat.js'); await Promise.all([load(SDK + 'auth-compat.js'), load(SDK + 'database-compat.js')]);
      firebase.initializeApp(cfg); auth = firebase.auth(); db = firebase.database();
      db.ref('.info/connected').on('value', s => { if (s.val()) announce() });
      await new Promise(r => { const off = auth.onAuthStateChanged(() => { off(); r() }) });
    })().catch(e => { started = null; throw e }));
    // נקרא גם אחרי ניתוק רשת, כדי שהשחקן יופיע שוב
    const announce = () => { if (room && mine) { room.child(api.user.uid).onDisconnect().remove(); room.child(api.user.uid).set(mine).catch(console.warn) } };
    async function profile(name) {
      const uid = auth.currentUser.uid, ref = db.ref('users/' + uid + '/name'); let n = (await late(ref.get())).val();
      if (!n) { if (!name) throw err('wrong'); const k = db.ref('names/' + name.toLowerCase()); await late(k.set(uid)).catch(() => { }); await late(ref.set(name)); n = name }
      return api.user = { uid, name: n };
    }
    const api = {
      user: null,
      async ready() { await late(start()); if (auth.currentUser) await profile().catch(e => { if (e.code === 'network') throw e; return auth.signOut() }); return api.user },
      async signUp(n, p) { await late(start()); await late(auth.createUserWithEmailAndPassword(mail(n), p)).catch(map); return profile(n) },
      async signIn(n, p) { await late(start()); await late(auth.signInWithEmailAndPassword(mail(n), p)).catch(map); return profile(n) },
      async signOut() { api.leave(); await auth.signOut(); api.user = null },
      async loadSave() { const v = (await late(db.ref('users/' + api.user.uid + '/save').get())).val(); return v ? JSON.parse(v) : null },
      putSave(text) { return db.ref('users/' + api.user.uid + '/save').set(text) },
      enter(name, me, on, gone) {
        api.leave(); room = db.ref('presence/' + name); mine = me; announce();
        const q = room.limitToLast(40), put = s => { if (s.key !== api.user.uid) on(s.key, s.val()) };
        q.on('child_added', put); q.on('child_changed', put); q.on('child_removed', s => gone(s.key)); room.q = q;
      },
      move(p) { if (room) { mine.p = p; room.child(api.user.uid + '/p').set(p).catch(() => { }) } },
      leave() { if (!room) return; room.q.off(); const r = room.child(api.user.uid); r.onDisconnect().cancel(); r.remove().catch(() => { }); room = mine = null }
    };
    return api;
  }

  // מצב בדיקה ב־localhost בלבד: חשבונות בדפדפן הזה, ושחקנים בין לשוניות
  function testBackend() {
    const read = () => JSON.parse(localStorage.getItem('ac-test-users') || '{}'), write = u => localStorage.setItem('ac-test-users', JSON.stringify(u));
    const hash = async p => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ariel' + p)))].map(b => b.toString(16)).join('');
    const ch = new BroadcastChannel('ac-test'); let room = null, mine = null, cb = null;
    const say = (t, x) => ch.postMessage({ t, room, uid: api.user && api.user.uid, ...x });
    ch.onmessage = ({ data: m }) => { if (!room || m.room !== room || m.uid === api.user.uid) return; if (m.t === 'hi') say('set', { d: mine }); if (m.t === 'set' || m.t === 'hi') cb.on(m.uid, m.d); if (m.t === 'bye') cb.gone(m.uid) };
    addEventListener('pagehide', () => api.leave());
    const use = u => { sessionStorage.setItem('ac-test-me', u.uid); return api.user = { uid: u.uid, name: u.name } };
    const api = {
      user: null,
      async ready() { const u = Object.values(read()).find(x => x.uid === sessionStorage.getItem('ac-test-me')); return u ? use(u) : null },
      async signUp(n, p) { const all = read(), k = n.toLowerCase(); if (all[k]) throw err('taken'); all[k] = { uid: 't' + Date.now(), name: n, pass: await hash(p) }; write(all); return use(all[k]) },
      async signIn(n, p) { const u = read()[n.toLowerCase()]; if (!u || u.pass !== await hash(p)) throw err('wrong'); return use(u) },
      async signOut() { api.leave(); sessionStorage.removeItem('ac-test-me'); api.user = null },
      async loadSave() { const u = read()[api.user.name.toLowerCase()]; return u && u.save ? JSON.parse(u.save) : null },
      async putSave(text) { const all = read(); all[api.user.name.toLowerCase()].save = text; write(all) },
      enter(name, me, on, gone) { api.leave(); room = name; mine = me; cb = { on, gone }; say('hi', { d: mine }) },
      move(p) { if (room) { mine.p = p; say('set', { d: mine }) } },
      leave() { if (room) { say('bye'); room = mine = cb = null } }
    };
    return api;
  }
  window.Net = cfg ? firebaseBackend() : local ? testBackend() : null;
})();
