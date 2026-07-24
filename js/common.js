// ══════════════════════════════════════════
//  COMMON - common.js
//  Auth, shared utils, schedule helpers
//  Depends on: db.js
// ══════════════════════════════════════════

// ── Backwards-compat aliases (used inside role files) ──
function save(key, data)  { DB.save(key, data); }
function load(key)        { return DB.load(key); }
function uid()            { return DB.uid(); }
function initData()       { DB.init(); }
function getUserById(id)  { return DB.getUserById(id); }
function getSubjectById(id) { return DB.getSubjectById(id); }
function getAttendancePct(sid, subid) { return DB.getAttendancePct(sid, subid); }
function pctClass(pct)    { return pct >= 75 ? 'high' : pct >= 50 ? 'medium' : 'low'; }

const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

// ── Toast ──
function toast(msg, type = 'info') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'show ' + type;
    setTimeout(() => { t.className = ''; }, 3000);
}

// ── Auth ──
function login() {
    DB.init();
    const role     = document.getElementById('role').value;
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const user     = DB.getUserByCredentials(username, password, role);
    const errEl    = document.getElementById('errMsg');
    if (!user) { errEl.style.display = 'block'; return; }
    errEl.style.display = 'none';
    sessionStorage.setItem('currentUser', JSON.stringify(user));
    if (role === 'student')      window.location = 'dashboard.html';
    else if (role === 'teacher') window.location = 'teacher.html';
    else                         window.location = 'admin.html';
}

function logout() {
    sessionStorage.removeItem('currentUser');
    window.location = 'index.html';
}

function getCurrentUser() {
    const u = sessionStorage.getItem('currentUser');
    if (!u) { window.location = 'index.html'; return null; }
    return JSON.parse(u);
}

// ── Schedule helpers ──
function getTodaySchedule()              { return DB.getTodaySchedule(); }
function getLectureStatus(start, end) {
    const now = new Date();
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    const s = new Date(); s.setHours(sh, sm, 0);
    const e = new Date(); e.setHours(eh, em, 0);
    if (now < s) return 'UPCOMING';
    if (now >= s && now <= e) return 'ONGOING';
    return 'DONE';
}
function canMarkAttendance(start, end) {
    const now = new Date();
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    const s = new Date(); s.setHours(sh, sm, 0);
    const e = new Date(); e.setHours(eh, em + 30, 0);
    return now >= s && now <= e;
}

// ── Login role tab ──
function selectRole(role, el) {
    document.getElementById('role').value = role;
    document.querySelectorAll('.role-tab').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
}
