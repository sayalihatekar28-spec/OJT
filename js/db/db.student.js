// ══════════════════════════════════════════
//  STUDENT DATABASE - db.student.js
//  Handles: student profile, attendance
//           records, and attendance requests
//  Depends on: db.js
// ══════════════════════════════════════════

const StudentDB = {

    // ── Profile ──
    getProfile(studentId) {
        return DB.getUserById(studentId);
    },

    getAllStudents() {
        return DB.load('users').filter(u => u.role === 'student');
    },

    // ── Subjects ──
    getAllSubjects() {
        return DB.load('subjects');
    },

    getSubjectById(id) {
        return DB.getSubjectById(id);
    },

    // ── Attendance Records ──
    getMyAttendance(studentId) {
        return DB.load('attendance').filter(a => a.studentId === studentId);
    },

    getMyAttendanceBySubject(studentId, subjectId) {
        return DB.load('attendance').filter(a => a.studentId === studentId && a.subjectId === subjectId);
    },

    getAttendanceRecord(studentId, subjectId, date) {
        return DB.load('attendance').find(a =>
            a.studentId === studentId && a.subjectId === subjectId && a.date === date
        );
    },

    getAttendancePct(studentId, subjectId) {
        const records = DB.load('attendance').filter(a => a.studentId === studentId && a.subjectId === subjectId);
        if (!records.length) return { pct: 0, present: 0, total: 0 };
        const present = records.filter(a => a.status === 'PRESENT').length;
        return { pct: Math.round((present / records.length) * 100), present, total: records.length };
    },

    getOverallAttendance(studentId) {
        const records = DB.load('attendance').filter(a => a.studentId === studentId);
        const present = records.filter(a => a.status === 'PRESENT').length;
        const total   = records.length;
        return { present, absent: total - present, total, pct: total ? Math.round((present / total) * 100) : 0 };
    },

    getMonthlyAttendance(studentId) {
        const records = DB.load('attendance').filter(a => a.studentId === studentId);
        const map = {};
        records.forEach(a => {
            const m = a.date.slice(0, 7);
            if (!map[m]) map[m] = { present: 0, absent: 0 };
            if (a.status === 'PRESENT') map[m].present++; else map[m].absent++;
        });
        return map; // { 'YYYY-MM': { present, absent } }
    },

    // ── Schedule ──
    getTodaySchedule() {
        return DB.load('schedule').filter(s => s.day === new Date().getDay());
    },

    getSlotForSubjectDay(subjectId, day) {
        return DB.load('schedule').find(s => s.subjectId === subjectId && s.day === day);
    },

    // ── Attendance Requests ──
    getMyRequests(studentId) {
        return DB.load('requests')
            .filter(r => r.studentId === studentId)
            .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    },

    requestExists(studentId, subjectId, date) {
        return !!DB.load('requests').find(r =>
            r.studentId === studentId && r.subjectId === subjectId && r.date === date
        );
    },

    sendRequest(studentId, subjectId, date, reason) {
        const sub = DB.getSubjectById(subjectId);
        if (!sub) return false;
        if (StudentDB.requestExists(studentId, subjectId, date)) return false;
        const requests = DB.load('requests');
        requests.push({
            id: DB.uid(),
            studentId,
            subjectId,
            teacherId: sub.teacherId,
            date,
            reason,
            status: 'PENDING',
            teacherNote: '',
            timestamp: new Date().toISOString()
        });
        DB.save('requests', requests);
        return true;
    },
};
