// ══════════════════════════════════════════
//  ANALYTICS - analytics.js
//  Depends on: db.js, db.admin.js, common.js
// ══════════════════════════════════════════

let weeklyChartInstance = null;
let subjectChartInstance = null;
let currentChartType = 'bar';
let refreshTimer = null;

// ── Init ──
(function init() {
    DB.init();
    const user = getCurrentUser();
    if (!user || user.role !== 'admin') { window.location = 'index.html'; return; }
    document.getElementById('sidebarName').textContent = user.name;
    refreshAll();
    // Auto-refresh every 30 seconds
    refreshTimer = setInterval(refreshAll, 30000);
})();

function refreshAll() {
    renderStatCards();
    renderWeeklyChart(currentChartType);
    renderSubjectDonut();
    renderAlerts();
    renderSubjectSummary();
    renderTodaySummary();
    buildNotifications();
    toast('Data refreshed', 'success');
}

// ── Helpers ──
function pctClass(pct) { return pct >= 75 ? 'high' : pct >= 50 ? 'medium' : 'low'; }

function getWeekDates() {
    const dates = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        dates.push(d.toISOString().split('T')[0]);
    }
    return dates;
}

function getDayLabel(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-IN', { weekday: 'short' });
}

// ── Stat Cards ──
function renderStatCards() {
    const students  = AdminDB.getAllStudents();
    const subjects  = AdminDB.getAllSubjects();
    const today     = new Date().toISOString().split('T')[0];
    const allAtt    = DB.load('attendance');
    const todayAtt  = allAtt.filter(a => a.date === today);
    const pending   = AdminDB.getPendingRequestsCount();

    // Overall attendance %
    const totalPresent = allAtt.filter(a => a.status === 'PRESENT').length;
    const overallPct   = allAtt.length ? Math.round((totalPresent / allAtt.length) * 100) : 0;

    // Today's %
    const todayPresent = todayAtt.filter(a => a.status === 'PRESENT').length;
    const todayPct     = todayAtt.length ? Math.round((todayPresent / todayAtt.length) * 100) : 0;

    // Low attendance count
    const lowCount = students.filter(s => {
        const recs = allAtt.filter(a => a.studentId === s.id);
        const p = recs.filter(a => a.status === 'PRESENT').length;
        return recs.length > 0 && Math.round((p / recs.length) * 100) < 75;
    }).length;

    const cards = [
        { icon: '👨‍🎓', cls: 'ci-blue',   value: students.length,  label: 'Total Students',      sub: `${subjects.length} subjects`,        trend: null },
        { icon: '📅',   cls: 'ci-green',  value: todayPct + '%',   label: "Today's Attendance",  sub: `${todayPresent}/${todayAtt.length} records`, trend: todayPct >= 75 ? 'up' : 'down', trendVal: todayPct + '%' },
        { icon: '📈',   cls: 'ci-purple', value: overallPct + '%', label: 'Overall Attendance',  sub: `${totalPresent}/${allAtt.length} total`,     trend: overallPct >= 75 ? 'up' : 'down', trendVal: overallPct + '%' },
        { icon: '⚠️',   cls: 'ci-red',    value: lowCount,         label: 'Low Attendance',      sub: 'Students below 75%',                 trend: lowCount > 0 ? 'down' : 'up', trendVal: lowCount > 0 ? 'Needs attention' : 'All good' },
        { icon: '📩',   cls: 'ci-orange', value: pending,          label: 'Pending Requests',    sub: 'Awaiting teacher action',            trend: pending > 0 ? 'flat' : 'up', trendVal: pending > 0 ? `${pending} pending` : 'None' },
    ];

    document.getElementById('statsGrid').innerHTML = cards.map(c => `
        <div class="glass-card">
            <div class="card-icon ${c.cls}">${c.icon}</div>
            <div class="card-value">${c.value}</div>
            <div class="card-label">${c.label}</div>
            <div class="card-sub">${c.sub}</div>
            ${c.trend ? `<div class="card-trend trend-${c.trend}">${c.trend === 'up' ? '↑' : c.trend === 'down' ? '↓' : '→'} ${c.trendVal}</div>` : ''}
        </div>
    `).join('');
}

// ── Weekly Chart ──
function renderWeeklyChart(type) {
    currentChartType = type;
    const dates    = getWeekDates();
    const labels   = dates.map(getDayLabel);
    const allAtt   = DB.load('attendance');

    const presentData = dates.map(d => allAtt.filter(a => a.date === d && a.status === 'PRESENT').length);
    const absentData  = dates.map(d => allAtt.filter(a => a.date === d && a.status === 'ABSENT').length);

    const ctx = document.getElementById('weeklyChart').getContext('2d');
    if (weeklyChartInstance) weeklyChartInstance.destroy();

    const commonOpts = {
        responsive: true, maintainAspectRatio: false,
        plugins: {
            legend: { labels: { color: 'rgba(255,255,255,0.6)', font: { size: 12 } } },
            tooltip: {
                backgroundColor: 'rgba(10,10,30,0.9)',
                titleColor: 'white', bodyColor: 'rgba(255,255,255,0.7)',
                borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1,
                padding: 12, cornerRadius: 10,
            }
        },
        scales: {
            x: { ticks: { color: 'rgba(255,255,255,0.45)', font: { size: 11 } }, grid: { color: 'rgba(255,255,255,0.05)' } },
            y: { ticks: { color: 'rgba(255,255,255,0.45)', font: { size: 11 } }, grid: { color: 'rgba(255,255,255,0.05)' }, beginAtZero: true }
        }
    };

    if (type === 'bar') {
        weeklyChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    { label: 'Present', data: presentData, backgroundColor: 'rgba(79,172,254,0.7)', borderRadius: 8, borderSkipped: false },
                    { label: 'Absent',  data: absentData,  backgroundColor: 'rgba(239,68,68,0.6)',  borderRadius: 8, borderSkipped: false },
                ]
            },
            options: { ...commonOpts, interaction: { mode: 'index', intersect: false } }
        });
    } else {
        weeklyChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Present', data: presentData,
                        borderColor: '#4facfe', backgroundColor: 'rgba(79,172,254,0.1)',
                        tension: 0.4, fill: true, pointBackgroundColor: '#4facfe',
                        pointRadius: 5, pointHoverRadius: 8,
                    },
                    {
                        label: 'Absent', data: absentData,
                        borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.08)',
                        tension: 0.4, fill: true, pointBackgroundColor: '#ef4444',
                        pointRadius: 5, pointHoverRadius: 8,
                    }
                ]
            },
            options: { ...commonOpts, interaction: { mode: 'index', intersect: false } }
        });
    }
}

function switchChart(type, el) {
    document.querySelectorAll('.chart-tab').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
    renderWeeklyChart(type);
}

// ── Subject Donut ──
function renderSubjectDonut() {
    const subjects = AdminDB.getAllSubjects();
    const students = AdminDB.getAllStudents();
    const allAtt   = DB.load('attendance');

    const labels = subjects.map(s => s.name);
    const data   = subjects.map(sub => {
        const recs    = allAtt.filter(a => a.subjectId === sub.id);
        const present = recs.filter(a => a.status === 'PRESENT').length;
        return recs.length ? Math.round((present / recs.length) * 100) : 0;
    });

    const colors = ['rgba(79,172,254,0.8)', 'rgba(168,85,247,0.8)', 'rgba(34,197,94,0.8)', 'rgba(251,146,60,0.8)', 'rgba(239,68,68,0.8)'];

    const ctx = document.getElementById('subjectChart').getContext('2d');
    if (subjectChartInstance) subjectChartInstance.destroy();

    subjectChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data,
                backgroundColor: colors,
                borderColor: 'rgba(255,255,255,0.05)',
                borderWidth: 2,
                hoverOffset: 10,
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: { position: 'bottom', labels: { color: 'rgba(255,255,255,0.55)', font: { size: 11 }, padding: 14 } },
                tooltip: {
                    backgroundColor: 'rgba(10,10,30,0.9)',
                    titleColor: 'white', bodyColor: 'rgba(255,255,255,0.7)',
                    borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1,
                    padding: 12, cornerRadius: 10,
                    callbacks: { label: ctx => ` ${ctx.label}: ${ctx.parsed}% avg attendance` }
                }
            }
        }
    });
}

// ── Low Attendance Alerts ──
function renderAlerts() {
    const students = AdminDB.getAllStudents();
    const allAtt   = DB.load('attendance');
    const subjects = AdminDB.getAllSubjects();

    const alerts = [];
    students.forEach(s => {
        subjects.forEach(sub => {
            const recs    = allAtt.filter(a => a.studentId === s.id && a.subjectId === sub.id);
            const present = recs.filter(a => a.status === 'PRESENT').length;
            const pct     = recs.length ? Math.round((present / recs.length) * 100) : null;
            if (pct !== null && pct < 75) {
                alerts.push({ student: s, subject: sub, pct, present, total: recs.length });
            }
        });
    });

    alerts.sort((a, b) => a.pct - b.pct);

    const container = document.getElementById('alertsList');
    if (!alerts.length) {
        container.innerHTML = `<div class="no-alerts">✅ All students have attendance above 75%</div>`;
        return;
    }

    container.innerHTML = alerts.map(a => `
        <div class="alert-card">
            <div class="alert-avatar">${a.student.name.charAt(0)}</div>
            <div class="alert-info">
                <div class="alert-name">${a.student.name} <span style="font-size:11px;color:rgba(255,255,255,0.35);">${a.student.roll || ''}</span></div>
                <div class="alert-detail">${a.subject.name} &nbsp;·&nbsp; ${a.present}/${a.total} classes attended</div>
                <div class="alert-bar-wrap"><div class="alert-bar" style="width:${a.pct}%"></div></div>
            </div>
            <div class="alert-pct">${a.pct}%</div>
        </div>
    `).join('');
}

// ── Subject Summary Table ──
function renderSubjectSummary() {
    const subjects = AdminDB.getAllSubjects();
    const students = AdminDB.getAllStudents();
    const allAtt   = DB.load('attendance');
    const tbody    = document.getElementById('subjectSummaryBody');
    if (!tbody) return;

    tbody.innerHTML = subjects.map(sub => {
        const teacher = AdminDB.getUserById(sub.teacherId);
        const pcts    = students.map(s => {
            const recs    = allAtt.filter(a => a.studentId === s.id && a.subjectId === sub.id);
            const present = recs.filter(a => a.status === 'PRESENT').length;
            return recs.length ? Math.round((present / recs.length) * 100) : 0;
        });
        const avg = pcts.length ? Math.round(pcts.reduce((a,b) => a+b, 0) / pcts.length) : 0;
        const cls = pctClass(avg);
        return `<tr>
            <td style="font-weight:600;color:white;">${sub.name}</td>
            <td>${teacher ? teacher.name : 'N/A'}</td>
            <td style="font-weight:700;color:${cls==='high'?'#22c55e':cls==='medium'?'#fb923c':'#ef4444'}">${avg}%</td>
            <td>
                <div class="mini-bar-wrap"><div class="mini-bar mb-${cls}" style="width:${avg}%"></div></div>
            </td>
        </tr>`;
    }).join('') || '<tr><td colspan="4" style="text-align:center;color:rgba(255,255,255,0.3);padding:20px;">No data.</td></tr>';
}

// ── Today's Summary ──
function renderTodaySummary() {
    const today    = new Date().toISOString().split('T')[0];
    const allAtt   = DB.load('attendance').filter(a => a.date === today);
    const students = AdminDB.getAllStudents();
    const schedule = DB.load('schedule').filter(s => s.day === new Date().getDay());
    const subjects = AdminDB.getAllSubjects();
    const container = document.getElementById('todaySummaryCards');
    if (!container) return;

    if (!schedule.length) {
        container.innerHTML = `<div style="text-align:center;padding:32px;color:rgba(255,255,255,0.3);font-size:13px;">No lectures scheduled today.</div>`;
        return;
    }

    container.innerHTML = schedule.sort((a,b) => a.startTime.localeCompare(b.startTime)).map(slot => {
        const sub     = subjects.find(s => s.id === slot.subjectId);
        const recs    = allAtt.filter(a => a.subjectId === slot.subjectId);
        const present = recs.filter(a => a.status === 'PRESENT').length;
        const total   = students.length;
        const absent  = total - present;
        const pct     = total ? Math.round((present / total) * 100) : 0;
        const cls     = pctClass(pct);
        const colors  = { high:'#22c55e', medium:'#fb923c', low:'#ef4444' };

        return `<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:14px 16px;margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <div>
                    <div style="font-size:13px;font-weight:700;color:white;">${sub ? sub.name : 'N/A'}</div>
                    <div style="font-size:11px;color:rgba(255,255,255,0.35);">🕐 ${slot.startTime} – ${slot.endTime}</div>
                </div>
                <div style="font-size:20px;font-weight:800;color:${colors[cls]}">${pct}%</div>
            </div>
            <div style="display:flex;gap:12px;font-size:12px;margin-bottom:8px;">
                <span style="color:#22c55e;">✅ ${present} present</span>
                <span style="color:#ef4444;">❌ ${absent} absent</span>
                <span style="color:rgba(255,255,255,0.35);">/ ${total} total</span>
            </div>
            <div style="background:rgba(255,255,255,0.07);border-radius:20px;height:5px;">
                <div style="width:${pct}%;height:5px;border-radius:20px;background:${colors[cls]};transition:width 0.5s;"></div>
            </div>
        </div>`;
    }).join('');
}

// ── Notifications ──
function buildNotifications() {
    const students = AdminDB.getAllStudents();
    const allAtt   = DB.load('attendance');
    const subjects = AdminDB.getAllSubjects();
    const pending  = AdminDB.getPendingRequestsCount();
    const notifs   = [];

    // Low attendance alerts
    students.forEach(s => {
        subjects.forEach(sub => {
            const recs    = allAtt.filter(a => a.studentId === s.id && a.subjectId === sub.id);
            const present = recs.filter(a => a.status === 'PRESENT').length;
            const pct     = recs.length ? Math.round((present / recs.length) * 100) : null;
            if (pct !== null && pct < 75) {
                notifs.push({ icon: '⚠️', text: `${s.name} has ${pct}% in ${sub.name}`, time: 'Low attendance' });
            }
        });
    });

    // Pending requests
    if (pending > 0) {
        notifs.push({ icon: '📩', text: `${pending} attendance request${pending > 1 ? 's' : ''} pending approval`, time: 'Action required' });
    }

    const badge = document.getElementById('notifBadge');
    const list  = document.getElementById('notifList');
    badge.textContent = notifs.length;
    badge.style.display = notifs.length ? 'flex' : 'none';

    list.innerHTML = notifs.length
        ? notifs.slice(0, 8).map(n => `
            <div class="notif-item">
                <div class="ni-icon">${n.icon}</div>
                <div class="ni-text">
                    ${n.text}
                    <div class="ni-time">${n.time}</div>
                </div>
            </div>`).join('')
        : `<div class="notif-empty">🎉 No alerts right now</div>`;
}

function toggleNotifications() {
    document.getElementById('notifDropdown').classList.toggle('open');
}

// Close dropdown when clicking outside
document.addEventListener('click', e => {
    const btn = document.getElementById('notifBtn');
    const dd  = document.getElementById('notifDropdown');
    if (btn && !btn.contains(e.target) && dd && !dd.contains(e.target)) {
        dd.classList.remove('open');
    }
});

function toast(msg, type = 'info') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'show ' + type;
    setTimeout(() => { t.className = ''; }, 2500);
}
