// ══════════════════════════════════════════
//  TEACHER DATABASE - db.teacher.js
//  Handles: teacher profile, their subjects,
//           marking attendance, requests
//  Depends on: db.js
// ══════════════════════════════════════════

const TeacherDB = {

    // ── Profile ──
    getProfile(teacherId) {
        return DB.getUserById(teacherId);
    },

    getAllTeachers() {
        return DB.load('users').filter(u => u.role === 'teacher');
    },

    // ── Subjects ──
    getMySubjects(teacherId) {
        return DB.load('subjects').filter(s => String(s.teacherId) === String(teacherId));
    },

    getSubjectById(id) {
        return DB.getSubjectById(id);
    },

    // ── Students ──
    getAllStudents() {
        return DB.load('users').filter(u => u.role === 'student');
    },

    getStudentById(id) {
        return DB.getUserById(id);
    },

    // ── Schedule ──
    getTodaySchedule(teacherId) {
        const mySubjectIds = TeacherDB.getMySubjects(teacherId).map(s => s.id);
        const today = new Date().getDay();
        return DB.load('schedule').filter(s => s.day === today && mySubjectIds.includes(s.subjectId));
    },

    getSlotForSubjectDay(subjectId, day) {
        return DB.load('schedule').find(s => s.subjectId === subjectId && s.day === day);
    },

    // ── Attendance ──
    getAttendanceBySubjectDate(subjectId, date) {
        return DB.load('attendance').filter(a => a.subjectId === subjectId && a.date === date);
    },

    getAttendancePct(studentId, subjectId) {
        const records = DB.load('attendance').filter(a => a.studentId === studentId && a.subjectId === subjectId);
        if (!records.length) return { pct: 0, present: 0, total: 0 };
        const present = records.filter(a => a.status === 'PRESENT').length;
        return { pct: Math.round((present / records.length) * 100), present, total: records.length };
    },

    getTodayAttendanceSummary(teacherId) {
        const today = new Date().toISOString().split('T')[0];
        const mySubjectIds = TeacherDB.getMySubjects(teacherId).map(s => s.id);
        return DB.load('attendance').filter(a => a.date === today && mySubjectIds.includes(a.subjectId));
    },

    markAttendance(studentId, subjectId, date, status) {
        const attendance = DB.load('attendance');
        const idx = attendance.findIndex(a => a.studentId === studentId && a.subjectId === subjectId && a.date === date);
        if (idx >= 0) attendance[idx].status = status;
        else attendance.push({ id: DB.uid(), studentId, subjectId, date, status });
        DB.save('attendance', attendance);
    },

    markBulkAttendance(studentStatusMap, subjectId, date) {
        // studentStatusMap: { studentId: 'PRESENT'|'ABSENT', ... }
        const attendance = DB.load('attendance');
        Object.entries(studentStatusMap).forEach(([studentId, status]) => {
            const idx = attendance.findIndex(a => a.studentId === studentId && a.subjectId === subjectId && a.date === date);
            if (idx >= 0) attendance[idx].status = status;
            else attendance.push({ id: DB.uid(), studentId, subjectId, date, status });
        });
        DB.save('attendance', attendance);
    },

    // ── Requests ──
    getPendingRequests(teacherId) {
        return DB.load('requests')
            .filter(r => String(r.teacherId) === String(teacherId) && r.status === 'PENDING')
            .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    },

    getAllRequests(teacherId) {
        return DB.load('requests')
            .filter(r => String(r.teacherId) === String(teacherId))
            .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    },

    getRequestById(id) {
        return DB.load('requests').find(r => r.id === id);
    },

    approveRequest(requestId, note) {
        const requests = DB.load('requests');
        const idx = requests.findIndex(r => r.id === requestId);
        if (idx < 0) return false;
        requests[idx].status     = 'APPROVED';
        requests[idx].teacherNote = note || 'Approved';
        requests[idx].resolvedAt  = new Date().toISOString();
        DB.save('requests', requests);
        // Mark attendance PRESENT
        const r = requests[idx];
        TeacherDB.markAttendance(r.studentId, r.subjectId, r.date, 'PRESENT');
        return true;
    },

    rejectRequest(requestId, note) {
        const requests = DB.load('requests');
        const idx = requests.findIndex(r => r.id === requestId);
        if (idx < 0) return false;
        requests[idx].status      = 'REJECTED';
        requests[idx].teacherNote = note || '';
        requests[idx].resolvedAt  = new Date().toISOString();
        DB.save('requests', requests);
        return true;
    },
};
