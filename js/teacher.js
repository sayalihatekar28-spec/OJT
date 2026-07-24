// ══════════════════════════════════════════
//  TEACHER - teacher.js
//  Depends on: db.js, db.teacher.js, common.js
// ══════════════════════════════════════════

const TEACHER_TITLES = {
    overview: 'Overview', schedule: "Today's Schedule", 'students-dash': 'Students',
    mark: 'Mark Attendance', requests: 'Pending Requests', report: 'Attendance Report'
};

function showPage(name) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const page = document.getElementById('page-' + name);
    if (page) page.classList.add('active');
    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.textContent = TEACHER_TITLES[name] || name;
    if (window.event && window.event.currentTarget) window.event.currentTarget.classList.add('active');

    if (name === 'overview')      { renderTeacherOverview(); renderRecentRequests(); }
    if (name === 'schedule')      renderTeacherSchedule();
    if (name === 'students-dash') renderStudentsDashboard();
    if (name === 'mark')          populateMarkSubjects();
    if (name === 'requests')      renderPendingRequests();
    if (name === 'report')        { populateReportSubjectFilter(); renderReport(); }
}

// ── Init ──
function initTeacherDashboard() {
    DB.init();
    const user = getCurrentUser();
    if (!user || user.role !== 'teacher') { window.location = 'index.html'; return; }
    document.getElementById('sidebarName').textContent = user.name;
    renderTeacherOverview();
    renderRecentRequests();
    populateReportSubjectFilter();
}

// ── Overview ──
function renderTeacherOverview() {
    const user = getCurrentUser();
    if (!user) return;
    const today    = new Date().toISOString().split('T')[0];
    const todayDay = new Date().getDay();
    const allStudents = TeacherDB.getAllStudents();
    const todayAtt    = TeacherDB.getTodayAttendanceSummary(user.id);
    const schedule    = DB.load('schedule');

    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('totalStudents',    allStudents.length);
    set('todayPresentCount', [...new Set(todayAtt.filter(a => a.status === 'PRESENT').map(a => a.studentId))].length);
    set('todayAbsentCount',  [...new Set(todayAtt.filter(a => a.status === 'ABSENT').map(a => a.studentId))].length);
    set('pendingCount', TeacherDB.getPendingRequests(user.id).length);

    const dateLabel = document.getElementById('teacherOverviewDate');
    if (dateLabel) dateLabel.textContent = new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

    const summaryBody = document.getElementById('todaySummaryBody');
    if (summaryBody) {
        const mySubjects  = TeacherDB.getMySubjects(user.id);
        const todaySlots  = schedule.filter(s => s.day === todayDay && mySubjects.some(sub => sub.id === s.subjectId));
        if (!todaySlots.length) {
            summaryBody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#888;padding:20px;">No lectures scheduled today.</td></tr>`;
        } else {
            summaryBody.innerHTML = todaySlots.sort((a,b) => a.startTime.localeCompare(b.startTime)).map(slot => {
                const sub     = TeacherDB.getSubjectById(slot.subjectId);
                const recs    = todayAtt.filter(a => a.subjectId === slot.subjectId);
                const present = recs.filter(a => a.status === 'PRESENT').length;
                const absent  = recs.filter(a => a.status === 'ABSENT').length;
                const total   = allStudents.length;
                const pct     = total ? Math.round((present/total)*100) : 0;
                const cls     = pctClass(pct);
                const colors  = { high:'#28a745', medium:'#ffc107', low:'#dc3545' };
                return `<tr>
                    <td style="font-weight:600;">${sub ? sub.name : 'N/A'}</td>
                    <td style="color:#4facfe;font-weight:600;">🕐 ${slot.startTime} – ${slot.endTime}</td>
                    <td><span style="background:#d4edda;color:#155724;padding:4px 12px;border-radius:20px;font-weight:700;font-size:13px;">${present}</span></td>
                    <td><span style="background:#f8d7da;color:#721c24;padding:4px 12px;border-radius:20px;font-weight:700;font-size:13px;">${absent}</span></td>
                    <td>${total}</td>
                    <td>
                        <div style="display:flex;align-items:center;gap:8px;">
                            <div class="att-bar-wrap"><div class="att-bar ${cls}" style="width:${pct}%"></div></div>
                            <span style="font-weight:700;color:${colors[cls]}">${pct}%</span>
                        </div>
                    </td>
                </tr>`;
            }).join('');
        }
    }
}

function renderRecentRequests() {
    const user = getCurrentUser();
    if (!user) return;
    const requests = TeacherDB.getAllRequests(user.id).slice(0, 5);
    const tbody = document.getElementById('recentRequestsBody');
    if (!tbody) return;
    tbody.innerHTML = requests.map(r => {
        const student = TeacherDB.getStudentById(r.studentId);
        const sub     = TeacherDB.getSubjectById(r.subjectId);
        return `<tr>
            <td>${student ? student.name : 'N/A'}</td>
            <td>${sub ? sub.name : 'N/A'}</td>
            <td>${r.date}</td>
            <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
        </tr>`;
    }).join('') || '<tr><td colspan="5" style="text-align:center;color:#888;padding:20px;">No requests yet.</td></tr>';
}

// ── Today's Schedule ──
function renderTeacherSchedule() {
    const user = getCurrentUser();
    if (!user) return;
    const container = document.getElementById('teacherScheduleList');
    if (!container) return;
    const todaySlots = TeacherDB.getTodaySchedule(user.id);
    const today = new Date().toISOString().split('T')[0];

    document.getElementById('teacherTodayLabel').textContent =
        new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

    if (!todaySlots.length) {
        container.innerHTML = `<div style="text-align:center;padding:40px;color:#888;">No lectures scheduled for you today.</div>`;
        return;
    }

    const statusConfig = {
        UPCOMING: { color:'#4facfe', bg:'#e8f4ff', icon:'⏰', label:'Upcoming' },
        ONGOING:  { color:'#28a745', bg:'#d4edda', icon:'🟢', label:'Ongoing Now' },
        DONE:     { color:'#888',    bg:'#f0f0f0', icon:'✅', label:'Completed' }
    };

    container.innerHTML = todaySlots.sort((a,b) => a.startTime.localeCompare(b.startTime)).map(slot => {
        const sub        = TeacherDB.getSubjectById(slot.subjectId);
        const status     = getLectureStatus(slot.startTime, slot.endTime);
        const canMark    = canMarkAttendance(slot.startTime, slot.endTime);
        const students   = TeacherDB.getAllStudents();
        const markedCount = TeacherDB.getAttendanceBySubjectDate(slot.subjectId, today).filter(a => a.status === 'PRESENT').length;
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
                    <span class="sch-status-badge" style="background:${sc.bg};color:${sc.color};">${sc.icon} ${sc.label}</span>
                    ${canMark
                        ? `<button class="btn btn-success btn-sm" onclick="quickMarkAttendance('${slot.subjectId}','${today}')">Mark Attendance Now</button>`
                        : status === 'UPCOMING' ? `<span style="font-size:12px;color:#aaa;">Opens at ${slot.startTime}</span>`
                        : `<span style="font-size:12px;color:#aaa;">Window closed</span>`}
                </div>
            </div>
        </div>`;
    }).join('');
}

function quickMarkAttendance(subjectId, date) {
    showPage('mark');
    setTimeout(() => {
        const sel = document.getElementById('markSubject');
        if (sel) sel.value = subjectId;
        const dateEl = document.getElementById('markDate');
        if (dateEl) dateEl.value = date;
        loadStudentsForMarking();
    }, 100);
}

// ── Mark Attendance ──
function populateMarkSubjects() {
    const user = getCurrentUser();
    if (!user) return;
    const sel = document.getElementById('markSubject');
    if (!sel) return;
    sel.innerHTML = '';
    TeacherDB.getMySubjects(user.id).forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = s.name;
        sel.appendChild(opt);
    });
    const dateEl = document.getElementById('markDate');
    if (dateEl && !dateEl.value) dateEl.value = new Date().toISOString().split('T')[0];
}

function loadStudentsForMarking() {
    const subjectId = document.getElementById('markSubject').value;
    const date      = document.getElementById('markDate').value;
    if (!subjectId || !date) { toast('Select subject and date.', 'error'); return; }
    const students  = TeacherDB.getAllStudents();
    const sub       = TeacherDB.getSubjectById(subjectId);
    const existing  = TeacherDB.getAttendanceBySubjectDate(subjectId, date);

    const tbody = document.getElementById('markingBody');
    tbody.innerHTML = students.map(s => {
        const rec    = existing.find(a => a.studentId === s.id);
        const status = rec ? rec.status : 'PRESENT';
        return `<tr>
            <td>${s.name}</td>
            <td>${s.roll || 'N/A'}</td>
            <td>
                <select id="att_${s.id}" style="padding:5px 10px;border-radius:6px;border:1.5px solid #ddd;">
                    <option value="PRESENT" ${status==='PRESENT'?'selected':''}>Present</option>
                    <option value="ABSENT"  ${status==='ABSENT' ?'selected':''}>Absent</option>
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
    const card      = document.getElementById('markingCard');
    const subjectId = card.dataset.subjectId;
    const date      = card.dataset.date;
    const students  = TeacherDB.getAllStudents();
    const statusMap = {};
    students.forEach(s => {
        const sel = document.getElementById('att_' + s.id);
        if (sel) statusMap[s.id] = sel.value;
    });
    TeacherDB.markBulkAttendance(statusMap, subjectId, date);
    toast('Attendance saved successfully!', 'success');
}

// ── Pending Requests ──
let activeRequestId = null;

function renderPendingRequests() {
    const user = getCurrentUser();
    if (!user) return;
    const requests = TeacherDB.getPendingRequests(user.id);
    const tbody = document.getElementById('pendingRequestsBody');
    if (!tbody) return;
    tbody.innerHTML = requests.map(r => {
        const student = TeacherDB.getStudentById(r.studentId);
        const sub     = TeacherDB.getSubjectById(r.subjectId);
        const slot    = TeacherDB.getSlotForSubjectDay(r.subjectId, new Date(r.date).getDay());
        const timeInfo = slot ? `${slot.startTime} – ${slot.endTime}` : '—';
        return `<tr>
            <td>
                <div style="font-weight:600;">${student ? student.name : 'N/A'}</div>
                <div style="font-size:12px;color:#888;">${student ? student.roll || '' : ''}</div>
            </td>
            <td>${sub ? sub.name : 'N/A'}</td>
            <td>${r.date}</td>
            <td><span style="font-size:13px;color:#4facfe;font-weight:600;">🕐 ${timeInfo}</span></td>
            <td>${r.timestamp ? r.timestamp.replace('T',' ').slice(0,16) : ''}</td>
            <td style="white-space:nowrap;">
                <button class="btn btn-success btn-sm" onclick="quickApprove('${r.id}')">✅ Accept</button>
                <button class="btn btn-danger btn-sm" style="margin-left:6px;" onclick="openRequestModal('${r.id}')">Review</button>
            </td>
        </tr>`;
    }).join('') || '<tr><td colspan="7" style="text-align:center;color:#888;padding:20px;">No pending requests.</td></tr>';
}

function quickApprove(reqId) {
    TeacherDB.approveRequest(reqId, 'Approved');
    renderPendingRequests();
    renderTeacherOverview();
    toast('Attendance approved and marked Present!', 'success');
}

function openRequestModal(reqId) {
    activeRequestId = reqId;
    const r = TeacherDB.getRequestById(reqId);
    if (!r) return;
    const student = TeacherDB.getStudentById(r.studentId);
    const sub     = TeacherDB.getSubjectById(r.subjectId);
    document.getElementById('modalInfo').textContent =
        `Student: ${student ? student.name : 'N/A'} | Subject: ${sub ? sub.name : 'N/A'} | Date: ${r.date}`;
    document.getElementById('teacherNote').value = '';
    document.getElementById('requestModal').classList.add('open');
}

function closeModal() { document.getElementById('requestModal').classList.remove('open'); activeRequestId = null; }

function handleRequest(decision) {
    if (!activeRequestId) return;
    const note = document.getElementById('teacherNote').value.trim();
    if (decision === 'APPROVED') TeacherDB.approveRequest(activeRequestId, note);
    else TeacherDB.rejectRequest(activeRequestId, note);
    closeModal();
    renderPendingRequests();
    renderTeacherOverview();
    toast(decision === 'APPROVED' ? 'Request approved & attendance updated!' : 'Request rejected.', decision === 'APPROVED' ? 'success' : 'error');
}

// ── Report ──
function populateReportSubjectFilter() {
    const user = getCurrentUser();
    if (!user) return;
    const sel = document.getElementById('reportSubjectFilter');
    if (!sel) return;
    sel.innerHTML = '<option value="all">All Subjects</option>';
    TeacherDB.getMySubjects(user.id).forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = s.name;
        sel.appendChild(opt);
    });
}

function renderReport() {
    const user = getCurrentUser();
    if (!user) return;
    const filter   = document.getElementById('reportSubjectFilter')?.value || 'all';
    const students = TeacherDB.getAllStudents();
    const subjects = TeacherDB.getMySubjects(user.id).filter(s => filter === 'all' || s.id === filter);
    const tbody    = document.getElementById('reportBody');
    if (!tbody) return;
    let rows = '';
    subjects.forEach(sub => {
        students.forEach(s => {
            const { pct, present, total } = TeacherDB.getAttendancePct(s.id, sub.id);
            const cls = pctClass(pct);
            rows += `<tr>
                <td>${s.name}</td><td>${sub.name}</td><td>${present}</td><td>${total}</td>
                <td>
                    <div class="att-bar-wrap"><div class="att-bar ${cls}" style="width:${pct}%"></div></div>
                    <span style="margin-left:8px;font-weight:600;">${pct}%</span>
                </td>
            </tr>`;
        });
    });
    tbody.innerHTML = rows || '<tr><td colspan="5" style="text-align:center;color:#888;padding:20px;">No data.</td></tr>';
}

// ── Students Dashboard ──
let activeStudentId = null;
let activeDetailSubjectId = 'all';

function renderStudentsDashboard() {
    const user = getCurrentUser();
    if (!user) return;
    const subFilter = document.getElementById('studentDashSubFilter');
    if (subFilter && subFilter.options.length === 1) {
        TeacherDB.getMySubjects(user.id).forEach(s => {
            const opt = document.createElement('option');
            opt.value = s.id; opt.textContent = s.name;
            subFilter.appendChild(opt);
        });
    }
    const filterSubId = subFilter ? subFilter.value : 'all';
    const students    = TeacherDB.getAllStudents();
    const mySubjects  = TeacherDB.getMySubjects(user.id);
    const grid = document.getElementById('studentsDashGrid');
    if (!grid) return;

    grid.innerHTML = students.map(s => {
        const subs = filterSubId === 'all' ? mySubjects : mySubjects.filter(x => x.id === filterSubId);
        let totalPresent = 0, totalClasses = 0;
        subs.forEach(sub => { const { present, total } = TeacherDB.getAttendancePct(s.id, sub.id); totalPresent += present; totalClasses += total; });
        const pct = totalClasses ? Math.round((totalPresent/totalClasses)*100) : 0;
        const cls = pctClass(pct);
        const colors   = { high:'#28a745', medium:'#ffc107', low:'#dc3545' };
        const bgColors = { high:'#d4edda', medium:'#fff3cd', low:'#f8d7da' };
        return `<div class="student-dash-card" onclick="openStudentDetail('${s.id}')">
            <div class="sdc-avatar" style="background:${bgColors[cls]};color:${colors[cls]};">${s.name.charAt(0).toUpperCase()}</div>
            <div class="sdc-info"><div class="sdc-name">${s.name}</div><div class="sdc-roll">${s.roll || 'N/A'}</div></div>
            <div class="sdc-pct" style="color:${colors[cls]};">${pct}%</div>
            <div style="width:100%;background:#eee;border-radius:20px;height:5px;margin-top:8px;">
                <div style="width:${pct}%;height:5px;border-radius:20px;background:${colors[cls]};"></div>
            </div>
            <div style="font-size:11px;color:#aaa;margin-top:4px;">${totalPresent}/${totalClasses} classes attended</div>
        </div>`;
    }).join('') || '<p style="color:#888;padding:10px;">No students found.</p>';
}

function openStudentDetail(studentId) {
    activeStudentId = studentId;
    activeDetailSubjectId = 'all';
    const student = TeacherDB.getStudentById(studentId);
    if (!student) return;
    document.getElementById('sdmName').textContent = student.name;
    document.getElementById('sdmMeta').textContent = `Roll No: ${student.roll || 'N/A'} · Student`;
    renderStudentDetailContent();
    document.getElementById('studentDetailModal').classList.add('open');
}

function renderStudentDetailContent() {
    const user = getCurrentUser();
    if (!user) return;
    const mySubjects = TeacherDB.getMySubjects(user.id);
    let totalP = 0, totalC = 0;
    mySubjects.forEach(sub => { const { present, total } = TeacherDB.getAttendancePct(activeStudentId, sub.id); totalP += present; totalC += total; });
    const overallPct = totalC ? Math.round((totalP/totalC)*100) : 0;
    const cls = pctClass(overallPct);
    const colors = { high:'#28a745', medium:'#ffc107', low:'#dc3545' };

    document.getElementById('sdmStats').innerHTML = `
        <div style="background:#f8f9fa;border-radius:10px;padding:14px;text-align:center;">
            <div style="font-size:22px;font-weight:700;color:${colors[cls]}">${overallPct}%</div>
            <div style="font-size:11px;color:#888;">Overall</div>
        </div>
        <div style="background:#f8f9fa;border-radius:10px;padding:14px;text-align:center;">
            <div style="font-size:22px;font-weight:700;color:#28a745">${totalP}</div>
            <div style="font-size:11px;color:#888;">Present</div>
        </div>
        <div style="background:#f8f9fa;border-radius:10px;padding:14px;text-align:center;">
            <div style="font-size:22px;font-weight:700;color:#dc3545">${totalC - totalP}</div>
            <div style="font-size:11px;color:#888;">Absent</div>
        </div>
        <div style="background:#f8f9fa;border-radius:10px;padding:14px;text-align:center;">
            <div style="font-size:22px;font-weight:700;color:#4facfe">${totalC}</div>
            <div style="font-size:11px;color:#888;">Total Classes</div>
        </div>`;

    const tabs = document.getElementById('sdmSubjectTabs');
    tabs.innerHTML = `<button class="sdm-tab ${activeDetailSubjectId==='all'?'active':''}" onclick="switchDetailTab('all')">All Subjects</button>` +
        mySubjects.map(s => {
            const { pct } = TeacherDB.getAttendancePct(activeStudentId, s.id);
            return `<button class="sdm-tab ${activeDetailSubjectId===s.id?'active':''}" onclick="switchDetailTab('${s.id}')">${s.name} <span style="font-size:11px;">(${pct}%)</span></button>`;
        }).join('');

    const filteredSubs = activeDetailSubjectId === 'all' ? mySubjects : mySubjects.filter(s => s.id === activeDetailSubjectId);
    const allRecords = DB.load('attendance').filter(a => a.studentId === activeStudentId && filteredSubs.some(s => s.id === a.subjectId))
        .sort((a,b) => b.date.localeCompare(a.date));

    document.getElementById('sdmTableTitle').textContent =
        `${activeDetailSubjectId==='all'?'All Lectures':(TeacherDB.getSubjectById(activeDetailSubjectId)?.name||'')} — Lecture-wise Attendance`;

    const tbody = document.getElementById('sdmTableBody');
    tbody.innerHTML = allRecords.map(r => {
        const sub  = TeacherDB.getSubjectById(r.subjectId);
        const slot = TeacherDB.getSlotForSubjectDay(r.subjectId, new Date(r.date).getDay());
        return `<tr>
            <td>${r.date}</td>
            <td>${sub ? sub.name : 'N/A'}</td>
            <td style="color:#4facfe;font-weight:600;">🕐 ${slot ? `${slot.startTime} – ${slot.endTime}` : '—'}</td>
            <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
        </tr>`;
    }).join('') || '<tr><td colspan="4" style="text-align:center;color:#888;padding:20px;">No records found.</td></tr>';
}

function switchDetailTab(subjectId) { activeDetailSubjectId = subjectId; renderStudentDetailContent(); }
function closeStudentDetail() { document.getElementById('studentDetailModal').classList.remove('open'); activeStudentId = null; }

// ── Boot ──
DB.init();
initTeacherDashboard();
