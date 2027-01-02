// חשבונות, שמירה בענן ושחקנים בזמן אמת. המשחק מכיר רק את Net, ולא את Firebase
(function () {
  const cfg = window.FIREBASE_CONFIG, ADMIN = window.ADMIN_NAME || '';
  const err = code => Object.assign(new Error(code), { code });
  const SDK = window.FIREBASE_SDK || 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(err('network')) }; document.head.append(s) });
  const late = (p, ms = 15000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(err('network')), ms))]);

  function firebaseBackend() {
    let auth, db, room = null, mine = null, hall = null, hallMe = null, started, skew = 0;
    // ההתחברות של Firebase דורשת מייל. בונים כתובת פנימית מהשם, כך שלא מבקשים מייל מילדים
    const mail = n => 'u' + [...new TextEncoder().encode(n.toLowerCase())].map(b => b.toString(16).padStart(2, '0')).join('') + '@players.ariel-city.invalid';
    const map = e => { throw e.code === 'auth/email-already-in-use' ? err('taken') : /wrong-password|user-not-found|invalid-credential|invalid-login/.test(e.code || '') ? err('wrong') : /too-many/.test(e.code || '') ? err('wait') : /weak-password/.test(e.code || '') ? err('weak') : /network/.test(e.code || '') ? err('network') : (console.error(e), err('other')) };
    const start = () => started || (started = (async () => {
      await load(SDK + 'app-compat.js'); await Promise.all([load(SDK + 'auth-compat.js'), load(SDK + 'database-compat.js')]);
      firebase.initializeApp(cfg); auth = firebase.auth(); db = firebase.database();
      db.ref('.info/serverTimeOffset').on('value', s => { skew = s.val() || 0 });
      db.ref('.info/connected').on('value', s => { if (s.val()) announce() });
      await new Promise(r => { const off = auth.onAuthStateChanged(() => { off(); r() }) });
    })().catch(e => { started = null; throw e }));
    // נקרא גם אחרי ניתוק רשת, כדי שהשחקן יופיע שוב
    const announce = () => { if (room && mine) { room.child(api.user.uid).onDisconnect().remove(); room.child(api.user.uid).set(mine).catch(console.warn) } if (hall && hallMe) { const c = hallRef(); c.onDisconnect().remove(); c.set(hallMe).catch(console.warn) } };
    // רשימת החברים המחוברים: כל אחד רושם כאן באיזה מקום הוא נמצא
    const hallRef = () => db.ref('presence/_all/' + api.user.uid);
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
      async signOut() { api.leave(); api.hall(null); await auth.signOut(); api.user = null },
      // מצב החשבון: ok, blocked או null (ממתין). השרת אוכף את זה בכללים, כאן רק מציגים
      isAdmin() { return !!(ADMIN && api.user && api.user.name.toLowerCase() === ADMIN) },
      watchStatus(cb) { const q = db.ref('status/' + api.user.uid), f = s => cb(s.val()); q.on('value', f, () => cb('ok')); return () => q.off('value', f) },
      watchPlayers(cb, fail) {
        let names = null, st = null; const go = () => names && st && cb(Object.entries(names).map(([name, uid]) => ({ name, uid, st: st[uid] || null })));
        db.ref('names').on('value', s => { names = s.val() || {}; go() }, fail); db.ref('status').on('value', s => { st = s.val() || {}; go() }, fail);
      },
      async setStatus(uid, v) {
        await late(db.ref('status/' + uid).set(v));
        if (v !== 'blocked') return;
        // מוציאים מיד מכל החדרים ומפנים את המגרש
        const h = (await late(db.ref('houses/' + uid).get())).val(); await late(db.ref('houses/' + uid).remove()); if (h) await late(db.ref('lots/' + h.l).remove());
      },
      // שכונה: לכל שחקן מגרש אחד. השרת לא נותן לקחת מגרש תפוס
      watchHouses(cb) { const q = db.ref('houses'), f = s => cb(s.val() || {}); q.on('value', f, () => cb(null)); return () => q.off('value', f) },
      async putHouse(d, max) {
        const uid = api.user.uid, ref = db.ref('houses/' + uid), old = (await late(ref.get())).val();
        if (old) return late(ref.child('d').set(d));
        const taken = (await late(db.ref('lots').get())).val() || {};
        let l = Object.keys(taken).find(k => taken[k] === uid);
        for (let i = 0; l == null && i < max; i++) if (!taken[i]) await late(db.ref('lots/' + i).set(uid)).then(() => l = String(i), e => { if (e.code === 'network') throw e });
        if (l == null) throw err('full');
        return late(ref.set({ n: api.user.name, l, d }));
      },
      // גישה כללית לביקורים, מסיבות, לבבות, מרוצים ומתנות. השרת מחליט מה מותר
      now() { return Date.now() + skew },
      put(p, v) { return late(db.ref(p).set(v)) },
      async read(p) { return (await late(db.ref(p).get())).val() },
      watch(p, cb) { const q = db.ref(p), f = s => cb(s.val()); q.on('value', f, () => cb(null)); return () => q.off('value', f) },
      dropOnExit(p, on = true) { const o = db.ref(p).onDisconnect(); on ? o.remove() : o.cancel() },
      async loadSave() { const v = (await late(db.ref('users/' + api.user.uid + '/save').get())).val(); return v ? JSON.parse(v) : null },
      putSave(text) { return db.ref('users/' + api.user.uid + '/save').set(text) },
      enter(name, me, on, gone) {
        api.leave(); room = db.ref('presence/' + name); mine = me; announce();
        const q = room.limitToLast(40), put = s => { if (s.key !== api.user.uid) on(s.key, s.val()) };
        q.on('child_added', put); q.on('child_changed', put); q.on('child_removed', s => gone(s.key)); room.q = q;
      },
      hall(me, cb) {
        if (!me) { if (!hall) return; hall.off(); hall = hallMe = null; const c = hallRef(); c.onDisconnect().cancel(); c.remove().catch(() => { }); return }
        hallMe = me; const c = hallRef();
        if (!hall) { hall = db.ref('presence/_all').limitToLast(60); c.onDisconnect().remove(); hall.on('value', s => cb(s.val() || {}), () => cb({})) }
        c.set(me).catch(() => { });
      },
      move(p) { if (room) { mine.p = p; room.child(api.user.uid + '/p').set(p).catch(() => { }) } },
      leave() { if (!room) return; room.q.off(); const r = room.child(api.user.uid); r.onDisconnect().cancel(); r.remove().catch(() => { }); room = mine = null }
    };
    return api;
  }

  window.Net = cfg ? firebaseBackend() : null;
})();
