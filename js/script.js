// ══════════════════════════════════════════
//  ATTENDANCE MANAGEMENT SYSTEM - script.js
// ══════════════════════════════════════════

// ── Seed default data if first run ──
function initData() {
    if (localStorage.getItem('ams_init')) return;

    const users = [
        { id: 'u1', name: 'Administrator', username: 'admin',   password: 'admin123', role: 'admin' },
        { id: 'u2', name: 'Amit Sharma',   username: 'student', password: 'pass123',  role: 'student', roll: 'CS2024001' },
        { id: 'u3', name: 'Priya Singh',   username: 'priya',   password: 'pass123',  role: 'student', roll: 'CS2024002' },
        { id: 'u4', name: 'Rahul Verma',   username: 'rahul',   password: 'pass123',  role: 'student', roll: 'CS2024003' },
        { id: 'u5', name: 'Prof. Kumar',   username: 'teacher', password: 'pass123',  role: 'teacher', specialization: 'Java, DBMS' },
        { id: 'u6', name: 'Prof. Meena',   username: 'meena',   password: 'pass123',  role: 'teacher', specialization: 'Math, OS' },
    ];

    const subjects = [
        { id: 's1', name: 'Java Programming',   teacherId: 'u5' },
        { id: 's2', name: 'Database Management', teacherId: 'u5' },
        { id: 's3', name: 'Operating Systems',   teacherId: 'u6' },
        { id: 's4', name: 'Mathematics',         teacherId: 'u6' },
    ];

    // Seed some attendance records
    const today = new Date();
    const attendance = [];
    const studentIds = ['u2', 'u3', 'u4'];
    const statuses = ['PRESENT', 'PRESENT', 'PRESENT', 'ABSENT'];

    subjects.forEach(sub => {
        for (let d = 10; d >= 1; d--) {
            const date = new Date(today);
            date.setDate(today.getDate() - d);
            const dateStr = date.toISOString().split('T')[0];
            studentIds.forEach(sid => {
                attendance.push({
                    id: `att_${sid}_${sub.id}_${dateStr}`,
                    studentId: sid,
                    subjectId: sub.id,
                    date: dateStr,
                    status: statuses[Math.floor(Math.random() * statuses.length)]
                });
            });
        }
    });

    // Daily schedule: day = 0(Sun)..6(Sat)
    const schedule = [
        { id: 'sch1', subjectId: 's1', day: 1, startTime: '09:00', endTime: '10:00' }, // Mon Java
        { id: 'sch2', subjectId: 's2', day: 1, startTime: '10:15', endTime: '11:15' }, // Mon DBMS
        { id: 'sch3', subjectId: 's3', day: 2, startTime: '09:00', endTime: '10:00' }, // Tue OS
        { id: 'sch4', subjectId: 's4', day: 2, startTime: '10:15', endTime: '11:15' }, // Tue Math
        { id: 'sch5', subjectId: 's1', day: 3, startTime: '11:30', endTime: '12:30' }, // Wed Java
        { id: 'sch6', subjectId: 's2', day: 4, startTime: '09:00', endTime: '10:00' }, // Thu DBMS
        { id: 'sch7', subjectId: 's3', day: 4, startTime: '10:15', endTime: '11:15' }, // Thu OS
        { id: 'sch8', subjectId: 's4', day: 5, startTime: '09:00', endTime: '10:00' }, // Fri Math
        { id: 'sch9', subjectId: 's1', day: 5, startTime: '10:15', endTime: '11:15' }, // Fri Java
    ];

    save('users', users);
    save('subjects', subjects);
    save('attendance', attendance);
    save('requests', []);
    save('schedule', schedule);
    localStorage.setItem('ams_init', '1');
}

// ── LocalStorage helpers ──
function save(key, data) { localStorage.setItem('ams_' + key, JSON.stringify(data)); }
function load(key) { return JSON.parse(localStorage.getItem('ams_' + key) || '[]'); }
function uid() { return 'id_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7); }

// ── Toast notification ──
function toast(msg, type = 'info') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'show ' + type;
    setTimeout(() => { t.className = ''; }, 3000);
}

// ── Page navigation ──
function showPage(name) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const page = document.getElementById('page-' + name);
    if (page) page.classList.add('active');
    const titles = {
        overview: 'Overview', attendance: 'My Attendance', request: 'Request Attendance',
        'requests-status': 'My Requests', mark: 'Mark Attendance', requests: 'Pending Requests',
        report: 'Attendance Report', students: 'Manage Students', teachers: 'Manage Teachers',
        subjects: 'Manage Subjects', reports: 'Reports'
    };
    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.textContent = titles[name] || name;
    event && event.currentTarget && event.currentTarget.classList.add('active');

    // Refresh data on page switch
    if (name === 'report') renderStudentReport();
    if (name === 'today') renderTodaySchedule();
    if (name === 'attendance') renderAttendanceTable();
    if (name === 'requests-status') renderMyRequests();
    if (name === 'request') populateRequestSubjects();
    if (name === 'students-dash') renderStudentsDashboard();
    if (name === 'schedule') renderTeacherSchedule();
    if (name === 'requests') renderPendingRequests();
    if (name === 'report') renderReport();
    if (name === 'students') renderStudentsTable();
    if (name === 'teachers') renderTeachersTable();
    if (name === 'subjects') renderSubjectsTable();
    if (name === 'schedule-admin') renderAdminSchedule();
    if (name === 'reports') renderAdminReport();
    if (name === 'mark') populateMarkSubjects();
    if (name === 'overview') renderOverview();
}

// ── Auth ──
function login() {
    initData();
    const role = document.getElementById('role').value;
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const users = load('users');
    const user = users.find(u => u.username === username && u.password === password && u.role === role);
    const errEl = document.getElementById('errMsg');

    if (!user) {
        errEl.style.display = 'block';
        return;
    }
    errEl.style.display = 'none';
    sessionStorage.setItem('currentUser', JSON.stringify(user));

    if (role === 'student') window.location = 'dashboard.html';
    else if (role === 'teacher') window.location = 'teacher.html';
    else window.location = 'admin.html';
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

// ── Helpers ──
function getUserById(id) { return load('users').find(u => u.id === id); }
function getSubjectById(id) { return load('subjects').find(s => s.id === id); }

function getAttendancePct(studentId, subjectId) {
    const records = load('attendance').filter(a => a.studentId === studentId && a.subjectId === subjectId);
    if (!records.length) return { pct: 0, present: 0, total: 0 };
    const present = records.filter(a => a.status === 'PRESENT').length;
    return { pct: Math.round((present / records.length) * 100), present, total: records.length };
}

function pctClass(pct) { return pct >= 75 ? 'high' : pct >= 50 ? 'medium' : 'low'; }

// ── Schedule helpers ──
const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

function getTodaySchedule() {
    const day = new Date().getDay();
    return load('schedule').filter(s => s.day === day);
}

function getLectureStatus(startTime, endTime) {
    const now = new Date();
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    const start = new Date(); start.setHours(sh, sm, 0);
    const end   = new Date(); end.setHours(eh, em, 0);
    if (now < start) return 'UPCOMING';
    if (now >= start && now <= end) return 'ONGOING';
    return 'DONE';
}

function canMarkAttendance(startTime, endTime) {
    // Allow marking during lecture + 30 min grace after
    const now = new Date();
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    const start = new Date(); start.setHours(sh, sm, 0);
    const end   = new Date(); end.setHours(eh, em + 30, 0);
    return now >= start && now <= end;
}

// ══════════════════════════════════════════
//  STUDENT DASHBOARD
// ══════════════════════════════════════════
function initStudentDashboard() {
    initData();
    const user = getCurrentUser();
    if (!user || user.role !== 'student') { window.location = 'index.html'; return; }
    const nameEl = document.getElementById('sidebarName');
    if (nameEl) nameEl.textContent = user.name;
    renderOverview();
    populateFilterSubject();
    // Auto-refresh clock every minute
    setInterval(() => {
        if (document.getElementById('page-today')?.classList.contains('active')) renderTodaySchedule();
    }, 60000);
}

function renderOverview() {
    const user = getCurrentUser();
    if (!user) return;
    const subjects = load('subjects');
    let totalPresent = 0, totalClasses = 0;

    const cards = subjects.map(sub => {
        const { pct, present, total } = getAttendancePct(user.id, sub.id);
        totalPresent += present;
        totalClasses += total;
        const cls = pctClass(pct);
        return `<div class="subject-card">
            <div class="att-circle ${cls}">${pct}%</div>
            <div class="subj-name">${sub.name}</div>
            <div class="subj-info">${present}/${total} classes</div>
        </div>`;
    }).join('');

    const overallPct = totalClasses ? Math.round((totalPresent / totalClasses) * 100) : 0;
    const totalAbsent = totalClasses - totalPresent;

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('totalSubjects', subjects.length);
    set('totalPresent', totalPresent);
    set('totalAbsent', totalAbsent);
    set('overallPct', overallPct + '%');

    const grid = document.getElementById('subjectCards');
    if (grid) grid.innerHTML = cards || '<p style="color:#888; padding:10px;">No subjects found.</p>';

    // Teacher overview — present/absent today + summary table
    const pendingEl = document.getElementById('pendingCount');
    if (pendingEl) {
        const requests = load('requests');
        pendingEl.textContent = requests.filter(r => r.teacherId === user.id && r.status === 'PENDING').length;
    }

    const totalStudEl = document.getElementById('totalStudents');
    if (totalStudEl) totalStudEl.textContent = load('users').filter(u => u.role === 'student').length;

    const today = new Date().toISOString().split('T')[0];
    const todayDay = new Date().getDay();
    const allStudents = load('users').filter(u => u.role === 'student');
    const mySubjects = load('subjects').filter(s => s.teacherId === user.id);
    const todayAtt = load('attendance').filter(a => a.date === today && mySubjects.some(s => s.id === a.subjectId));
    const schedule = load('schedule');

    const presentToday = [...new Set(todayAtt.filter(a => a.status === 'PRESENT').map(a => a.studentId))].length;
    const absentToday  = [...new Set(todayAtt.filter(a => a.status === 'ABSENT').map(a => a.studentId))].length;
    const set2 = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set2('todayPresentCount', presentToday);
    set2('todayAbsentCount', absentToday);

    const dateLabel = document.getElementById('teacherOverviewDate');
    if (dateLabel) dateLabel.textContent = new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

    const summaryBody = document.getElementById('todaySummaryBody');
    if (summaryBody) {
        const todaySlots = schedule.filter(s => s.day === todayDay && mySubjects.some(sub => sub.id === s.subjectId));
        if (!todaySlots.length) {
            summaryBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#888; padding:20px;">No lectures scheduled today.</td></tr>`;
        } else {
            summaryBody.innerHTML = todaySlots.sort((a,b) => a.startTime.localeCompare(b.startTime)).map(slot => {
                const sub = getSubjectById(slot.subjectId);
                const recs = todayAtt.filter(a => a.subjectId === slot.subjectId);
                const present = recs.filter(a => a.status === 'PRESENT').length;
                const absent  = recs.filter(a => a.status === 'ABSENT').length;
                const total   = allStudents.length;
                const pct     = total ? Math.round((present / total) * 100) : 0;
                const cls     = pctClass(pct);
                const colors  = { high: '#28a745', medium: '#ffc107', low: '#dc3545' };
                return `<tr>
                    <td style="font-weight:600;">${sub ? sub.name : 'N/A'}</td>
                    <td style="color:#4facfe; font-weight:600;">🕐 ${slot.startTime} – ${slot.endTime}</td>
                    <td><span style="background:#d4edda; color:#155724; padding:4px 12px; border-radius:20px; font-weight:700; font-size:13px;">${present}</span></td>
                    <td><span style="background:#f8d7da; color:#721c24; padding:4px 12px; border-radius:20px; font-weight:700; font-size:13px;">${absent}</span></td>
                    <td>${total}</td>
                    <td>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <div class="att-bar-wrap"><div class="att-bar ${cls}" style="width:${pct}%"></div></div>
                            <span style="font-weight:700; color:${colors[cls]}">${pct}%</span>
                        </div>
                    </td>
                </tr>`;
            }).join('');
        }
    }
}

function populateFilterSubject() {
    const sel = document.getElementById('filterSubject');
    if (!sel) return;
    const subjects = load('subjects');
    subjects.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = s.name;
        sel.appendChild(opt);
    });
}

function renderAttendanceTable() {
    const user = getCurrentUser();
    if (!user) return;
    const filter = document.getElementById('filterSubject')?.value || 'all';
    const records = load('attendance').filter(a => a.studentId === user.id && (filter === 'all' || a.subjectId === filter));
    records.sort((a, b) => b.date.localeCompare(a.date));
    const tbody = document.getElementById('attendanceTableBody');
    if (!tbody) return;
    tbody.innerHTML = records.map(r => {
        const sub = getSubjectById(r.subjectId);
        const teacher = sub ? getUserById(sub.teacherId) : null;
        return `<tr>
            <td>${r.date}</td>
            <td>${sub ? sub.name : 'N/A'}</td>
            <td>${teacher ? teacher.name : 'N/A'}</td>
            <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
        </tr>`;
    }).join('') || '<tr><td colspan="4" style="text-align:center; color:#888; padding:20px;">No records found.</td></tr>';
}

function populateRequestSubjects() {
    const sel = document.getElementById('reqSubject');
    if (!sel) return;
    sel.innerHTML = '';
    load('subjects').forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = s.name;
        sel.appendChild(opt);
    });
    const dateEl = document.getElementById('reqDate');
    if (dateEl && !dateEl.value) dateEl.value = new Date().toISOString().split('T')[0];
}

function sendRequest() {
    const user = getCurrentUser();
    const subjectId = document.getElementById('reqSubject').value;
    const date = document.getElementById('reqDate').value;
    const reason = document.getElementById('reqReason').value.trim();

    if (!date || !reason) { toast('Please fill all fields.', 'error'); return; }

    const sub = getSubjectById(subjectId);
    const requests = load('requests');

    // Check duplicate
    const dup = requests.find(r => r.studentId === user.id && r.subjectId === subjectId && r.date === date);
    if (dup) { toast('You already sent a request for this date and subject.', 'error'); return; }

    requests.push({
        id: uid(),
        studentId: user.id,
        subjectId,
        teacherId: sub.teacherId,
        date,
        reason,
        status: 'PENDING',
        teacherNote: '',
        timestamp: new Date().toISOString()
    });
    save('requests', requests);
    document.getElementById('reqReason').value = '';
    toast('Request sent to teacher successfully!', 'success');
}

function renderTodaySchedule() {
    const user = getCurrentUser();
    if (!user) return;
    const container = document.getElementById('todayScheduleList');
    if (!container) return;
    const todaySlots = getTodaySchedule();
    const today = new Date().toISOString().split('T')[0];

    document.getElementById('todayDateLabel').textContent =
        new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

    if (!todaySlots.length) {
        container.innerHTML = `<div style="text-align:center; padding:40px; color:#888;">🎉 No lectures scheduled today!</div>`;
        return;
    }

    const requests = load('requests');

    container.innerHTML = todaySlots.sort((a,b) => a.startTime.localeCompare(b.startTime)).map(slot => {
        const sub = getSubjectById(slot.subjectId);
        const teacher = sub ? getUserById(sub.teacherId) : null;
        const status = getLectureStatus(slot.startTime, slot.endTime);
        const attRecord = load('attendance').find(a => a.studentId === user.id && a.subjectId === slot.subjectId && a.date === today);
        const attStatus = attRecord ? attRecord.status : null;
        const existingReq = requests.find(r => r.studentId === user.id && r.subjectId === slot.subjectId && r.date === today);

        const statusConfig = {
            UPCOMING: { color: '#4facfe', bg: '#e8f4ff', icon: '⏰', label: 'Upcoming' },
            ONGOING:  { color: '#28a745', bg: '#d4edda', icon: '🟢', label: 'Ongoing Now' },
            DONE:     { color: '#888',    bg: '#f0f0f0', icon: '✅', label: 'Completed' }
        };
        const sc = statusConfig[status];

        // Decide what action button to show
        let actionBtn = '';
        if (attStatus === 'PRESENT') {
            actionBtn = `<span class="sch-status-badge" style="background:#d4edda; color:#155724;">✅ Attendance Marked</span>`;
        } else if (existingReq) {
            const reqColors = { PENDING: '#fff3cd|#856404', APPROVED: '#d4edda|#155724', REJECTED: '#f8d7da|#721c24' };
            const [bg, color] = (reqColors[existingReq.status] || '#eee|#333').split('|');
            actionBtn = `<span class="sch-status-badge" style="background:${bg}; color:${color};">
                📩 Request ${existingReq.status}
            </span>`;
        } else if (status === 'ONGOING' || status === 'DONE') {
            actionBtn = `<button class="btn btn-warning btn-sm" onclick="openAttendanceRequestModal('${slot.id}','${slot.subjectId}','${today}')">
                📩 Request Attendance
            </button>`;
        } else {
            actionBtn = `<span style="font-size:12px; color:#aaa;">Available when lecture starts</span>`;
        }

        return `<div class="schedule-card ${status.toLowerCase()}" id="schcard-${slot.id}">
            <div class="sch-time">
                <div class="sch-start">${slot.startTime}</div>
                <div class="sch-line"></div>
                <div class="sch-end">${slot.endTime}</div>
            </div>
            <div class="sch-body">
                <div class="sch-subject">${sub ? sub.name : 'N/A'}</div>
                <div class="sch-teacher">👨‍🏫 ${teacher ? teacher.name : 'N/A'}</div>
                <div class="sch-badges">
                    <span class="sch-status-badge" style="background:${sc.bg}; color:${sc.color};">${sc.icon} ${sc.label}</span>
                    ${attStatus ? `<span class="badge badge-${attStatus.toLowerCase()}">${attStatus}</span>` : ''}
                    ${actionBtn}
                </div>
            </div>
        </div>`;
    }).join('');
}

function openAttendanceRequestModal(slotId, subjectId, date) {
    const sub = getSubjectById(subjectId);
    document.getElementById('reqModalSubjectName').textContent = sub ? sub.name : 'N/A';
    document.getElementById('reqModalDate').textContent = date;
    document.getElementById('reqModalReason').value = '';
    document.getElementById('reqModal').dataset.subjectId = subjectId;
    document.getElementById('reqModal').dataset.date = date;
    document.getElementById('reqModal').classList.add('open');
}

function submitAttendanceRequest() {
    const user = getCurrentUser();
    const modal = document.getElementById('reqModal');
    const subjectId = modal.dataset.subjectId;
    const date = modal.dataset.date;
    const reason = document.getElementById('reqModalReason').value.trim();

    if (!reason) { toast('Please enter a reason.', 'error'); return; }

    const sub = getSubjectById(subjectId);
    const requests = load('requests');
    const dup = requests.find(r => r.studentId === user.id && r.subjectId === subjectId && r.date === date);
    if (dup) { toast('Request already sent for this lecture.', 'error'); closeReqModal(); return; }

    requests.push({
        id: uid(),
        studentId: user.id,
        subjectId,
        teacherId: sub.teacherId,
        date,
        reason,
        status: 'PENDING',
        teacherNote: '',
        timestamp: new Date().toISOString()
    });
    save('requests', requests);
    closeReqModal();
    renderTodaySchedule();
    toast('Request sent to teacher!', 'success');
}

function closeReqModal() {
    document.getElementById('reqModal').classList.remove('open');
}

function renderMyRequests() {
    const user = getCurrentUser();
    if (!user) return;
    const requests = load('requests').filter(r => r.studentId === user.id);
    requests.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    const tbody = document.getElementById('myRequestsBody');
    if (!tbody) return;
    tbody.innerHTML = requests.map(r => {
        const sub = getSubjectById(r.subjectId);
        return `<tr>
            <td>${r.date}</td>
            <td>${sub ? sub.name : 'N/A'}</td>
            <td>${r.reason}</td>
            <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
            <td>${r.teacherNote || '—'}</td>
        </tr>`;
    }).join('') || '<tr><td colspan="5" style="text-align:center; color:#888; padding:20px;">No requests yet.</td></tr>';
}

function renderStudentReport() {
    const user = getCurrentUser();
    if (!user) return;

    const monthFilter = document.getElementById('reportMonthFilter')?.value || 'all';
    const subjects = load('subjects');
    let allRecords = load('attendance').filter(a => a.studentId === user.id);

    // Populate month filter options
    const monthSel = document.getElementById('reportMonthFilter');
    if (monthSel && monthSel.options.length === 1) {
        const months = [...new Set(allRecords.map(a => a.date.slice(0, 7)))].sort().reverse();
        months.forEach(m => {
            const opt = document.createElement('option');
            opt.value = m;
            const [y, mo] = m.split('-');
            opt.textContent = new Date(y, mo - 1).toLocaleString('default', { month: 'long', year: 'numeric' });
            monthSel.appendChild(opt);
        });
    }

    const filtered = monthFilter === 'all' ? allRecords : allRecords.filter(a => a.date.startsWith(monthFilter));

    // ── Stat cards per subject ──
    const statCards = document.getElementById('reportStatCards');
    if (statCards) {
        statCards.innerHTML = subjects.map(sub => {
            const recs = filtered.filter(a => a.subjectId === sub.id);
            const present = recs.filter(a => a.status === 'PRESENT').length;
            const total = recs.length;
            const pct = total ? Math.round((present / total) * 100) : 0;
            const cls = pctClass(pct);
            const colors = { high: '#28a745', medium: '#ffc107', low: '#dc3545' };
            return `<div class="stat-card">
                <div class="stat-icon ${cls === 'high' ? 'green' : cls === 'medium' ? 'orange' : 'red'}">
                    ${cls === 'high' ? '✅' : cls === 'medium' ? '⚠️' : '❌'}
                </div>
                <div class="stat-info">
                    <div class="value" style="color:${colors[cls]}">${pct}%</div>
                    <div class="label">${sub.name}</div>
                    <div style="font-size:11px; color:#aaa; margin-top:2px;">${present}/${total} classes</div>
                </div>
            </div>`;
        }).join('');
    }

    // ── Overall bar ──
    const totalPresent = filtered.filter(a => a.status === 'PRESENT').length;
    const totalAll = filtered.length;
    const overallPct = totalAll ? Math.round((totalPresent / totalAll) * 100) : 0;
    const barEl = document.getElementById('overallBar');
    const labelEl = document.getElementById('overallBarLabel');
    const subEl = document.getElementById('overallBarSub');
    const warnEl = document.getElementById('shortageWarning');

    if (barEl) barEl.style.width = overallPct + '%';
    if (barEl) barEl.style.background = overallPct >= 75 ? 'linear-gradient(135deg,#28a745,#20c997)' : overallPct >= 50 ? 'linear-gradient(135deg,#ffc107,#fd7e14)' : 'linear-gradient(135deg,#dc3545,#e83e8c)';
    if (labelEl) labelEl.textContent = overallPct + '%';
    if (subEl) subEl.textContent = `${totalPresent} present out of ${totalAll} total classes`;

    if (warnEl) {
        if (overallPct < 75 && totalAll > 0) {
            const needed = Math.ceil((0.75 * totalAll - totalPresent) / 0.25);
            warnEl.style.display = 'block';
            warnEl.innerHTML = `⚠️ Your attendance is below 75%. You need to attend <strong>${needed} more consecutive class${needed > 1 ? 'es' : ''}</strong> to reach 75%.`;
        } else {
            warnEl.style.display = 'none';
        }
    }

    // ── Subject-wise table ──
    const tbody = document.getElementById('studentReportBody');
    if (tbody) {
        tbody.innerHTML = subjects.map(sub => {
            const recs = filtered.filter(a => a.subjectId === sub.id);
            const present = recs.filter(a => a.status === 'PRESENT').length;
            const absent = recs.filter(a => a.status === 'ABSENT').length;
            const total = recs.length;
            const pct = total ? Math.round((present / total) * 100) : 0;
            const cls = pctClass(pct);
            const teacher = getUserById(sub.teacherId);
            const statusLabel = pct >= 75
                ? `<span class="badge badge-present">Good</span>`
                : pct >= 50
                ? `<span class="badge badge-pending">Low</span>`
                : `<span class="badge badge-absent">Critical</span>`;
            return `<tr>
                <td style="font-weight:600;">${sub.name}</td>
                <td>${teacher ? teacher.name : 'N/A'}</td>
                <td style="color:#28a745; font-weight:600;">${present}</td>
                <td style="color:#dc3545; font-weight:600;">${absent}</td>
                <td>${total}</td>
                <td>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <div class="att-bar-wrap"><div class="att-bar ${cls}" style="width:${pct}%"></div></div>
                        <span style="font-weight:700;">${pct}%</span>
                    </div>
                </td>
                <td>${statusLabel}</td>
            </tr>`;
        }).join('') || '<tr><td colspan="7" style="text-align:center;color:#888;padding:20px;">No records.</td></tr>';
    }

    // ── Monthly trend ──
    const trendBody = document.getElementById('monthlyTrendBody');
    if (trendBody) {
        const monthMap = {};
        allRecords.forEach(a => {
            const m = a.date.slice(0, 7);
            if (!monthMap[m]) monthMap[m] = { present: 0, absent: 0 };
            if (a.status === 'PRESENT') monthMap[m].present++;
            else monthMap[m].absent++;
        });
        const sortedMonths = Object.keys(monthMap).sort().reverse();
        trendBody.innerHTML = sortedMonths.map(m => {
            const { present, absent } = monthMap[m];
            const total = present + absent;
            const pct = total ? Math.round((present / total) * 100) : 0;
            const cls = pctClass(pct);
            const [y, mo] = m.split('-');
            const label = new Date(y, mo - 1).toLocaleString('default', { month: 'long', year: 'numeric' });
            return `<tr>
                <td style="font-weight:600;">${label}</td>
                <td style="color:#28a745; font-weight:600;">${present}</td>
                <td style="color:#dc3545; font-weight:600;">${absent}</td>
                <td>${total}</td>
                <td>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <div class="att-bar-wrap"><div class="att-bar ${cls}" style="width:${pct}%"></div></div>
                        <span style="font-weight:700;">${pct}%</span>
                    </div>
                </td>
            </tr>`;
        }).join('') || '<tr><td colspan="5" style="text-align:center;color:#888;padding:20px;">No data.</td></tr>';
    }
}

// ══════════════════════════════════════════
//  TEACHER DASHBOARD
// ══════════════════════════════════════════
function initTeacherDashboard() {
    initData();
    const user = getCurrentUser();
    if (!user || user.role !== 'teacher') { window.location = 'index.html'; return; }
    const nameEl = document.getElementById('sidebarName');
    if (nameEl) nameEl.textContent = user.name;
    renderOverview();
    renderRecentRequests();
    populateReportSubjectFilter();
}

function renderRecentRequests() {
    const user = getCurrentUser();
    if (!user) return;
    const requests = load('requests').filter(r => r.teacherId === user.id);
    requests.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    const tbody = document.getElementById('recentRequestsBody');
    if (!tbody) return;
    tbody.innerHTML = requests.slice(0, 5).map(r => {
        const student = getUserById(r.studentId);
        const sub = getSubjectById(r.subjectId);
        return `<tr>
            <td>${student ? student.name : 'N/A'}</td>
            <td>${sub ? sub.name : 'N/A'}</td>
            <td>${r.date}</td>
            <td>${r.reason}</td>
            <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
        </tr>`;
    }).join('') || '<tr><td colspan="5" style="text-align:center; color:#888; padding:20px;">No requests yet.</td></tr>';
}

function populateMarkSubjects() {
    const user = getCurrentUser();
    if (!user) return;
    const sel = document.getElementById('markSubject');
    if (!sel) return;
    sel.innerHTML = '';
    load('subjects').filter(s => s.teacherId === user.id).forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = s.name;
        sel.appendChild(opt);
    });
    const dateEl = document.getElementById('markDate');
    if (dateEl && !dateEl.value) dateEl.value = new Date().toISOString().split('T')[0];
}

function loadStudentsForMarking() {
    const subjectId = document.getElementById('markSubject').value;
    const date = document.getElementById('markDate').value;
    if (!subjectId || !date) { toast('Select subject and date.', 'error'); return; }

    const students = load('users').filter(u => u.role === 'student');
    const attendance = load('attendance');
    const sub = getSubjectById(subjectId);

    const tbody = document.getElementById('markingBody');
    tbody.innerHTML = students.map(s => {
        const existing = attendance.find(a => a.studentId === s.id && a.subjectId === subjectId && a.date === date);
        const status = existing ? existing.status : 'PRESENT';
        return `<tr>
            <td>${s.name}</td>
            <td>${s.roll || 'N/A'}</td>
            <td>
                <select id="att_${s.id}" style="padding:5px 10px; border-radius:6px; border:1.5px solid #ddd;">
                    <option value="PRESENT" ${status === 'PRESENT' ? 'selected' : ''}>Present</option>
                    <option value="ABSENT"  ${status === 'ABSENT'  ? 'selected' : ''}>Absent</option>
                </select>
            </td>
        </tr>`;
    }).join('');

    document.getElementById('markingTitle').textContent = `${sub ? sub.name : ''} — ${date}`;
    document.getElementById('markingCard').style.display = 'block';
    document.getElementById('markingCard').dataset.subjectId = subjectId;
    document.getElementById('markingCard').dataset.date = date;
}

function saveAttendance() {
    const card = document.getElementById('markingCard');
    const subjectId = card.dataset.subjectId;
    const date = card.dataset.date;
    const students = load('users').filter(u => u.role === 'student');
    const attendance = load('attendance');

    students.forEach(s => {
        const sel = document.getElementById('att_' + s.id);
        if (!sel) return;
        const status = sel.value;
        const idx = attendance.findIndex(a => a.studentId === s.id && a.subjectId === subjectId && a.date === date);
        if (idx >= 0) {
            attendance[idx].status = status;
        } else {
            attendance.push({ id: uid(), studentId: s.id, subjectId, date, status });
        }
    });
    save('attendance', attendance);
    toast('Attendance saved successfully!', 'success');
}

let activeRequestId = null;

function renderPendingRequests() {
    const user = getCurrentUser();
    if (!user) return;
    const requests = load('requests').filter(r => r.teacherId === user.id && r.status === 'PENDING');
    const tbody = document.getElementById('pendingRequestsBody');
    if (!tbody) return;

    tbody.innerHTML = requests.map(r => {
        const student = getUserById(r.studentId);
        const sub = getSubjectById(r.subjectId);
        // Find the schedule slot for this subject on the request date's day
        const reqDay = new Date(r.date).getDay();
        const slot = load('schedule').find(s => s.subjectId === r.subjectId && s.day === reqDay);
        const timeInfo = slot ? `${slot.startTime} – ${slot.endTime}` : '—';

        return `<tr>
            <td>
                <div style="font-weight:600;">${student ? student.name : 'N/A'}</div>
                <div style="font-size:12px; color:#888;">${student ? student.roll || '' : ''}</div>
            </td>
            <td>${sub ? sub.name : 'N/A'}</td>
            <td>${r.date}</td>
            <td><span style="font-size:13px; color:#4facfe; font-weight:600;">🕐 ${timeInfo}</span></td>
            <td style="max-width:180px; font-size:13px;">${r.reason}</td>
            <td>${r.timestamp ? r.timestamp.replace('T',' ').slice(0,16) : ''}</td>
            <td style="white-space:nowrap;">
                <button class="btn btn-success btn-sm" onclick="quickApprove('${r.id}')">✅ Accept</button>
                <button class="btn btn-danger btn-sm" style="margin-left:6px;" onclick="openRequestModal('${r.id}')">Review</button>
            </td>
        </tr>`;
    }).join('') || '<tr><td colspan="7" style="text-align:center; color:#888; padding:20px;">No pending requests.</td></tr>';
}

function quickApprove(reqId) {
    const requests = load('requests');
    const idx = requests.findIndex(r => r.id === reqId);
    if (idx < 0) return;
    requests[idx].status = 'APPROVED';
    requests[idx].teacherNote = 'Approved';
    requests[idx].resolvedAt = new Date().toISOString();

    const r = requests[idx];
    const attendance = load('attendance');
    const attIdx = attendance.findIndex(a => a.studentId === r.studentId && a.subjectId === r.subjectId && a.date === r.date);
    if (attIdx >= 0) attendance[attIdx].status = 'PRESENT';
    else attendance.push({ id: uid(), studentId: r.studentId, subjectId: r.subjectId, date: r.date, status: 'PRESENT' });

    save('requests', requests);
    save('attendance', attendance);
    renderPendingRequests();
    renderOverview();
    toast('Attendance approved and marked Present!', 'success');
}

function openRequestModal(reqId) {
    activeRequestId = reqId;
    const requests = load('requests');
    const r = requests.find(x => x.id === reqId);
    if (!r) return;
    const student = getUserById(r.studentId);
    const sub = getSubjectById(r.subjectId);
    document.getElementById('modalInfo').textContent =
        `Student: ${student ? student.name : 'N/A'} | Subject: ${sub ? sub.name : 'N/A'} | Date: ${r.date} | Reason: ${r.reason}`;
    document.getElementById('teacherNote').value = '';
    document.getElementById('requestModal').classList.add('open');
}

function closeModal() {
    document.getElementById('requestModal').classList.remove('open');
    activeRequestId = null;
}

function handleRequest(decision) {
    if (!activeRequestId) return;
    const note = document.getElementById('teacherNote').value.trim();
    const requests = load('requests');
    const idx = requests.findIndex(r => r.id === activeRequestId);
    if (idx < 0) return;

    requests[idx].status = decision;
    requests[idx].teacherNote = note;
    requests[idx].resolvedAt = new Date().toISOString();

    // If approved, update attendance record
    if (decision === 'APPROVED') {
        const r = requests[idx];
        const attendance = load('attendance');
        const attIdx = attendance.findIndex(a => a.studentId === r.studentId && a.subjectId === r.subjectId && a.date === r.date);
        if (attIdx >= 0) {
            attendance[attIdx].status = 'PRESENT';
        } else {
            attendance.push({ id: uid(), studentId: r.studentId, subjectId: r.subjectId, date: r.date, status: 'PRESENT' });
        }
        save('attendance', attendance);
    }

    save('requests', requests);
    closeModal();
    renderPendingRequests();
    renderOverview();
    toast(decision === 'APPROVED' ? 'Request approved & attendance updated!' : 'Request rejected.', decision === 'APPROVED' ? 'success' : 'error');
}

function populateReportSubjectFilter() {
    const user = getCurrentUser();
    if (!user) return;
    const sel = document.getElementById('reportSubjectFilter');
    if (!sel) return;
    sel.innerHTML = '<option value="all">All Subjects</option>';
    load('subjects').filter(s => s.teacherId === user.id).forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = s.name;
        sel.appendChild(opt);
    });
}

function renderReport() {
    const user = getCurrentUser();
    if (!user) return;
    const filter = document.getElementById('reportSubjectFilter')?.value || 'all';
    const students = load('users').filter(u => u.role === 'student');
    const subjects = load('subjects').filter(s => s.teacherId === user.id && (filter === 'all' || s.id === filter));
    const tbody = document.getElementById('reportBody');
    if (!tbody) return;
    let rows = '';
    subjects.forEach(sub => {
        students.forEach(s => {
            const { pct, present, total } = getAttendancePct(s.id, sub.id);
            const cls = pctClass(pct);
            rows += `<tr>
                <td>${s.name}</td>
                <td>${sub.name}</td>
                <td>${present}</td>
                <td>${total}</td>
                <td>
                    <div class="att-bar-wrap"><div class="att-bar ${cls}" style="width:${pct}%"></div></div>
                    <span style="margin-left:8px; font-weight:600;">${pct}%</span>
                </td>
            </tr>`;
        });
    });
    tbody.innerHTML = rows || '<tr><td colspan="5" style="text-align:center; color:#888; padding:20px;">No data.</td></tr>';
}

function renderStudentsDashboard() {
    const user = getCurrentUser();
    if (!user) return;

    // Populate subject filter
    const subFilter = document.getElementById('studentDashSubFilter');
    if (subFilter && subFilter.options.length === 1) {
        load('subjects').filter(s => s.teacherId === user.id).forEach(s => {
            const opt = document.createElement('option');
            opt.value = s.id; opt.textContent = s.name;
            subFilter.appendChild(opt);
        });
    }

    const filterSubId = subFilter ? subFilter.value : 'all';
    const students = load('users').filter(u => u.role === 'student');
    const mySubjects = load('subjects').filter(s => s.teacherId === user.id);
    const grid = document.getElementById('studentsDashGrid');
    if (!grid) return;

    grid.innerHTML = students.map(s => {
        // Compute overall % across teacher's subjects (or filtered subject)
        const subs = filterSubId === 'all' ? mySubjects : mySubjects.filter(x => x.id === filterSubId);
        let totalPresent = 0, totalClasses = 0;
        subs.forEach(sub => {
            const { present, total } = getAttendancePct(s.id, sub.id);
            totalPresent += present; totalClasses += total;
        });
        const pct = totalClasses ? Math.round((totalPresent / totalClasses) * 100) : 0;
        const cls = pctClass(pct);
        const colors = { high: '#28a745', medium: '#ffc107', low: '#dc3545' };
        const bgColors = { high: '#d4edda', medium: '#fff3cd', low: '#f8d7da' };

        return `<div class="student-dash-card" onclick="openStudentDetail('${s.id}')">
            <div class="sdc-avatar" style="background:${bgColors[cls]}; color:${colors[cls]};">
                ${s.name.charAt(0).toUpperCase()}
            </div>
            <div class="sdc-info">
                <div class="sdc-name">${s.name}</div>
                <div class="sdc-roll">${s.roll || 'N/A'}</div>
            </div>
            <div class="sdc-pct" style="color:${colors[cls]};">${pct}%</div>
            <div style="width:100%; background:#eee; border-radius:20px; height:5px; margin-top:8px;">
                <div style="width:${pct}%; height:5px; border-radius:20px; background:${colors[cls]};"></div>
            </div>
            <div style="font-size:11px; color:#aaa; margin-top:4px;">${totalPresent}/${totalClasses} classes attended</div>
        </div>`;
    }).join('') || '<p style="color:#888; padding:10px;">No students found.</p>';
}

let activeStudentId = null;
let activeDetailSubjectId = 'all';

function openStudentDetail(studentId) {
    activeStudentId = studentId;
    activeDetailSubjectId = 'all';
    const student = getUserById(studentId);
    if (!student) return;

    document.getElementById('sdmName').textContent = student.name;
    document.getElementById('sdmMeta').textContent = `Roll No: ${student.roll || 'N/A'} · Student`;

    renderStudentDetailContent();
    document.getElementById('studentDetailModal').classList.add('open');
}

function renderStudentDetailContent() {
    const user = getCurrentUser();
    const student = getUserById(activeStudentId);
    if (!student || !user) return;

    const mySubjects = load('subjects').filter(s => s.teacherId === user.id);
    const allRecords = load('attendance').filter(a => a.studentId === activeStudentId);

    // ── Mini stats ──
    let totalP = 0, totalC = 0;
    mySubjects.forEach(sub => {
        const { present, total } = getAttendancePct(activeStudentId, sub.id);
        totalP += present; totalC += total;
    });
    const overallPct = totalC ? Math.round((totalP / totalC) * 100) : 0;
    const cls = pctClass(overallPct);
    const colors = { high: '#28a745', medium: '#ffc107', low: '#dc3545' };

    document.getElementById('sdmStats').innerHTML = `
        <div style="background:#f8f9fa; border-radius:10px; padding:14px; text-align:center;">
            <div style="font-size:22px; font-weight:700; color:${colors[cls]}">${overallPct}%</div>
            <div style="font-size:11px; color:#888;">Overall</div>
        </div>
        <div style="background:#f8f9fa; border-radius:10px; padding:14px; text-align:center;">
            <div style="font-size:22px; font-weight:700; color:#28a745">${totalP}</div>
            <div style="font-size:11px; color:#888;">Present</div>
        </div>
        <div style="background:#f8f9fa; border-radius:10px; padding:14px; text-align:center;">
            <div style="font-size:22px; font-weight:700; color:#dc3545">${totalC - totalP}</div>
            <div style="font-size:11px; color:#888;">Absent</div>
        </div>
        <div style="background:#f8f9fa; border-radius:10px; padding:14px; text-align:center;">
            <div style="font-size:22px; font-weight:700; color:#4facfe">${totalC}</div>
            <div style="font-size:11px; color:#888;">Total Classes</div>
        </div>`;

    // ── Subject tabs ──
    const tabs = document.getElementById('sdmSubjectTabs');
    tabs.innerHTML = `<button class="sdm-tab ${activeDetailSubjectId === 'all' ? 'active' : ''}" onclick="switchDetailTab('all')">All Subjects</button>` +
        mySubjects.map(s => {
            const { pct } = getAttendancePct(activeStudentId, s.id);
            return `<button class="sdm-tab ${activeDetailSubjectId === s.id ? 'active' : ''}" onclick="switchDetailTab('${s.id}')">
                ${s.name} <span style="font-size:11px;">(${pct}%)</span>
            </button>`;
        }).join('');

    // ── Lecture-wise table ──
    const schedule = load('schedule');
    const filteredSubs = activeDetailSubjectId === 'all' ? mySubjects : mySubjects.filter(s => s.id === activeDetailSubjectId);
    const filteredRecords = allRecords.filter(a => filteredSubs.some(s => s.id === a.subjectId));
    filteredRecords.sort((a, b) => b.date.localeCompare(a.date));

    const title = activeDetailSubjectId === 'all' ? 'All Lectures' : (getSubjectById(activeDetailSubjectId)?.name || '');
    document.getElementById('sdmTableTitle').textContent = `${title} — Lecture-wise Attendance`;

    const tbody = document.getElementById('sdmTableBody');
    tbody.innerHTML = filteredRecords.map(r => {
        const sub = getSubjectById(r.subjectId);
        const day = new Date(r.date).getDay();
        const slot = schedule.find(s => s.subjectId === r.subjectId && s.day === day);
        const timeStr = slot ? `${slot.startTime} – ${slot.endTime}` : '—';
        return `<tr>
            <td>${r.date}</td>
            <td>${sub ? sub.name : 'N/A'}</td>
            <td style="color:#4facfe; font-weight:600;">🕐 ${timeStr}</td>
            <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
        </tr>`;
    }).join('') || '<tr><td colspan="4" style="text-align:center; color:#888; padding:20px;">No records found.</td></tr>';
}

function switchDetailTab(subjectId) {
    activeDetailSubjectId = subjectId;
    renderStudentDetailContent();
}

function closeStudentDetail() {
    document.getElementById('studentDetailModal').classList.remove('open');
    activeStudentId = null;
}

function renderTeacherSchedule() {
    const user = getCurrentUser();
    if (!user) return;
    const container = document.getElementById('teacherScheduleList');
    if (!container) return;
    const todaySlots = getTodaySchedule().filter(s => {
        const sub = getSubjectById(s.subjectId);
        return sub && sub.teacherId === user.id;
    });
    const today = new Date().toISOString().split('T')[0];

    document.getElementById('teacherTodayLabel').textContent =
        new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

    if (!todaySlots.length) {
        container.innerHTML = `<div style="text-align:center; padding:40px; color:#888;">No lectures scheduled for you today.</div>`;
        return;
    }

    container.innerHTML = todaySlots.sort((a,b) => a.startTime.localeCompare(b.startTime)).map(slot => {
        const sub = getSubjectById(slot.subjectId);
        const status = getLectureStatus(slot.startTime, slot.endTime);
        const canMark = canMarkAttendance(slot.startTime, slot.endTime);
        const students = load('users').filter(u => u.role === 'student');
        const markedCount = load('attendance').filter(a => a.subjectId === slot.subjectId && a.date === today && a.status === 'PRESENT').length;

        const statusConfig = {
            UPCOMING: { color: '#4facfe', bg: '#e8f4ff', icon: '⏰', label: 'Upcoming' },
            ONGOING:  { color: '#28a745', bg: '#d4edda', icon: '🟢', label: 'Ongoing Now' },
            DONE:     { color: '#888',    bg: '#f0f0f0', icon: '✅', label: 'Completed' }
        };
        const sc = statusConfig[status];

        return `<div class="schedule-card ${status.toLowerCase()}">
            <div class="sch-time">
                <div class="sch-start">${slot.startTime}</div>
                <div class="sch-line"></div>
                <div class="sch-end">${slot.endTime}</div>
            </div>
            <div class="sch-body">
                <div class="sch-subject">${sub ? sub.name : 'N/A'}</div>
                <div class="sch-teacher">👥 ${students.length} students &nbsp;|&nbsp; ✅ ${markedCount} marked present</div>
                <div class="sch-badges">
                    <span class="sch-status-badge" style="background:${sc.bg}; color:${sc.color};">${sc.icon} ${sc.label}</span>
                    ${canMark
                        ? `<button class="btn btn-success btn-sm" onclick="quickMarkAttendance('${slot.subjectId}','${today}')">Mark Attendance Now</button>`
                        : status === 'UPCOMING' ? `<span style="font-size:12px; color:#aaa;">Opens at ${slot.startTime}</span>`
                        : `<span style="font-size:12px; color:#aaa;">Window closed</span>`
                    }
                </div>
            </div>
        </div>`;
    }).join('');
}

function quickMarkAttendance(subjectId, date) {
    // Pre-fill the mark attendance form and switch to that page
    showPage('mark');
    setTimeout(() => {
        const sel = document.getElementById('markSubject');
        if (sel) { sel.value = subjectId; }
        const dateEl = document.getElementById('markDate');
        if (dateEl) { dateEl.value = date; }
        loadStudentsForMarking();
    }, 100);
}

// ══════════════════════════════════════════
//  ADMIN DASHBOARD
// ══════════════════════════════════════════
function initAdminDashboard() {
    initData();
    const user = getCurrentUser();
    if (!user || user.role !== 'admin') { window.location = 'index.html'; return; }
    renderAdminOverview();
    populateAdminReportFilter();
}

function renderAdminOverview() {
    const users = load('users');
    const requests = load('requests');
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('adminTotalStudents', users.filter(u => u.role === 'student').length);
    set('adminTotalTeachers', users.filter(u => u.role === 'teacher').length);
    set('adminTotalSubjects', load('subjects').length);
    set('adminPendingReq', requests.filter(r => r.status === 'PENDING').length);

    const tbody = document.getElementById('allUsersBody');
    if (tbody) {
        tbody.innerHTML = users.map(u => `<tr>
            <td>${u.name}</td>
            <td>${u.username}</td>
            <td><span class="badge badge-${u.role}">${u.role.toUpperCase()}</span></td>
        </tr>`).join('');
    }
}

function renderStudentsTable() {
    const students = load('users').filter(u => u.role === 'student');
    const tbody = document.getElementById('studentsTableBody');
    if (!tbody) return;
    tbody.innerHTML = students.map(s => `<tr>
        <td>${s.name}</td>
        <td>${s.username}</td>
        <td>${s.roll || 'N/A'}</td>
        <td><button class="btn btn-danger btn-sm" onclick="deleteUser('${s.id}', '${s.name}')">Delete</button></td>
    </tr>`).join('') || '<tr><td colspan="4" style="text-align:center; color:#888; padding:20px;">No students.</td></tr>';
}

function addStudent() {
    const name = document.getElementById('newStudentName').value.trim();
    const username = document.getElementById('newStudentUser').value.trim();
    const password = document.getElementById('newStudentPass').value;
    const roll = document.getElementById('newStudentRoll').value.trim();
    if (!name || !username || !password) { toast('Fill all required fields.', 'error'); return; }
    const users = load('users');
    if (users.find(u => u.username === username)) { toast('Username already exists.', 'error'); return; }
    users.push({ id: uid(), name, username, password, role: 'student', roll });
    save('users', users);
    ['newStudentName','newStudentUser','newStudentPass','newStudentRoll'].forEach(id => document.getElementById(id).value = '');
    renderStudentsTable();
    renderAdminOverview();
    toast('Student added successfully!', 'success');
}

function renderTeachersTable() {
    const teachers = load('users').filter(u => u.role === 'teacher');
    const tbody = document.getElementById('teachersTableBody');
    if (!tbody) return;
    tbody.innerHTML = teachers.map(t => `<tr>
        <td>${t.name}</td>
        <td>${t.username}</td>
        <td>${t.specialization || 'N/A'}</td>
        <td><button class="btn btn-danger btn-sm" onclick="deleteUser('${t.id}', '${t.name}')">Delete</button></td>
    </tr>`).join('') || '<tr><td colspan="4" style="text-align:center; color:#888; padding:20px;">No teachers.</td></tr>';
}

function addTeacher() {
    const name = document.getElementById('newTeacherName').value.trim();
    const username = document.getElementById('newTeacherUser').value.trim();
    const password = document.getElementById('newTeacherPass').value;
    const specialization = document.getElementById('newTeacherSubject').value.trim();
    if (!name || !username || !password) { toast('Fill all required fields.', 'error'); return; }
    const users = load('users');
    if (users.find(u => u.username === username)) { toast('Username already exists.', 'error'); return; }
    users.push({ id: uid(), name, username, password, role: 'teacher', specialization });
    save('users', users);
    ['newTeacherName','newTeacherUser','newTeacherPass','newTeacherSubject'].forEach(id => document.getElementById(id).value = '');
    renderTeachersTable();
    renderAdminOverview();
    populateNewSubjectTeacher();
    toast('Teacher added successfully!', 'success');
}

function renderSubjectsTable() {
    const subjects = load('subjects');
    const tbody = document.getElementById('subjectsTableBody');
    if (!tbody) return;
    tbody.innerHTML = subjects.map(s => {
        const teacher = getUserById(s.teacherId);
        return `<tr>
            <td>${s.name}</td>
            <td>${teacher ? teacher.name : 'N/A'}</td>
            <td><button class="btn btn-danger btn-sm" onclick="deleteSubject('${s.id}', '${s.name}')">Delete</button></td>
        </tr>`;
    }).join('') || '<tr><td colspan="3" style="text-align:center; color:#888; padding:20px;">No subjects.</td></tr>';
    populateNewSubjectTeacher();
}

function populateNewSubjectTeacher() {
    const sel = document.getElementById('newSubjectTeacher');
    if (!sel) return;
    sel.innerHTML = '';
    load('users').filter(u => u.role === 'teacher').forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.id; opt.textContent = t.name;
        sel.appendChild(opt);
    });
}

function addSubject() {
    const name = document.getElementById('newSubjectName').value.trim();
    const teacherId = document.getElementById('newSubjectTeacher').value;
    if (!name || !teacherId) { toast('Fill all fields.', 'error'); return; }
    const subjects = load('subjects');
    subjects.push({ id: uid(), name, teacherId });
    save('subjects', subjects);
    document.getElementById('newSubjectName').value = '';
    renderSubjectsTable();
    renderAdminOverview();
    toast('Subject added!', 'success');
}

// ── Delete helpers ──
let deleteTarget = null;

function deleteUser(id, name) {
    deleteTarget = { type: 'user', id };
    document.getElementById('deleteModalMsg').textContent = `Delete user "${name}"? This cannot be undone.`;
    document.getElementById('deleteModal').classList.add('open');
}

function deleteSubject(id, name) {
    deleteTarget = { type: 'subject', id };
    document.getElementById('deleteModalMsg').textContent = `Delete subject "${name}"? All attendance records for this subject will be removed.`;
    document.getElementById('deleteModal').classList.add('open');
}

function confirmDelete() {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'user') {
        save('users', load('users').filter(u => u.id !== deleteTarget.id));
        save('attendance', load('attendance').filter(a => a.studentId !== deleteTarget.id));
        save('requests', load('requests').filter(r => r.studentId !== deleteTarget.id && r.teacherId !== deleteTarget.id));
        renderStudentsTable(); renderTeachersTable(); renderAdminOverview();
    } else {
        save('subjects', load('subjects').filter(s => s.id !== deleteTarget.id));
        save('attendance', load('attendance').filter(a => a.subjectId !== deleteTarget.id));
        renderSubjectsTable(); renderAdminOverview();
    }
    closeDeleteModal();
    toast('Deleted successfully.', 'info');
}

function closeDeleteModal() {
    document.getElementById('deleteModal').classList.remove('open');
    deleteTarget = null;
}

function populateAdminReportFilter() {
    const sel = document.getElementById('adminReportFilter');
    if (!sel) return;
    sel.innerHTML = '<option value="all">All Subjects</option>';
    load('subjects').forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = s.name;
        sel.appendChild(opt);
    });
}

function renderAdminReport() {
    const filter = document.getElementById('adminReportFilter')?.value || 'all';
    const students = load('users').filter(u => u.role === 'student');
    const subjects = load('subjects').filter(s => filter === 'all' || s.id === filter);
    const tbody = document.getElementById('adminReportBody');
    if (!tbody) return;
    let rows = '';
    subjects.forEach(sub => {
        students.forEach(s => {
            const { pct, present, total } = getAttendancePct(s.id, sub.id);
            const cls = pctClass(pct);
            rows += `<tr>
                <td>${s.name}</td>
                <td>${sub.name}</td>
                <td>${present}</td>
                <td>${total}</td>
                <td>
                    <div class="att-bar-wrap"><div class="att-bar ${cls}" style="width:${pct}%"></div></div>
                    <span style="margin-left:8px; font-weight:600;">${pct}%</span>
                </td>
            </tr>`;
        });
    });
    tbody.innerHTML = rows || '<tr><td colspan="5" style="text-align:center; color:#888; padding:20px;">No data.</td></tr>';
}

function renderAdminSchedule() {
    populateScheduleSubjectSelect();
    const schedule = load('schedule');
    const tbody = document.getElementById('scheduleTableBody');
    if (!tbody) return;
    tbody.innerHTML = schedule.sort((a,b) => a.day - b.day || a.startTime.localeCompare(b.startTime)).map(slot => {
        const sub = getSubjectById(slot.subjectId);
        const teacher = sub ? getUserById(sub.teacherId) : null;
        return `<tr>
            <td>${DAY_NAMES[slot.day]}</td>
            <td>${sub ? sub.name : 'N/A'}</td>
            <td>${teacher ? teacher.name : 'N/A'}</td>
            <td>${slot.startTime}</td>
            <td>${slot.endTime}</td>
            <td><button class="btn btn-danger btn-sm" onclick="deleteScheduleSlot('${slot.id}')">Delete</button></td>
        </tr>`;
    }).join('') || '<tr><td colspan="6" style="text-align:center; color:#888; padding:20px;">No schedule added yet.</td></tr>';
}

function populateScheduleSubjectSelect() {
    const sel = document.getElementById('schedSubject');
    if (!sel) return;
    sel.innerHTML = '';
    load('subjects').forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = s.name;
        sel.appendChild(opt);
    });
}

function addScheduleSlot() {
    const subjectId  = document.getElementById('schedSubject').value;
    const day        = parseInt(document.getElementById('schedDay').value);
    const startTime  = document.getElementById('schedStart').value;
    const endTime    = document.getElementById('schedEnd').value;
    if (!subjectId || isNaN(day) || !startTime || !endTime) { toast('Fill all fields.', 'error'); return; }
    if (startTime >= endTime) { toast('End time must be after start time.', 'error'); return; }

    // Check overlap for same subject same day
    const schedule = load('schedule');
    const overlap = schedule.find(s => s.subjectId === subjectId && s.day === day &&
        !(endTime <= s.startTime || startTime >= s.endTime));
    if (overlap) { toast('This slot overlaps with an existing schedule.', 'error'); return; }

    schedule.push({ id: uid(), subjectId, day, startTime, endTime });
    save('schedule', schedule);
    renderAdminSchedule();
    toast('Schedule slot added!', 'success');
}

function deleteScheduleSlot(id) {
    save('schedule', load('schedule').filter(s => s.id !== id));
    renderAdminSchedule();
    toast('Slot removed.', 'info');
}

// ══════════════════════════════════════════
//  AUTO-INIT based on current page
// ══════════════════════════════════════════
(function () {
    initData();
    const page = window.location.pathname.split('/').pop();
    if (page === 'dashboard.html') initStudentDashboard();
    else if (page === 'teacher.html') initTeacherDashboard();
    else if (page === 'admin.html') initAdminDashboard();
})();
