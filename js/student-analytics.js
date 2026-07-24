// ══════════════════════════════════════════
//  STUDENT ANALYTICS - student-analytics.js
//  Works for both student (self) and teacher/admin (pick any student)
//  Depends on: db.js, db.student.js, db.teacher.js, db.admin.js, common.js
// ══════════════════════════════════════════

let ringChartInst    = null;
let monthlyChartInst = null;
let radarChartInst   = null;
let viewRole         = null;   // 'student' | 'teacher' | 'admin'

// ── Init ──
(function init() {
    DB.init();
    const user = getCurrentUser();
    if (!user) return;
    viewRole = user.role;

    document.getElementById('backBtn').textContent =
        user.role === 'student' ? '← Dashboard' : '← Back';

    if (user.role === 'student') {
        // Student sees only their own data
        document.getElementById('selectorBar').style.display = 'none';
        document.getElementById('emptyState').style.display  = 'none';
        renderAnalytics(user.id);
    } else {
        // Teacher / Admin — show student picker
        document.getElementById('selectorBar').style.display = 'flex';
        populateStudentSelector();
    }
})();

function goBack() {
    if (viewRole === 'student')      window.location = 'dashboard.html';
    else if (viewRole === 'teacher') window.location = 'teacher.html';
    else                             window.location = 'admin.html';
}

// ── Populate student dropdown ──
function populateStudentSelector() {
    const sel      = document.getElementById('studentSelect');
    const students = DB.load('users').filter(u => u.role === 'student');
    students.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = `${s.name} (${s.roll || 'N/A'})`;
        sel.appendChild(opt);
    });
}

function loadStudent() {
    const id = document.getElementById('studentSelect').value;
    if (!id) { toast('Please select a student.', 'error'); return; }
    renderAnalytics(id);
}

// ── Color helper ──
function colorClass(pct) { return pct >= 75 ? 'green' : pct >= 50 ? 'yellow' : 'red'; }
function colorHex(pct)   { return pct >= 75 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444'; }
function badgeClass(pct) { return pct >= 75 ? 'badge-good' : pct >= 50 ? 'badge-low' : 'badge-critical'; }
function badgeLabel(pct) { return pct >= 75 ? '✅ Good' : pct >= 50 ? '⚠️ Low' : '🚨 Critical'; }

// ══════════════════════════════════════════
//  MAIN RENDER
// ══════════════════════════════════════════
function renderAnalytics(studentId) {
    const student  = DB.getUserById(studentId);
    if (!student) { toast('Student not found.', 'error'); return; }

    const subjects = DB.load('subjects');
    const allRecs  = DB.load('attendance').filter(a => a.studentId === studentId);

    document.getElementById('emptyState').style.display  = 'none';
    document.getElementById('mainContent').style.display = 'block';

    renderProfile(student, allRecs, subjects);
    renderOverallRing(allRecs);
    renderStatusBoxes(student, allRecs, subjects);
    renderSubjectCards(studentId, subjects, allRecs);
    renderMonthlyChart(allRecs);
    renderRadarChart(studentId, subjects);
    renderMonthlyTable(allRecs);

    // Animate progress bars after a tick
    setTimeout(animateProgressBars, 100);
}

// ── Profile Card ──
function renderProfile(student, allRecs, subjects) {
    const present    = allRecs.filter(a => a.status === 'PRESENT').length;
    const total      = allRecs.length;
    const overallPct = total ? Math.round((present / total) * 100) : 0;
    const cls        = colorClass(overallPct);
    const colors     = { green: ['#d1fae5','#065f46'], yellow: ['#fef3c7','#92400e'], red: ['#fee2e2','#991b1b'] };
    const [bg, fg]   = colors[cls];

    document.getElementById('profileAvatar').style.background = bg;
    document.getElementById('profileAvatar').style.color      = fg;
    document.getElementById('profileAvatar').textContent      = student.name.charAt(0).toUpperCase();

    document.getElementById('profileName').textContent = student.name;
    document.getElementById('profileMeta').innerHTML   = `
        <span>🎓 Roll: ${student.roll || 'N/A'}</span>
        <span>📚 ${subjects.length} Subjects</span>
        <span>📋 ${total} Total Classes</span>
    `;

    document.getElementById('profileStats').innerHTML = `
        <div class="ps-item">
            <div class="ps-val" style="color:${colorHex(overallPct)}">${overallPct}%</div>
            <div class="ps-lbl">Overall</div>
        </div>
        <div class="ps-item">
            <div class="ps-val" style="color:#22c55e">${present}</div>
            <div class="ps-lbl">Present</div>
        </div>
        <div class="ps-item">
            <div class="ps-val" style="color:#ef4444">${total - present}</div>
            <div class="ps-lbl">Absent</div>
        </div>
        <div class="ps-item">
            <div class="ps-val" style="color:#4facfe">${subjects.length}</div>
            <div class="ps-lbl">Subjects</div>
        </div>
    `;
}

// ── Overall Doughnut Ring ──
function renderOverallRing(allRecs) {
    const present = allRecs.filter(a => a.status === 'PRESENT').length;
    const absent  = allRecs.length - present;
    const pct     = allRecs.length ? Math.round((present / allRecs.length) * 100) : 0;

    document.getElementById('ringPct').textContent      = pct + '%';
    document.getElementById('ringPct').style.color      = colorHex(pct);

    const ctx = document.getElementById('ringChart').getContext('2d');
    if (ringChartInst) ringChartInst.destroy();

    ringChartInst = new Chart(ctx, {
        type: 'doughnut',
        data: {
            datasets: [{
                data: [present, absent || 1],
                backgroundColor: [colorHex(pct), '#f0f4ff'],
                borderWidth: 0,
                hoverOffset: 6,
            }]
        },
        options: {
            responsive: false, cutout: '72%',
            plugins: { legend: { display: false }, tooltip: { enabled: false } },
            animation: { animateRotate: true, duration: 1000 }
        }
    });
}

// ── Status Boxes ──
function renderStatusBoxes(student, allRecs, subjects) {
    const present = allRecs.filter(a => a.status === 'PRESENT').length;
    const total   = allRecs.length;
    const pct     = total ? Math.round((present / total) * 100) : 0;

    document.getElementById('sbPresent').textContent  = present;
    document.getElementById('sbAbsent').textContent   = total - present;
    document.getElementById('sbTotal').textContent    = total;
    document.getElementById('sbSubjects').textContent = subjects.length;

    const warn = document.getElementById('shortageWarn');
    if (pct < 75 && total > 0) {
        const needed = Math.ceil((0.75 * total - present) / 0.25);
        warn.innerHTML = `⚠️ Attendance is <strong>${pct}%</strong>. Need <strong>${needed} more consecutive class${needed > 1 ? 'es' : ''}</strong> to reach 75%.`;
        warn.classList.add('show');
    } else {
        warn.classList.remove('show');
    }
}

// ── Subject Cards ──
function renderSubjectCards(studentId, subjects, allRecs) {
    const grid = document.getElementById('subjectsGrid');
    grid.innerHTML = subjects.map((sub, i) => {
        const recs    = allRecs.filter(a => a.subjectId === sub.id);
        const present = recs.filter(a => a.status === 'PRESENT').length;
        const absent  = recs.length - present;
        const total   = recs.length;
        const pct     = total ? Math.round((present / total) * 100) : 0;
        const cls     = colorClass(pct);
        const teacher = DB.getUserById(sub.teacherId);

        return `<div class="subject-card ${cls}" style="animation-delay:${i * 0.07}s">
            <div class="sc-header">
                <div>
                    <div class="sc-name">${sub.name}</div>
                    <div class="sc-teacher">👨‍🏫 ${teacher ? teacher.name : 'N/A'}</div>
                </div>
                <div class="sc-pct">${pct}%</div>
            </div>
            <div class="prog-wrap">
                <div class="prog-bar ${cls}" id="prog-${sub.id}" style="width:0%"></div>
            </div>
            <div class="sc-stats">
                <span class="present">✅ ${present} present</span>
                <span class="absent">❌ ${absent} absent</span>
                <span>${total} total</span>
            </div>
            <span class="sc-badge ${badgeClass(pct)}">${badgeLabel(pct)}</span>
        </div>`;
    }).join('') || '<p style="color:#aaa;padding:10px;">No subjects found.</p>';

    // Store target widths for animation
    subjects.forEach(sub => {
        const recs  = allRecs.filter(a => a.subjectId === sub.id);
        const pres  = recs.filter(a => a.status === 'PRESENT').length;
        const pct   = recs.length ? Math.round((pres / recs.length) * 100) : 0;
        const el    = document.getElementById('prog-' + sub.id);
        if (el) el.dataset.target = pct;
    });
}

function animateProgressBars() {
    document.querySelectorAll('.prog-bar[data-target]').forEach(el => {
        el.style.width = el.dataset.target + '%';
    });
}

// ── Monthly Bar Chart ──
function renderMonthlyChart(allRecs) {
    const monthMap = {};
    allRecs.forEach(a => {
        const m = a.date.slice(0, 7);
        if (!monthMap[m]) monthMap[m] = { present: 0, absent: 0 };
        if (a.status === 'PRESENT') monthMap[m].present++; else monthMap[m].absent++;
    });

    const months  = Object.keys(monthMap).sort();
    const labels  = months.map(m => { const [y, mo] = m.split('-'); return new Date(y, mo-1).toLocaleString('default', { month: 'short', year: '2-digit' }); });
    const present = months.map(m => monthMap[m].present);
    const absent  = months.map(m => monthMap[m].absent);

    const ctx = document.getElementById('monthlyChart').getContext('2d');
    if (monthlyChartInst) monthlyChartInst.destroy();

    monthlyChartInst = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                { label: 'Present', data: present, backgroundColor: 'rgba(34,197,94,0.75)', borderRadius: 6, borderSkipped: false },
                { label: 'Absent',  data: absent,  backgroundColor: 'rgba(239,68,68,0.65)', borderRadius: 6, borderSkipped: false },
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { labels: { font: { size: 12 }, color: '#555' } },
                tooltip: { backgroundColor: '#1a1a2e', titleColor: 'white', bodyColor: '#ccc', padding: 12, cornerRadius: 10 }
            },
            scales: {
                x: { ticks: { color: '#888', font: { size: 11 } }, grid: { display: false } },
                y: { ticks: { color: '#888', font: { size: 11 } }, grid: { color: '#f0f4ff' }, beginAtZero: true }
            }
        }
    });
}

// ── Subject Radar Chart ──
function renderRadarChart(studentId, subjects) {
    const allRecs = DB.load('attendance').filter(a => a.studentId === studentId);
    const labels  = subjects.map(s => s.name.length > 12 ? s.name.slice(0, 12) + '…' : s.name);
    const data    = subjects.map(sub => {
        const recs    = allRecs.filter(a => a.subjectId === sub.id);
        const present = recs.filter(a => a.status === 'PRESENT').length;
        return recs.length ? Math.round((present / recs.length) * 100) : 0;
    });

    const ctx = document.getElementById('radarChart').getContext('2d');
    if (radarChartInst) radarChartInst.destroy();

    radarChartInst = new Chart(ctx, {
        type: 'radar',
        data: {
            labels,
            datasets: [{
                label: 'Attendance %',
                data,
                backgroundColor: 'rgba(79,172,254,0.15)',
                borderColor: '#4facfe',
                pointBackgroundColor: data.map(v => colorHex(v)),
                pointRadius: 5,
                pointHoverRadius: 7,
                borderWidth: 2,
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { backgroundColor: '#1a1a2e', titleColor: 'white', bodyColor: '#ccc', padding: 12, cornerRadius: 10,
                    callbacks: { label: ctx => ` ${ctx.parsed.r}%` }
                }
            },
            scales: {
                r: {
                    min: 0, max: 100,
                    ticks: { stepSize: 25, color: '#aaa', font: { size: 10 }, backdropColor: 'transparent' },
                    grid: { color: '#e8ecf4' },
                    pointLabels: { color: '#555', font: { size: 11 } },
                    angleLines: { color: '#e8ecf4' }
                }
            }
        }
    });
}

// ── Monthly Trend Table ──
function renderMonthlyTable(allRecs) {
    const monthMap = {};
    allRecs.forEach(a => {
        const m = a.date.slice(0, 7);
        if (!monthMap[m]) monthMap[m] = { present: 0, absent: 0 };
        if (a.status === 'PRESENT') monthMap[m].present++; else monthMap[m].absent++;
    });

    const tbody = document.getElementById('monthlyTableBody');
    const months = Object.keys(monthMap).sort().reverse();

    tbody.innerHTML = months.map(m => {
        const { present, absent } = monthMap[m];
        const total = present + absent;
        const pct   = total ? Math.round((present / total) * 100) : 0;
        const cls   = colorClass(pct);
        const [y, mo] = m.split('-');
        const label = new Date(y, mo-1).toLocaleString('default', { month: 'long', year: 'numeric' });

        return `<tr>
            <td style="font-weight:600;">${label}</td>
            <td style="color:#16a34a;font-weight:700;">${present}</td>
            <td style="color:#dc2626;font-weight:700;">${absent}</td>
            <td>${total}</td>
            <td>
                <div style="display:flex;align-items:center;gap:10px;">
                    <div style="background:#f0f4ff;border-radius:20px;height:7px;width:100px;overflow:hidden;">
                        <div style="width:${pct}%;height:7px;border-radius:20px;background:${colorHex(pct)};transition:width 0.8s;"></div>
                    </div>
                    <span style="font-weight:700;color:${colorHex(pct)};min-width:36px;">${pct}%</span>
                </div>
            </td>
            <td>
                <div class="ind ${cls}">
                    <div class="ind-dot"></div>
                    ${cls === 'green' ? 'Good' : cls === 'yellow' ? 'Low' : 'Critical'}
                </div>
            </td>
        </tr>`;
    }).join('') || '<tr><td colspan="6" style="text-align:center;color:#aaa;padding:24px;">No attendance data yet.</td></tr>';
}

// ── Toast ──
function toast(msg, type = 'info') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'show ' + type;
    setTimeout(() => { t.className = ''; }, 3000);
}
