// ══════════════════════════════════════════
//  ATTENDANCE REPORT - report.js
//  Depends on: db.js, db.student.js, db.teacher.js, db.admin.js, common.js
// ══════════════════════════════════════════

let allRows      = [];   // full flat dataset
let filteredRows = [];   // after filters + search
let sortCol      = 'date';
let sortDir      = 'desc';
let currentPage  = 1;
let perPage      = 25;
let viewRole     = null;
let currentUser  = null;

// ── Init ──
(function init() {
    DB.init();
    currentUser = getCurrentUser();
    if (!currentUser) return;
    viewRole = currentUser.role;

    // Back button
    document.getElementById('backBtn').textContent =
        viewRole === 'student' ? '← Dashboard' : viewRole === 'teacher' ? '← Teacher' : '← Admin';

    // Hide student filter for students
    if (viewRole === 'student') {
        document.getElementById('studentFilterGroup').style.display = 'none';
    }

    populateFilters();
    buildDataset();
    applyFilters();
})();

function goBack() {
    if (viewRole === 'student')      window.location = 'dashboard.html';
    else if (viewRole === 'teacher') window.location = 'teacher.html';
    else                             window.location = 'admin.html';
}

// ── Populate filter dropdowns ──
function populateFilters() {
    // Subjects
    const subSel = document.getElementById('filterSubject');
    let subjects = DB.load('subjects');
    if (viewRole === 'teacher') subjects = subjects.filter(s => s.teacherId === currentUser.id);
    subjects.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = s.name;
        subSel.appendChild(opt);
    });

    // Students
    const stuSel = document.getElementById('filterStudent');
    DB.load('users').filter(u => u.role === 'student').forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = `${s.name} (${s.roll || 'N/A'})`;
        stuSel.appendChild(opt);
    });

    // Default date range: last 30 days
    const today = new Date();
    const from  = new Date(); from.setDate(today.getDate() - 30);
    document.getElementById('filterTo').value   = today.toISOString().split('T')[0];
    document.getElementById('filterFrom').value = from.toISOString().split('T')[0];
}

// ── Build flat dataset ──
function buildDataset() {
    const users    = DB.load('users');
    const subjects = DB.load('subjects');
    const schedule = DB.load('schedule');
    let   records  = DB.load('attendance');

    // Restrict to own data for students
    if (viewRole === 'student') {
        records = records.filter(a => a.studentId === currentUser.id);
    } else if (viewRole === 'teacher') {
        const mySubIds = subjects.filter(s => s.teacherId === currentUser.id).map(s => s.id);
        records = records.filter(a => mySubIds.includes(a.subjectId));
    }

    // Pre-compute per-student per-subject attendance %
    const pctCache = {};
    records.forEach(r => {
        const key = `${r.studentId}_${r.subjectId}`;
        if (!pctCache[key]) {
            const recs    = records.filter(a => a.studentId === r.studentId && a.subjectId === r.subjectId);
            const present = recs.filter(a => a.status === 'PRESENT').length;
            pctCache[key] = recs.length ? Math.round((present / recs.length) * 100) : 0;
        }
    });

    allRows = records.map(r => {
        const student = users.find(u => u.id === r.studentId);
        const subject = subjects.find(s => s.id === r.subjectId);
        const teacher = subject ? users.find(u => u.id === subject.teacherId) : null;
        const pct     = pctCache[`${r.studentId}_${r.subjectId}`] || 0;
        return {
            id:       r.id,
            date:     r.date,
            studentId: r.studentId,
            student:  student ? student.name : 'N/A',
            roll:     student ? (student.roll || 'N/A') : 'N/A',
            subjectId: r.subjectId,
            subject:  subject ? subject.name : 'N/A',
            teacher:  teacher ? teacher.name : 'N/A',
            status:   r.status,
            pct,
        };
    });
}

// ── Apply filters ──
function applyFilters() {
    const from    = document.getElementById('filterFrom').value;
    const to      = document.getElementById('filterTo').value;
    const subId   = document.getElementById('filterSubject').value;
    const stuId   = document.getElementById('filterStudent').value;
    const status  = document.getElementById('filterStatus').value;
    const search  = document.getElementById('searchInput').value.trim().toLowerCase();

    filteredRows = allRows.filter(r => {
        if (from   && r.date < from)                    return false;
        if (to     && r.date > to)                      return false;
        if (subId  !== 'all' && r.subjectId !== subId)  return false;
        if (stuId  !== 'all' && r.studentId !== stuId)  return false;
        if (status !== 'all' && r.status    !== status) return false;
        if (search && !`${r.student} ${r.subject} ${r.roll} ${r.teacher}`.toLowerCase().includes(search)) return false;
        return true;
    });

    sortRows();
    currentPage = 1;
    updateSummary();
    renderTable();
    renderPagination();
}

function resetFilters() {
    const today = new Date();
    const from  = new Date(); from.setDate(today.getDate() - 30);
    document.getElementById('filterFrom').value    = from.toISOString().split('T')[0];
    document.getElementById('filterTo').value      = today.toISOString().split('T')[0];
    document.getElementById('filterSubject').value = 'all';
    document.getElementById('filterStudent').value = 'all';
    document.getElementById('filterStatus').value  = 'all';
    document.getElementById('searchInput').value   = '';
    applyFilters();
}

function onSearch() { applyFilters(); }

// ── Sort ──
function sortBy(col) {
    if (sortCol === col) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
    else { sortCol = col; sortDir = 'asc'; }

    document.querySelectorAll('thead th').forEach(th => {
        th.classList.remove('sorted');
        th.querySelector('.sort-icon').textContent = '↕';
    });
    const th = document.querySelector(`thead th[data-col="${col}"]`);
    if (th) {
        th.classList.add('sorted');
        th.querySelector('.sort-icon').textContent = sortDir === 'asc' ? '↑' : '↓';
    }

    sortRows();
    currentPage = 1;
    renderTable();
    renderPagination();
}

function sortRows() {
    filteredRows.sort((a, b) => {
        let va = a[sortCol] ?? '';
        let vb = b[sortCol] ?? '';
        if (sortCol === 'pct') { va = Number(va); vb = Number(vb); }
        else { va = String(va).toLowerCase(); vb = String(vb).toLowerCase(); }
        if (va < vb) return sortDir === 'asc' ? -1 : 1;
        if (va > vb) return sortDir === 'asc' ?  1 : -1;
        return 0;
    });
}

// ── Summary ──
function updateSummary() {
    const total   = filteredRows.length;
    const present = filteredRows.filter(r => r.status === 'PRESENT').length;
    const absent  = total - present;
    const pct     = total ? Math.round((present / total) * 100) : 0;

    document.getElementById('sumTotal').textContent   = total;
    document.getElementById('sumPresent').textContent = present;
    document.getElementById('sumAbsent').textContent  = absent;
    document.getElementById('sumPct').textContent     = pct + '%';
    document.getElementById('resultCount').textContent = `${total} record${total !== 1 ? 's' : ''}`;
}

// ── Render Table ──
function renderTable() {
    const start = (currentPage - 1) * perPage;
    const end   = start + perPage;
    const page  = filteredRows.slice(start, end);
    const tbody = document.getElementById('reportBody');

    if (!page.length) {
        tbody.innerHTML = `<tr class="empty-row"><td colspan="7">📭 No records match your filters.</td></tr>`;
        return;
    }

    tbody.innerHTML = page.map(r => {
        const pctCls = r.pct >= 75 ? 'pct-green' : r.pct >= 50 ? 'pct-yellow' : 'pct-red';
        const rowCls = r.status === 'ABSENT' ? 'row-absent' : 'row-present';
        return `<tr class="${rowCls}">
            <td>${r.date}</td>
            <td style="font-weight:600;">${r.student}</td>
            <td style="color:#888;font-size:12px;">${r.roll}</td>
            <td>${r.subject}</td>
            <td style="color:#666;">${r.teacher}</td>
            <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
            <td>
                <div class="pct-cell">
                    <div class="pct-bar-wrap"><div class="pct-bar ${pctCls}" style="width:${r.pct}%"></div></div>
                    <span style="font-weight:700;font-size:12px;color:${r.pct>=75?'#16a34a':r.pct>=50?'#d97706':'#dc2626'}">${r.pct}%</span>
                </div>
            </td>
        </tr>`;
    }).join('');
}

// ── Pagination ──
function renderPagination() {
    const total     = filteredRows.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const start     = Math.min((currentPage - 1) * perPage + 1, total);
    const end       = Math.min(currentPage * perPage, total);

    document.getElementById('pageInfo').textContent = total ? `Showing ${start}–${end} of ${total}` : 'No records';

    const btns = document.getElementById('pageBtns');
    btns.innerHTML = '';

    // Prev
    const prev = document.createElement('button');
    prev.className = 'page-btn'; prev.textContent = '‹';
    prev.disabled = currentPage === 1;
    prev.onclick = () => goToPage(currentPage - 1);
    btns.appendChild(prev);

    // Page numbers (show max 7 with ellipsis)
    const pages = getPageRange(currentPage, totalPages);
    pages.forEach(p => {
        if (p === '…') {
            const el = document.createElement('button');
            el.className = 'page-btn'; el.textContent = '…'; el.disabled = true;
            btns.appendChild(el);
        } else {
            const el = document.createElement('button');
            el.className = 'page-btn' + (p === currentPage ? ' active' : '');
            el.textContent = p;
            el.onclick = () => goToPage(p);
            btns.appendChild(el);
        }
    });

    // Next
    const next = document.createElement('button');
    next.className = 'page-btn'; next.textContent = '›';
    next.disabled = currentPage === totalPages;
    next.onclick = () => goToPage(currentPage + 1);
    btns.appendChild(next);
}

function getPageRange(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 4) return [1, 2, 3, 4, 5, '…', total];
    if (current >= total - 3) return [1, '…', total-4, total-3, total-2, total-1, total];
    return [1, '…', current-1, current, current+1, '…', total];
}

function goToPage(p) {
    const totalPages = Math.ceil(filteredRows.length / perPage);
    if (p < 1 || p > totalPages) return;
    currentPage = p;
    renderTable();
    renderPagination();
    document.querySelector('.table-wrap').scrollTop = 0;
}

function onPerPageChange() {
    perPage = parseInt(document.getElementById('perPageSel').value);
    currentPage = 1;
    renderTable();
    renderPagination();
}

// ══════════════════════════════════════════
//  EXPORT
// ══════════════════════════════════════════

// ── CSV Export ──
function exportCSV() {
    if (!filteredRows.length) { toast('No data to export.', 'error'); return; }

    const headers = ['Date', 'Student', 'Roll No', 'Subject', 'Teacher', 'Status', 'Attendance %'];
    const rows    = filteredRows.map(r => [r.date, r.student, r.roll, r.subject, r.teacher, r.status, r.pct + '%']);

    const csv = [headers, ...rows].map(row =>
        row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `attendance_report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast(`Exported ${filteredRows.length} records as CSV.`, 'success');
}

// ── PDF Export (using print with styled iframe) ──
function exportPDF() {
    if (!filteredRows.length) { toast('No data to export.', 'error'); return; }

    const from    = document.getElementById('filterFrom').value || '—';
    const to      = document.getElementById('filterTo').value   || '—';
    const present = filteredRows.filter(r => r.status === 'PRESENT').length;
    const absent  = filteredRows.length - present;
    const pct     = filteredRows.length ? Math.round((present / filteredRows.length) * 100) : 0;

    const rows = filteredRows.map(r => `
        <tr style="border-bottom:1px solid #f0f0f0;">
            <td style="padding:8px 10px;">${r.date}</td>
            <td style="padding:8px 10px;font-weight:600;">${r.student}</td>
            <td style="padding:8px 10px;color:#888;">${r.roll}</td>
            <td style="padding:8px 10px;">${r.subject}</td>
            <td style="padding:8px 10px;">${r.teacher}</td>
            <td style="padding:8px 10px;">
                <span style="padding:2px 8px;border-radius:12px;font-size:11px;font-weight:700;
                    background:${r.status==='PRESENT'?'#dcfce7':'#fee2e2'};
                    color:${r.status==='PRESENT'?'#15803d':'#b91c1c'};">
                    ${r.status}
                </span>
            </td>
            <td style="padding:8px 10px;font-weight:700;color:${r.pct>=75?'#16a34a':r.pct>=50?'#d97706':'#dc2626'};">${r.pct}%</td>
        </tr>`).join('');

    const html = `<!DOCTYPE html><html><head><title>Attendance Report</title>
    <style>
        body { font-family: Arial, sans-serif; padding: 24px; color: #1a1a2e; }
        h1 { font-size: 20px; margin-bottom: 4px; }
        .meta { font-size: 12px; color: #888; margin-bottom: 16px; }
        .summary { display: flex; gap: 20px; margin-bottom: 20px; }
        .sum-box { background: #f8f9ff; border-radius: 8px; padding: 10px 16px; text-align: center; }
        .sum-val { font-size: 20px; font-weight: 800; }
        .sum-lbl { font-size: 10px; color: #888; text-transform: uppercase; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        thead th { background: #f8f9ff; padding: 9px 10px; text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #888; border-bottom: 2px solid #e8ecf4; }
        @media print { body { padding: 0; } }
    </style></head><body>
    <h1>📋 Attendance Report</h1>
    <div class="meta">Generated: ${new Date().toLocaleString()} &nbsp;|&nbsp; Period: ${from} to ${to} &nbsp;|&nbsp; Records: ${filteredRows.length}</div>
    <div class="summary">
        <div class="sum-box"><div class="sum-val" style="color:#2563eb">${filteredRows.length}</div><div class="sum-lbl">Total</div></div>
        <div class="sum-box"><div class="sum-val" style="color:#16a34a">${present}</div><div class="sum-lbl">Present</div></div>
        <div class="sum-box"><div class="sum-val" style="color:#dc2626">${absent}</div><div class="sum-lbl">Absent</div></div>
        <div class="sum-box"><div class="sum-val" style="color:#7c3aed">${pct}%</div><div class="sum-lbl">Attendance %</div></div>
    </div>
    <table><thead><tr>
        <th>Date</th><th>Student</th><th>Roll No</th><th>Subject</th><th>Teacher</th><th>Status</th><th>Att %</th>
    </tr></thead><tbody>${rows}</tbody></table>
    </body></html>`;

    const win = window.open('', '_blank', 'width=900,height=700');
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); }, 500);
    toast('PDF print dialog opened.', 'success');
}

// ── Toast ──
function toast(msg, type = 'info') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'show ' + type;
    setTimeout(() => { t.className = ''; }, 3000);
}
