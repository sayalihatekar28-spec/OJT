// ══════════════════════════════════════════
//  ADMIN DATABASE - db.admin.js
//  Handles: all users, subjects, schedule,
//           system-wide reports
//  Depends on: db.js
// ══════════════════════════════════════════

const AdminDB = {

    // ── Users ──
    getAllUsers()              { return DB.load('users'); },
    getUsersByRole(role)       { return DB.load('users').filter(u => u.role === role); },
    getAllStudents()            { return DB.load('users').filter(u => u.role === 'student'); },
    getAllTeachers()            { return DB.load('users').filter(u => u.role === 'teacher'); },
    getUserById(id)            { return DB.getUserById(id); },
    usernameExists(username)   { return !!DB.load('users').find(u => u.username === username); },

    addStudent(name, username, password, roll) {
        if (AdminDB.usernameExists(username)) return false;
        const users = DB.load('users');
        users.push({ id: DB.uid(), name, username, password, role: 'student', roll });
        DB.save('users', users);
        return true;
    },

    addTeacher(name, username, password, specialization) {
        if (AdminDB.usernameExists(username)) return false;
        const users = DB.load('users');
        users.push({ id: DB.uid(), name, username, password, role: 'teacher', specialization });
        DB.save('users', users);
        return true;
    },

    deleteUser(id) {
        DB.save('users',      DB.load('users').filter(u => u.id !== id));
        DB.save('attendance', DB.load('attendance').filter(a => a.studentId !== id));
        DB.save('requests',   DB.load('requests').filter(r => r.studentId !== id && r.teacherId !== id));
    },

    // ── Subjects ──
    getAllSubjects()            { return DB.load('subjects'); },
    getSubjectById(id)         { return DB.getSubjectById(id); },

    addSubject(name, teacherId) {
        const subjects = DB.load('subjects');
        subjects.push({ id: DB.uid(), name, teacherId });
        DB.save('subjects', subjects);
    },

    deleteSubject(id) {
        DB.save('subjects',   DB.load('subjects').filter(s => s.id !== id));
        DB.save('attendance', DB.load('attendance').filter(a => a.subjectId !== id));
        DB.save('schedule',   DB.load('schedule').filter(s => s.subjectId !== id));
    },

    // ── Schedule ──
    getAllSchedule() {
        return DB.load('schedule').sort((a, b) => a.day - b.day || a.startTime.localeCompare(b.startTime));
    },

    addScheduleSlot(subjectId, day, startTime, endTime) {
        if (startTime >= endTime) return { ok: false, msg: 'End time must be after start time.' };
        const schedule = DB.load('schedule');
        const overlap = schedule.find(s =>
            s.subjectId === subjectId && s.day === day &&
            !(endTime <= s.startTime || startTime >= s.endTime)
        );
        if (overlap) return { ok: false, msg: 'This slot overlaps with an existing schedule.' };
        schedule.push({ id: DB.uid(), subjectId, day, startTime, endTime });
        DB.save('schedule', schedule);
        return { ok: true };
    },

    deleteScheduleSlot(id) {
        DB.save('schedule', DB.load('schedule').filter(s => s.id !== id));
    },

    // ── Reports ──
    getAttendancePct(studentId, subjectId) {
        const records = DB.load('attendance').filter(a => a.studentId === studentId && a.subjectId === subjectId);
        if (!records.length) return { pct: 0, present: 0, total: 0 };
        const present = records.filter(a => a.status === 'PRESENT').length;
        return { pct: Math.round((present / records.length) * 100), present, total: records.length };
    },

    getFullReport(subjectFilter) {
        const students = AdminDB.getAllStudents();
        const subjects = subjectFilter === 'all'
            ? AdminDB.getAllSubjects()
            : AdminDB.getAllSubjects().filter(s => s.id === subjectFilter);
        const rows = [];
        subjects.forEach(sub => {
            students.forEach(s => {
                const { pct, present, total } = AdminDB.getAttendancePct(s.id, sub.id);
                rows.push({ student: s, subject: sub, pct, present, total });
            });
        });
        return rows;
    },

    getPendingRequestsCount() {
        return DB.load('requests').filter(r => r.status === 'PENDING').length;
    },

    getSystemStats() {
        return {
            totalStudents: AdminDB.getAllStudents().length,
            totalTeachers: AdminDB.getAllTeachers().length,
            totalSubjects: AdminDB.getAllSubjects().length,
            pendingRequests: AdminDB.getPendingRequestsCount(),
        };
    },
};
