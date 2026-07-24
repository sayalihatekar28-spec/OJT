// ══════════════════════════════════════════
//  ADMIN - admin.js
//  Depends on: db.js, db.admin.js, common.js
// ══════════════════════════════════════════

const ADMIN_TITLES = {
    overview: 'Overview', students: 'Manage Students', teachers: 'Manage Teachers',
    subjects: 'Manage Subjects', 'schedule-admin': 'Schedule', reports: 'Reports'
};

function showPage(name) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const page = document.getElementById('page-' + name);
    if (page) page.classList.add('active');
    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.textContent = ADMIN_TITLES[name] || name;
    if (window.event && window.event.currentTarget) window.event.currentTarget.classList.add('active');

    if (name === 'overview')       renderAdminOverview();
    if (name === 'students')       renderStudentsTable();
    if (name === 'teachers')       renderTeachersTable();
    if (name === 'subjects')       renderSubjectsTable();
    if (name === 'schedule-admin') renderAdminSchedule();
}

// ── Init ──
function initAdminDashboard() {
    DB.init();
    const user = getCurrentUser();
    if (!user || user.role !== 'admin') { window.location = 'index.html'; return; }
    renderAdminOverview();
}

// ── Overview ──
function renderAdminOverview() {
    const stats = AdminDB.getSystemStats();
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('adminTotalStudents', stats.totalStudents);
    set('adminTotalTeachers', stats.totalTeachers);
    set('adminTotalSubjects', stats.totalSubjects);
    set('adminPendingReq',    stats.pendingRequests);

    const tbody = document.getElementById('allUsersBody');
    if (tbody) {
        tbody.innerHTML = AdminDB.getAllUsers().map(u => `<tr>
            <td>${u.name}</td>
            <td>${u.username}</td>
            <td><span class="badge badge-${u.role}">${u.role.toUpperCase()}</span></td>
        </tr>`).join('');
    }
}

// ── Students ──
function renderStudentsTable() {
    const tbody = document.getElementById('studentsTableBody');
    if (!tbody) return;
    tbody.innerHTML = AdminDB.getAllStudents().map(s => `<tr>
        <td>${s.name}</td><td>${s.username}</td><td>${s.roll || 'N/A'}</td>
        <td><button class="btn btn-danger btn-sm" onclick="deleteUser('${s.id}','${s.name}')">Delete</button></td>
    </tr>`).join('') || '<tr><td colspan="4" style="text-align:center;color:#888;padding:20px;">No students.</td></tr>';
}

function addStudent() {
    const name     = document.getElementById('newStudentName').value.trim();
    const username = document.getElementById('newStudentUser').value.trim();
    const password = document.getElementById('newStudentPass').value;
    const roll     = document.getElementById('newStudentRoll').value.trim();
    if (!name || !username || !password) { toast('Fill all required fields.', 'error'); return; }
    const ok = AdminDB.addStudent(name, username, password, roll);
    if (!ok) { toast('Username already exists.', 'error'); return; }
    ['newStudentName','newStudentUser','newStudentPass','newStudentRoll'].forEach(id => document.getElementById(id).value = '');
    renderStudentsTable();
    renderAdminOverview();
    toast('Student added successfully!', 'success');
}

// ── Teachers ──
function renderTeachersTable() {
    const tbody = document.getElementById('teachersTableBody');
    if (!tbody) return;
    tbody.innerHTML = AdminDB.getAllTeachers().map(t => `<tr>
        <td>${t.name}</td><td>${t.username}</td><td>${t.specialization || 'N/A'}</td>
        <td><button class="btn btn-danger btn-sm" onclick="deleteUser('${t.id}','${t.name}')">Delete</button></td>
    </tr>`).join('') || '<tr><td colspan="4" style="text-align:center;color:#888;padding:20px;">No teachers.</td></tr>';
}

function addTeacher() {
    const name           = document.getElementById('newTeacherName').value.trim();
    const username       = document.getElementById('newTeacherUser').value.trim();
    const password       = document.getElementById('newTeacherPass').value;
    const specialization = document.getElementById('newTeacherSubject').value.trim();
    if (!name || !username || !password) { toast('Fill all required fields.', 'error'); return; }
    const ok = AdminDB.addTeacher(name, username, password, specialization);
    if (!ok) { toast('Username already exists.', 'error'); return; }
    ['newTeacherName','newTeacherUser','newTeacherPass','newTeacherSubject'].forEach(id => document.getElementById(id).value = '');
    renderTeachersTable();
    renderAdminOverview();
    populateNewSubjectTeacher();
    toast('Teacher added successfully!', 'success');
}

// ── Subjects ──
function renderSubjectsTable() {
    const tbody = document.getElementById('subjectsTableBody');
    if (!tbody) return;
    tbody.innerHTML = AdminDB.getAllSubjects().map(s => {
        const teacher = AdminDB.getUserById(s.teacherId);
        return `<tr>
            <td>${s.name}</td>
            <td>${teacher ? teacher.name : 'N/A'}</td>
            <td><button class="btn btn-danger btn-sm" onclick="deleteSubject('${s.id}','${s.name}')">Delete</button></td>
        </tr>`;
    }).join('') || '<tr><td colspan="3" style="text-align:center;color:#888;padding:20px;">No subjects.</td></tr>';
    populateNewSubjectTeacher();
}

function populateNewSubjectTeacher() {
    const sel = document.getElementById('newSubjectTeacher');
    if (!sel) return;
    sel.innerHTML = '';
    AdminDB.getAllTeachers().forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.id; opt.textContent = t.name;
        sel.appendChild(opt);
    });
}

function addSubject() {
    const name      = document.getElementById('newSubjectName').value.trim();
    const teacherId = document.getElementById('newSubjectTeacher').value;
    if (!name || !teacherId) { toast('Fill all fields.', 'error'); return; }
    AdminDB.addSubject(name, teacherId);
    document.getElementById('newSubjectName').value = '';
    renderSubjectsTable();
    renderAdminOverview();
    toast('Subject added!', 'success');
}

// ── Delete ──
let deleteTarget = null;

function deleteUser(id, name) {
    deleteTarget = { type: 'user', id };
    document.getElementById('deleteModalMsg').textContent = `Delete user "${name}"? This cannot be undone.`;
    document.getElementById('deleteModal').classList.add('open');
}

function deleteSubject(id, name) {
    deleteTarget = { type: 'subject', id };
    document.getElementById('deleteModalMsg').textContent = `Delete subject "${name}"? All attendance records will be removed.`;
    document.getElementById('deleteModal').classList.add('open');
}

function confirmDelete() {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'user') {
        AdminDB.deleteUser(deleteTarget.id);
        renderStudentsTable(); renderTeachersTable();
    } else {
        AdminDB.deleteSubject(deleteTarget.id);
        renderSubjectsTable();
    }
    renderAdminOverview();
    closeDeleteModal();
    toast('Deleted successfully.', 'info');
}

function closeDeleteModal() { document.getElementById('deleteModal').classList.remove('open'); deleteTarget = null; }

// ── Schedule ──
function renderAdminSchedule() {
    populateScheduleSubjectSelect();
    const tbody = document.getElementById('scheduleTableBody');
    if (!tbody) return;
    tbody.innerHTML = AdminDB.getAllSchedule().map(slot => {
        const sub     = AdminDB.getSubjectById(slot.subjectId);
        const teacher = sub ? AdminDB.getUserById(sub.teacherId) : null;
        return `<tr>
            <td>${DAY_NAMES[slot.day]}</td>
            <td>${sub ? sub.name : 'N/A'}</td>
            <td>${teacher ? teacher.name : 'N/A'}</td>
            <td>${slot.startTime}</td><td>${slot.endTime}</td>
            <td><button class="btn btn-danger btn-sm" onclick="deleteScheduleSlot('${slot.id}')">Delete</button></td>
        </tr>`;
    }).join('') || '<tr><td colspan="6" style="text-align:center;color:#888;padding:20px;">No schedule added yet.</td></tr>';
}

function populateScheduleSubjectSelect() {
    const sel = document.getElementById('schedSubject');
    if (!sel) return;
    sel.innerHTML = '';
    AdminDB.getAllSubjects().forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.textContent = s.name;
        sel.appendChild(opt);
    });
}

function addScheduleSlot() {
    const subjectId = document.getElementById('schedSubject').value;
    const day       = parseInt(document.getElementById('schedDay').value);
    const startTime = document.getElementById('schedStart').value;
    const endTime   = document.getElementById('schedEnd').value;
    if (!subjectId || isNaN(day) || !startTime || !endTime) { toast('Fill all fields.', 'error'); return; }
    const result = AdminDB.addScheduleSlot(subjectId, day, startTime, endTime);
    if (!result.ok) { toast(result.msg, 'error'); return; }
    renderAdminSchedule();
    toast('Schedule slot added!', 'success');
}

function deleteScheduleSlot(id) {
    AdminDB.deleteScheduleSlot(id);
    renderAdminSchedule();
    toast('Slot removed.', 'info');
}

// ── Boot ──
DB.init();
initAdminDashboard();
