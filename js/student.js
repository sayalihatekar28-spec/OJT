// ══════════════════════════════════════════
//  STUDENT - student.js
//  Depends on: db.js, db.student.js, common.js
// ══════════════════════════════════════════

const STUDENT_TITLES = {
    overview: 'Overview', today: "Today's Schedule",
    attendance: 'My Attendance', request: 'Request Attendance',
    'requests-status': 'My Requests', report: 'My Report'
};

function showPage(name) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const page = document.getElementById('page-' + name);
    if (page) page.classList.add('active');
    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.textContent = STUDENT_TITLES[name] || name;
    if (window.event && window.event.currentTarget) window.event.currentTarget.classList.add('active');

    if (name === 'overview')        renderStudentOverview();
    if (name === 'today')           renderTodaySchedule();
    if (name === 'attendance')      renderAttendanceTable();
    if (name === 'request')         populateRequestSubjects();
    if (name === 'requests-status') renderMyRequests();
    if (name === 'report')          renderStudentReport();
}

// ── Init ──
function initStudentDashboard() {
    DB.init();
    const user = getCurrentUser();
    if (!user || user.role !== 'student') { window.location = 'index.html'; return; }
    document.getElementById('sidebarName').textContent = user.name;
    renderStudentOverview();
    populateFilterSubject();
    setInterval(() => {
        if (document.getElementById('page-today')?.classList.contains('active')) renderTodaySchedule();
    }, 60000);
}

// ── Overview ──
function renderStudentOverview() {
    const user = getCurrentUser();
    if (!user) return;
    const subjects = StudentDB.getAllSubjects();
    let totalPresent = 0, totalClasses = 0;

    const cards = subjects.map(sub => {
        const { pct, present, total } = StudentDB.getAttendancePct(user.id, sub.id);
        totalPresent += present; totalClasses += total;
        const cls = pctClass(pct);
        return `<div class="subject-card">
            <div class="att-circle ${cls}">${pct}%</div>
            <div class="subj-name">${sub.name}</div>
            <div class="subj-info">${present}/${total} classes</div>
        </div>`;
    }).join('');

    const overallPct = totalClasses ? Math.round((totalPresent / totalClasses) * 100) : 0;
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('totalSubjects', subjects.length);
    set('totalPresent', totalPresent);
    set('totalAbsent', totalClasses - totalPresent);
    set('overallPct', overallPct + '%');

    const grid = document.getElementById('subjectCards');
    if (grid) grid.innerHTML = cards || '<p style="color:#888;">No subjects found.</p>';
}

// ── Attendance Table ──
function populateFilterSubject() {
    const sel = document.getElementById('filterSubject');
    if (!sel) return;
    StudentDB.getAllSubjects().forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = s.name;
        sel.appendChild(opt);
    });
}

function renderAttendanceTable() {
    const user = getCurrentUser();
    if (!user) return;
    const filter = document.getElementById('filterSubject')?.value || 'all';
    const records = StudentDB.getMyAttendance(user.id)
        .filter(a => filter === 'all' || a.subjectId === filter)
        .sort((a, b) => b.date.localeCompare(a.date));
    const tbody = document.getElementById('attendanceTableBody');
    if (!tbody) return;
    tbody.innerHTML = records.map(r => {
        const sub = StudentDB.getSubjectById(r.subjectId);
        const teacher = sub ? DB.getUserById(sub.teacherId) : null;
        return `<tr>
            <td>${r.date}</td>
            <td>${sub ? sub.name : 'N/A'}</td>
            <td>${teacher ? teacher.name : 'N/A'}</td>
            <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
        </tr>`;
    }).join('') || '<tr><td colspan="4" style="text-align:center;color:#888;padding:20px;">No records found.</td></tr>';
}

// ── Today's Schedule ──
function renderTodaySchedule() {
    const user = getCurrentUser();
    if (!user) return;
    const container = document.getElementById('todayScheduleList');
    if (!container) return;
    const todaySlots = StudentDB.getTodaySchedule();
    const today = new Date().toISOString().split('T')[0];

    document.getElementById('todayDateLabel').textContent =
        new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

    if (!todaySlots.length) {
        container.innerHTML = `<div style="text-align:center;padding:40px;color:#888;">🎉 No lectures scheduled today!</div>`;
        return;
    }

    const myRequests = StudentDB.getMyRequests(user.id);
    const statusConfig = {
        UPCOMING: { color:'#4facfe', bg:'#e8f4ff', icon:'⏰', label:'Upcoming' },
        ONGOING:  { color:'#28a745', bg:'#d4edda', icon:'🟢', label:'Ongoing Now' },
        DONE:     { color:'#888',    bg:'#f0f0f0', icon:'✅', label:'Completed' }
    };

    container.innerHTML = todaySlots.sort((a,b) => a.startTime.localeCompare(b.startTime)).map(slot => {
        const sub       = StudentDB.getSubjectById(slot.subjectId);
        const teacher   = sub ? DB.getUserById(sub.teacherId) : null;
        const status    = getLectureStatus(slot.startTime, slot.endTime);
        const attRecord = StudentDB.getAttendanceRecord(user.id, slot.subjectId, today);
        const attStatus = attRecord ? attRecord.status : null;
        const existingReq = myRequests.find(r => r.subjectId === slot.subjectId && r.date === today);
        const sc = statusConfig[status];

        let actionBtn = '';
        if (attStatus === 'PRESENT') {
            actionBtn = `<span class="sch-status-badge" style="background:#d4edda;color:#155724;">✅ Attendance Marked</span>`;
        } else if (existingReq) {
            const reqColors = { PENDING:'#fff3cd|#856404', APPROVED:'#d4edda|#155724', REJECTED:'#f8d7da|#721c24' };
            const [bg, color] = (reqColors[existingReq.status] || '#eee|#333').split('|');
            actionBtn = `<span class="sch-status-badge" style="background:${bg};color:${color};">📩 Request ${existingReq.status}</span>`;
        } else if (status === 'ONGOING' || status === 'DONE') {
            actionBtn = `<button class="btn btn-warning btn-sm" onclick="openAttendanceRequestModal('${slot.subjectId}','${today}')">📩 Request Attendance</button>`;
        } else {
            actionBtn = `<span style="font-size:12px;color:#aaa;">Available when lecture starts</span>`;
        }

        return `<div class="schedule-card ${status.toLowerCase()}">
            <div class="sch-time">
                <div class="sch-start">${slot.startTime}</div>
                <div class="sch-line"></div>
                <div class="sch-end">${slot.endTime}</div>
            </div>
            <div class="sch-body">
                <div class="sch-subject">${sub ? sub.name : 'N/A'}</div>
                <div class="sch-teacher">👨‍🏫 ${teacher ? teacher.name : 'N/A'}</div>
                <div class="sch-badges">
                    <span class="sch-status-badge" style="background:${sc.bg};color:${sc.color};">${sc.icon} ${sc.label}</span>
                    ${attStatus ? `<span class="badge badge-${attStatus.toLowerCase()}">${attStatus}</span>` : ''}
                    ${actionBtn}
                </div>
            </div>
        </div>`;
    }).join('');
}

// ── Attendance Request Modal ──
function openAttendanceRequestModal(subjectId, date) {
    const sub = StudentDB.getSubjectById(subjectId);
    document.getElementById('reqModalSubjectName').textContent = sub ? sub.name : 'N/A';
    document.getElementById('reqModalDate').textContent = date;
    document.getElementById('reqModal').dataset.subjectId = subjectId;
    document.getElementById('reqModal').dataset.date = date;
    document.getElementById('reqModal').classList.add('open');
}

function submitAttendanceRequest() {
    const user = getCurrentUser();
    const modal = document.getElementById('reqModal');
    const subjectId = modal.dataset.subjectId;
    const date = modal.dataset.date;
    const ok = StudentDB.sendRequest(user.id, subjectId, date, '');
    if (!ok) { toast('Request already sent for this lecture.', 'error'); closeReqModal(); return; }
    closeReqModal();
    renderTodaySchedule();
    toast('Request sent to teacher!', 'success');
}

function closeReqModal() { document.getElementById('reqModal').classList.remove('open'); }

// ── Manual Request Form ──
function populateRequestSubjects() {
    const sel = document.getElementById('reqSubject');
    if (!sel) return;
    sel.innerHTML = '';
    StudentDB.getAllSubjects().forEach(s => {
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
    if (!date) { toast('Please select a date.', 'error'); return; }
    const ok = StudentDB.sendRequest(user.id, subjectId, date, '');
    if (!ok) { toast('You already sent a request for this date and subject.', 'error'); return; }
    toast('Request sent to teacher successfully!', 'success');
}

// ── My Requests ──
function renderMyRequests() {
    const user = getCurrentUser();
    if (!user) return;
    const requests = StudentDB.getMyRequests(user.id);
    const tbody = document.getElementById('myRequestsBody');
    if (!tbody) return;
    tbody.innerHTML = requests.map(r => {
        const sub = StudentDB.getSubjectById(r.subjectId);
        return `<tr>
            <td>${r.date}</td>
            <td>${sub ? sub.name : 'N/A'}</td>
            <td>${r.reason}</td>
            <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
            <td>${r.teacherNote || '—'}</td>
        </tr>`;
    }).join('') || '<tr><td colspan="5" style="text-align:center;color:#888;padding:20px;">No requests yet.</td></tr>';
}

// ── My Report ──
function renderStudentReport() {
    const user = getCurrentUser();
    if (!user) return;
    const monthFilter = document.getElementById('reportMonthFilter')?.value || 'all';
    const subjects = StudentDB.getAllSubjects();
    const allRecords = StudentDB.getMyAttendance(user.id);

    const monthSel = document.getElementById('reportMonthFilter');
    if (monthSel && monthSel.options.length === 1) {
        [...new Set(allRecords.map(a => a.date.slice(0,7)))].sort().reverse().forEach(m => {
            const opt = document.createElement('option');
            opt.value = m;
            const [y, mo] = m.split('-');
            opt.textContent = new Date(y, mo-1).toLocaleString('default', { month:'long', year:'numeric' });
            monthSel.appendChild(opt);
        });
    }

    const filtered = monthFilter === 'all' ? allRecords : allRecords.filter(a => a.date.startsWith(monthFilter));
    const colors = { high:'#28a745', medium:'#ffc107', low:'#dc3545' };

    // Stat cards
    const statCards = document.getElementById('reportStatCards');
    if (statCards) {
        statCards.innerHTML = subjects.map(sub => {
            const recs = filtered.filter(a => a.subjectId === sub.id);
            const present = recs.filter(a => a.status === 'PRESENT').length;
            const total = recs.length;
            const pct = total ? Math.round((present/total)*100) : 0;
            const cls = pctClass(pct);
            return `<div class="stat-card">
                <div class="stat-icon ${cls==='high'?'green':cls==='medium'?'orange':'red'}">${cls==='high'?'✅':cls==='medium'?'⚠️':'❌'}</div>
                <div class="stat-info">
                    <div class="value" style="color:${colors[cls]}">${pct}%</div>
                    <div class="label">${sub.name}</div>
                    <div style="font-size:11px;color:#aaa;margin-top:2px;">${present}/${total} classes</div>
                </div>
            </div>`;
        }).join('');
    }

    // Overall bar
    const totalPresent = filtered.filter(a => a.status === 'PRESENT').length;
    const totalAll = filtered.length;
    const overallPct = totalAll ? Math.round((totalPresent/totalAll)*100) : 0;
    const barEl = document.getElementById('overallBar');
    const labelEl = document.getElementById('overallBarLabel');
    const subEl = document.getElementById('overallBarSub');
    const warnEl = document.getElementById('shortageWarning');
    if (barEl) {
        barEl.style.width = overallPct + '%';
        barEl.style.background = overallPct >= 75 ? 'linear-gradient(135deg,#28a745,#20c997)' : overallPct >= 50 ? 'linear-gradient(135deg,#ffc107,#fd7e14)' : 'linear-gradient(135deg,#dc3545,#e83e8c)';
    }
    if (labelEl) labelEl.textContent = overallPct + '%';
    if (subEl) subEl.textContent = `${totalPresent} present out of ${totalAll} total classes`;
    if (warnEl) {
        if (overallPct < 75 && totalAll > 0) {
            const needed = Math.ceil((0.75 * totalAll - totalPresent) / 0.25);
            warnEl.style.display = 'block';
            warnEl.innerHTML = `⚠️ Your attendance is below 75%. You need to attend <strong>${needed} more consecutive class${needed>1?'es':''}</strong> to reach 75%.`;
        } else { warnEl.style.display = 'none'; }
    }

    // Subject-wise table
    const tbody = document.getElementById('studentReportBody');
    if (tbody) {
        tbody.innerHTML = subjects.map(sub => {
            const recs = filtered.filter(a => a.subjectId === sub.id);
            const present = recs.filter(a => a.status === 'PRESENT').length;
            const absent  = recs.filter(a => a.status === 'ABSENT').length;
            const total   = recs.length;
            const pct     = total ? Math.round((present/total)*100) : 0;
            const cls     = pctClass(pct);
            const teacher = DB.getUserById(sub.teacherId);
            const statusLabel = pct >= 75 ? `<span class="badge badge-present">Good</span>` : pct >= 50 ? `<span class="badge badge-pending">Low</span>` : `<span class="badge badge-absent">Critical</span>`;
            return `<tr>
                <td style="font-weight:600;">${sub.name}</td>
                <td>${teacher ? teacher.name : 'N/A'}</td>
                <td style="color:#28a745;font-weight:600;">${present}</td>
                <td style="color:#dc3545;font-weight:600;">${absent}</td>
                <td>${total}</td>
                <td>
                    <div style="display:flex;align-items:center;gap:8px;">
                        <div class="att-bar-wrap"><div class="att-bar ${cls}" style="width:${pct}%"></div></div>
                        <span style="font-weight:700;">${pct}%</span>
                    </div>
                </td>
                <td>${statusLabel}</td>
            </tr>`;
        }).join('') || '<tr><td colspan="7" style="text-align:center;color:#888;padding:20px;">No records.</td></tr>';
    }

    // Monthly trend
    const trendBody = document.getElementById('monthlyTrendBody');
    if (trendBody) {
        const monthMap = StudentDB.getMonthlyAttendance(user.id);
        trendBody.innerHTML = Object.keys(monthMap).sort().reverse().map(m => {
            const { present, absent } = monthMap[m];
            const total = present + absent;
            const pct = total ? Math.round((present/total)*100) : 0;
            const cls = pctClass(pct);
            const [y, mo] = m.split('-');
            return `<tr>
                <td style="font-weight:600;">${new Date(y, mo-1).toLocaleString('default',{month:'long',year:'numeric'})}</td>
                <td style="color:#28a745;font-weight:600;">${present}</td>
                <td style="color:#dc3545;font-weight:600;">${absent}</td>
                <td>${total}</td>
                <td>
                    <div style="display:flex;align-items:center;gap:8px;">
                        <div class="att-bar-wrap"><div class="att-bar ${cls}" style="width:${pct}%"></div></div>
                        <span style="font-weight:700;">${pct}%</span>
                    </div>
                </td>
            </tr>`;
        }).join('') || '<tr><td colspan="5" style="text-align:center;color:#888;padding:20px;">No data.</td></tr>';
    }
}

// ── Boot ──
DB.init();
initStudentDashboard();
