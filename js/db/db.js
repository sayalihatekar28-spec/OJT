// ══════════════════════════════════════════
//  DATABASE CORE - db.js
//  Shared primitives + seed data only
//  Role-specific ops → db.student.js / db.teacher.js / db.admin.js
// ══════════════════════════════════════════

const DB = {
    // ── Storage primitives ──
    save(key, data) { localStorage.setItem('ams_' + key, JSON.stringify(data)); },
    load(key)       { return JSON.parse(localStorage.getItem('ams_' + key) || '[]'); },
    uid()           { return 'id_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7); },
    clear() {
        localStorage.removeItem('ams_init');
        ['users','subjects','attendance','requests','schedule'].forEach(k => localStorage.removeItem('ams_' + k));
    },

    // ── Seed default data ──
    init() {
        // Migrate old u-prefixed IDs to numeric string IDs
        const existingUsers    = JSON.parse(localStorage.getItem('ams_users')    || '[]');
        const existingSubjects = JSON.parse(localStorage.getItem('ams_subjects') || '[]');
        const needsReset = (existingUsers.length    && String(existingUsers[0]?.id).startsWith('u'))
                        || (existingSubjects.length && String(existingSubjects[0]?.id).startsWith('s'));
        if (needsReset) {
            // Map old IDs to new numeric IDs
            const idMap = { u1:'1', u2:'2', u3:'3', u4:'4', u5:'5', u6:'6', s1:'1', s2:'2', s3:'3', s4:'4' };
            const fix = v => idMap[v] || v;

            // Migrate requests — keep them, just fix IDs
            const oldRequests = JSON.parse(localStorage.getItem('ams_requests') || '[]');
            const fixedRequests = oldRequests.map(r => ({
                ...r,
                studentId: fix(r.studentId),
                subjectId: fix(r.subjectId),
                teacherId: fix(r.teacherId)
            }));

            ['users','subjects','attendance','schedule'].forEach(k => localStorage.removeItem('ams_' + k));
            localStorage.removeItem('ams_init');
            // Re-save migrated requests after reset
            localStorage.setItem('ams_requests', JSON.stringify(fixedRequests));
        }
        if (localStorage.getItem('ams_init')) return;

        const users = [
            { id: '1', name: 'Administrator', username: 'admin',   password: 'admin123', role: 'admin' },
            { id: '2', name: 'Amit Sharma',   username: 'student', password: 'pass123',  role: 'student', roll: 'CS2024001' },
            { id: '3', name: 'Priya Singh',   username: 'priya',   password: 'pass123',  role: 'student', roll: 'CS2024002' },
            { id: '4', name: 'Rahul Verma',   username: 'rahul',   password: 'pass123',  role: 'student', roll: 'CS2024003' },
            { id: '5', name: 'Prof. Kumar',   username: 'teacher', password: 'pass123',  role: 'teacher', specialization: 'Java, DBMS' },
            { id: '6', name: 'Prof. Meena',   username: 'meena',   password: 'pass123',  role: 'teacher', specialization: 'Math, OS' },
        ];

        const subjects = [
            { id: '1', name: 'Java Programming',    teacherId: '5' },
            { id: '2', name: 'Database Management', teacherId: '5' },
            { id: '3', name: 'Operating Systems',   teacherId: '6' },
            { id: '4', name: 'Mathematics',         teacherId: '6' },
        ];

        const schedule = [
            { id: 'sch1', subjectId: '1', day: 1, startTime: '09:00', endTime: '10:00' },
            { id: 'sch2', subjectId: '2', day: 1, startTime: '10:15', endTime: '11:15' },
            { id: 'sch3', subjectId: '3', day: 2, startTime: '09:00', endTime: '10:00' },
            { id: 'sch4', subjectId: '4', day: 2, startTime: '10:15', endTime: '11:15' },
            { id: 'sch5', subjectId: '1', day: 3, startTime: '11:30', endTime: '12:30' },
            { id: 'sch6', subjectId: '2', day: 4, startTime: '09:00', endTime: '10:00' },
            { id: 'sch7', subjectId: '3', day: 4, startTime: '10:15', endTime: '11:15' },
            { id: 'sch8', subjectId: '4', day: 5, startTime: '09:00', endTime: '10:00' },
            { id: 'sch9', subjectId: '1', day: 5, startTime: '10:15', endTime: '11:15' },
        ];

        const attendance = [];
        const studentIds = ['2', '3', '4'];
        const statuses   = ['PRESENT', 'PRESENT', 'PRESENT', 'ABSENT'];
        const today = new Date();
        subjects.forEach(sub => {
            for (let d = 10; d >= 1; d--) {
                const date = new Date(today);
                date.setDate(today.getDate() - d);
                const dateStr = date.toISOString().split('T')[0];
                studentIds.forEach(sid => {
                    attendance.push({
                        id: `att_${sid}_${sub.id}_${dateStr}`,
                        studentId: sid, subjectId: sub.id,
                        date: dateStr,
                        status: statuses[Math.floor(Math.random() * statuses.length)]
                    });
                });
            }
        });

        DB.save('users',      users);
        DB.save('subjects',   subjects);
        DB.save('schedule',   schedule);
        DB.save('attendance', attendance);
        DB.save('requests',   []);
        localStorage.setItem('ams_init', '1');
    },

    // ── Shared lookups (used by all role DBs) ──
    getUserById(id)    { return DB.load('users').find(u => u.id === id); },
    getSubjectById(id) { return DB.load('subjects').find(s => s.id === id); },
    getUserByCredentials(username, password, role) {
        return DB.load('users').find(u => u.username === username && u.password === password && u.role === role);
    },
};
