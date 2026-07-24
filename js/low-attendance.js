// ══════════════════════════════════════════
//  LOW ATTENDANCE ALERTS - low-attendance.js
//  Depends on: db.js, db.student.js, db.teacher.js, db.admin.js, common.js
// ══════════════════════════════════════════

let allAlerts    = [];   // { student, subject, pct, present, total, needed, severity }
let sevFilter    = 'all';
let notifLog     = [];   // { icon, text, time }
let viewRole     = null;
let currentUser  = null;

// ── Init ──
(function init() {
    DB.init();
    currentUser = getCurrentUser();
    if (!currentUser) return;
    viewRole = currentUser.role;
    document.getElementById('backBtn').textContent =
        viewRole === 'student' ? '← Dashboard' : viewRole === 'teacher' ? '← Teacher' : '← Admin';
    populateSubjectFilter();
    buildAlerts();
    renderAlerts();
})();

function goBack() {
    if (viewRole === 'student')      window.location = 'dashboard.html';
    else if (viewRole === 'teacher') window.location = 'teacher.html';
    else                             window.location = 'admin.html';
}

// ── Populate subject filter ──
function populateSubjectFilter() {
    const sel = document.getElementById('subjectFilter');
    let subjects = DB.load('subjects');
    if (viewRole === 'teacher') subjects = subjects.filter(s => s.teacherId === currentUser.id);
    subjects.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = s.name;
        sel.appendChild(opt);
    });
}

// ── Build alert dataset ──
function buildAlerts() {
    allAlerts = [];
    const students = DB.load('users').filter(u => u.role === 'student');
    let   subjects = DB.load('subjects');
    const allRecs  = DB.load('attendance');

    if (viewRole === 'teacher') subjects = subjects.filter(s => s.teacherId === currentUser.id);
    if (viewRole === 'student') {
        // Student sees only their own alerts
        const s = currentUser;
        subjects.forEach(sub => {
            const recs    = allRecs.filter(a => a.studentId === s.id && a.subjectId === sub.id);
            const present = recs.filter(a => a.status === 'PRESENT').length;
            const total   = recs.length;
            const pct     = total ? Math.round((present / total) * 100) : 0;
            if (pct < 75 && total > 0) {
                const needed   = Math.ceil((0.75 * total - present) / 0.25);
                const severity = pct < 50 ? 'critical' : 'low';
                allAlerts.push({ student: s, subject: sub, pct, present, total, needed, severity });
            }
        });
        return;
    }

    students.forEach(s => {
        subjects.forEach(sub => {
            const recs    = allRecs.filter(a => a.studentId === s.id && a.subjectId === sub.id);
            const present = recs.filter(a => a.status === 'PRESENT').length;
            const total   = recs.length;
            const pct     = total ? Math.round((present / total) * 100) : 0;
            if (pct < 75 && total > 0) {
                const needed   = Math.ceil((0.75 * total - present) / 0.25);
                const severity = pct < 50 ? 'critical' : 'low';
                allAlerts.push({ student: s, subject: sub, pct, present, total, needed, severity });
            }
        });
    });
}

// ── Render alerts ──
function renderAlerts() {
    const search    = document.getElementById('searchInput').value.trim().toLowerCase();
    const subFilter = document.getElementById('subjectFilter').value;
    const sortVal   = document.getElementById('sortFilter').value;

    let filtered = allAlerts.filter(a => {
        if (sevFilter !== 'all' && a.severity !== sevFilter) return false;
        if (subFilter !== 'all' && a.subject.id !== subFilter) return false;
        if (search && !`${a.student.name} ${a.subject.name}`.toLowerCase().includes(search)) return false;
        return true;
    });

    // Sort
    if (sortVal === 'pct-asc')      filtered.sort((a,b) => a.pct - b.pct);
    else if (sortVal === 'pct-desc') filtered.sort((a,b) => b.pct - a.pct);
    else if (sortVal === 'name-asc') filtered.sort((a,b) => a.student.name.localeCompare(b.student.name));
    else if (sortVal === 'needed-desc') filtered.sort((a,b) => b.needed - a.needed);

    // Update hero stats
    const critical = allAlerts.filter(a => a.severity === 'critical').length;
    const low      = allAlerts.filter(a => a.severity === 'low').length;
    document.getElementById('hsCritical').textContent = critical;
    document.getElementById('hsLow').textContent      = low;
    document.getElementById('hsTotal').textContent    = allAlerts.length;
    document.getElementById('bulkCount').textContent  = allAlerts.length;

    const grid = document.getElementById('alertsGrid');

    if (!filtered.length) {
        grid.innerHTML = `
            <div class="empty-state" style="grid-column:1/-1;">
                <div class="es-icon">✅</div>
                <h3>No Low Attendance Alerts</h3>
                <p>${search || subFilter !== 'all' || sevFilter !== 'all'
                    ? 'No results match your current filters.'
                    : 'All students have attendance above 75%. Great work!'}</p>
            </div>`;
        return;
    }

    // Group by student for card display
    const byStudent = {};
    filtered.forEach(a => {
        const key = a.student.id;
        if (!byStudent[key]) byStudent[key] = { student: a.student, subjects: [], worstPct: 100, severity: 'low' };
        byStudent[key].subjects.push(a);
        if (a.pct < byStudent[key].worstPct) { byStudent[key].worstPct = a.pct; byStudent[key].severity = a.severity; }
    });

    grid.innerHTML = Object.values(byStudent).map((group, idx) => {
        const { student, subjects, worstPct, severity } = group;
        const avatarCls = severity === 'critical' ? 'avatar-critical' : 'avatar-low';
        const badgeCls  = severity === 'critical' ? 'wb-critical' : 'wb-low';
        const badgeTxt  = severity === 'critical' ? '🚨 Critical' : '⚠️ Low';
        const stripCls  = severity;
        const totalNeeded = subjects.reduce((s, a) => s + a.needed, 0);
        const notified  = notifLog.some(l => l.studentId === student.id);

        const subjectRows = subjects.map(a => {
            const pbCls  = a.severity === 'critical' ? 'pb-critical' : 'pb-low';
            const pctCls = a.severity === 'critical' ? 'pct-critical' : 'pct-low';
            return `<div class="subject-row">
                <div class="subj-name" title="${a.subject.name}">${a.subject.name}</div>
                <div class="prog-wrap">
                    <div class="prog-bar ${pbCls}" data-target="${a.pct}" style="width:0%"></div>
                </div>
                <div class="subj-pct ${pctCls}">${a.pct}%</div>
            </div>`;
        }).join('');

        return `<div class="alert-card ${severity}" style="animation-delay:${idx * 0.05}s">
            <div class="card-strip ${stripCls}"></div>
            <div class="card-body">
                <div class="student-row">
                    <div class="student-avatar ${avatarCls}">${student.name.charAt(0).toUpperCase()}</div>
                    <div>
                        <div class="student-name">${student.name}</div>
                        <div class="student-meta">Roll: ${student.roll || 'N/A'} &nbsp;·&nbsp; ${subjects.length} subject${subjects.length > 1 ? 's' : ''} affected</div>
                    </div>
                    <span class="warn-badge ${badgeCls}">${badgeTxt}</span>
                </div>

                <div class="subject-rows">${subjectRows}</div>

                <div class="needed-info">
                    📚 Needs <strong>${totalNeeded} more class${totalNeeded > 1 ? 'es' : ''}</strong> across affected subjects to reach 75%
                </div>

                <div class="card-actions">
                    <button class="btn btn-red btn-sm" onclick="notifyStudent('${student.id}','${student.name}')">
                        📧 Notify Student
                    </button>
                    <button class="btn btn-ghost btn-sm" onclick="viewStudentAnalytics('${student.id}')">
                        📊 View Analytics
                    </button>
                    ${notified ? `<span class="notif-sent">✅ Notified</span>` : ''}
                </div>
            </div>
        </div>`;
    }).join('');

    // Animate progress bars
    setTimeout(() => {
        document.querySelectorAll('.prog-bar[data-target]').forEach(el => {
            el.style.width = el.dataset.target + '%';
        });
    }, 80);
}

// ── Severity tab filter ──
function setSevFilter(val, el) {
    sevFilter = val;
    document.querySelectorAll('.sev-tab').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
    renderAlerts();
}

// ── Refresh ──
function refreshAlerts() {
    buildAlerts();
    renderAlerts();
    toast('Alerts refreshed.', 'info');
}

// ── Notify single student ──
function notifyStudent(studentId, studentName) {
    // Simulate sending notification (future: real email/push)
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    notifLog.unshift({
        studentId,
        icon: '📧',
        text: `Attendance warning sent to <strong>${studentName}</strong> — attendance below 75%.`,
        time: timeStr
    });

    renderNotifLog();
    renderAlerts(); // re-render to show "Notified" badge
    toast(`Notification sent to ${studentName}.`, 'success');
}

// ── Notify all ──
function notifyAll() {
    const students = [...new Set(allAlerts.map(a => a.student.id))];
    if (!students.length) { toast('No students to notify.', 'error'); return; }

    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    students.forEach(id => {
        const student = allAlerts.find(a => a.student.id === id)?.student;
        if (!student) return;
        if (!notifLog.some(l => l.studentId === id)) {
            notifLog.unshift({
                studentId: id,
                icon: '📧',
                text: `Attendance warning sent to <strong>${student.name}</strong> — attendance below 75%.`,
                time: timeStr
            });
        }
    });

    notifLog.unshift({
        studentId: null,
        icon: '🔔',
        text: `<strong>Bulk notification</strong> sent to ${students.length} student${students.length > 1 ? 's' : ''} with low attendance.`,
        time: timeStr
    });

    renderNotifLog();
    renderAlerts();
    toast(`Notifications sent to ${students.length} students.`, 'success');
}

// ── Render notification log ──
function renderNotifLog() {
    const container = document.getElementById('notifLog');
    if (!notifLog.length) {
        container.innerHTML = '<div class="log-empty">No notifications sent yet.</div>';
        return;
    }
    container.innerHTML = notifLog.slice(0, 10).map(l => `
        <div class="log-item">
            <div class="log-icon">${l.icon}</div>
            <div class="log-text">${l.text}</div>
            <div class="log-time">${l.time}</div>
        </div>`).join('');
}

// ── View student analytics ──
function viewStudentAnalytics(studentId) {
    sessionStorage.setItem('analyticsStudentId', studentId);
    window.location = 'student-analytics.html';
}

// ── Export CSV ──
function exportAlerts() {
    if (!allAlerts.length) { toast('No alerts to export.', 'error'); return; }

    const headers = ['Student', 'Roll No', 'Subject', 'Present', 'Total', 'Attendance %', 'Classes Needed', 'Severity'];
    const rows    = allAlerts.map(a => [
        a.student.name, a.student.roll || 'N/A', a.subject.name,
        a.present, a.total, a.pct + '%', a.needed, a.severity.toUpperCase()
    ]);

    const csv = [headers, ...rows].map(row =>
        row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `low_attendance_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast(`Exported ${allAlerts.length} alerts as CSV.`, 'success');
}

// ── Toast ──
function toast(msg, type = 'info') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'show ' + type;
    setTimeout(() => { t.className = ''; }, 3000);
}
