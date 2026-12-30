/* 방 연결. 타자 검정·그림 퀴즈·과거시험과 같은 Firebase 의 rooms/{4자리} 를 써요.
   규칙상 rooms/{번호} 자체에는 못 쓰고 info, players 아래에만 쓸 수 있어요. */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDyZoYZVophM2sSCTTgVqNwM1OQuh3a2wY",
  authDomain: "mukeunji-taja.firebaseapp.com",
  databaseURL: "https://mukeunji-taja-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "mukeunji-taja",
  storageBucket: "mukeunji-taja.firebasestorage.app",
  messagingSenderId: "539401630232",
  appId: "1:539401630232:web:9591ab8017fd938bb0c96d"
};
const box = s => ({
  get(k, d) { try { const v = s().getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } },
  set(k, v) { try { s().setItem(k, JSON.stringify(v)) } catch (e) {} },
  del(k) { try { s().removeItem(k) } catch (e) {} }
});
const ls = box(() => localStorage), ss = box(() => sessionStorage);
// Firebase 는 undefined 가 섞이면 거절해서 미리 빼요
const clean = v => v === undefined ? null : JSON.parse(JSON.stringify(v));

// 내 컴퓨터(localhost)에서 만들어 볼 때만 쓰는 연습용 연결: 같은 브라우저의 탭끼리 이어져요
const LocalNet = {
  key: 'ck-demo-db', subs: [],
  read() { return ls.get(this.key, {}) },
  write(db) { ls.set(this.key, db); this.fire() },
  at(db, path) { return path.split('/').reduce((o, k) => o == null ? undefined : o[k], db) },
  put(db, path, val) { const ks = path.split('/'), last = ks.pop(); let o = db; ks.forEach(k => { if (typeof o[k] !== 'object' || o[k] == null) o[k] = {}; o = o[k] }); if (val == null) delete o[last]; else o[last] = val },
  async init() { let u = ss.get('ck-uid'); if (!u) { u = 'u' + Math.random().toString(36).slice(2, 10); ss.set('ck-uid', u) } addEventListener('storage', e => { if (e.key === this.key) this.fire() }); return u },
  now() { return Date.now() },
  async get(p) { return structuredClone(this.at(this.read(), p) ?? null) },
  async set(p, v) { const db = this.read(); this.put(db, p, clean(v)); this.write(db) },
  async update(p, o) { const db = this.read(); for (const k in o) this.put(db, p + '/' + k, clean(o[k])); this.write(db) },
  async remove(p) { const db = this.read(); this.put(db, p, null); this.write(db) },
  on(p, cb) { const s = { p, cb, last: '-' }; this.subs.push(s); this.fire(); return () => { this.subs = this.subs.filter(x => x !== s) } },
  fire() { const db = this.read(); this.subs.slice().forEach(s => { const v = this.at(db, s.p) ?? null, j = JSON.stringify(v); if (j !== s.last) { s.last = j; s.cb(structuredClone(v)) } }) }
};
const FireNet = {
  offset: 0,
  async init() {
    const V = 'https://www.gstatic.com/firebasejs/10.14.1/';
    let A, Au, D;
    try { [A, Au, D] = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-auth.js'), import(V + 'firebase-database.js')]) }
    catch (e) { const x = new Error('noload'); x.noload = true; throw x }
    const app = A.initializeApp(FIREBASE_CONFIG, 'cookie' + Date.now()), auth = Au.getAuth(app);
    await Au.signInAnonymously(auth);
    this.D = D; this.db = D.getDatabase(app);
    D.onValue(D.ref(this.db, '.info/serverTimeOffset'), s => { this.offset = s.val() || 0 });
    return auth.currentUser.uid;
  },
  now() { return Date.now() + this.offset },
  r(p) { return this.D.ref(this.db, p) },
  async get(p) { return (await this.D.get(this.r(p))).val() },
  set(p, v) { return this.D.set(this.r(p), clean(v)) },
  update(p, o) { return this.D.update(this.r(p), clean(o)) },
  remove(p) { return this.D.remove(this.r(p)) },
  on(p, cb) { return this.D.onValue(this.r(p), s => cb(s.val())) }
};
let Net = FireNet, netReady = null;
function ready() {
  if (!netReady) netReady = Net.init().catch(e => {
    if (e && e.noload && Net === FireNet && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { Net = LocalNet; document.documentElement.dataset.demo = '1'; return netReady = Net.init() }
    netReady = null; throw e;
  });
  return netReady;
}
