package com.attendsys.service;

import com.attendsys.dto.AttendanceMarkRequest;
import com.attendsys.model.*;
import com.attendsys.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.*;

@Service
public class AttendanceService {

    @Autowired private AttendanceRepository attendanceRepo;
    @Autowired private UserRepository userRepo;
    @Autowired private SubjectRepository subjectRepo;

    // Mark bulk attendance for a subject on a date
    public void markBulk(AttendanceMarkRequest req) {
        Subject subject = subjectRepo.findById(req.getSubjectId()).orElseThrow();
        LocalDate date  = LocalDate.parse(req.getDate());

        req.getStudentStatus().forEach((studentId, statusStr) -> {
            User student = userRepo.findById(studentId).orElseThrow();
            Attendance.Status status = Attendance.Status.valueOf(statusStr);

            attendanceRepo.findByStudentAndSubjectAndDate(student, subject, date)
                .ifPresentOrElse(
                    a -> { a.setStatus(status); attendanceRepo.save(a); },
                    () -> attendanceRepo.save(Attendance.builder()
                            .student(student).subject(subject).date(date).status(status).build())
                );
        });
    }

    // Get all attendance for a student
    public List<Attendance> getByStudent(Long studentId) {
        User student = userRepo.findById(studentId).orElseThrow();
        return attendanceRepo.findByStudent(student);
    }

    // Get attendance for a subject on a date
    public List<Attendance> getBySubjectAndDate(Long subjectId, String date) {
        Subject subject = subjectRepo.findById(subjectId).orElseThrow();
        return attendanceRepo.findBySubjectAndDate(subject, LocalDate.parse(date));
    }

    // Attendance % for a student in a subject
    public Map<String, Object> getAttendancePct(Long studentId, Long subjectId) {
        User student    = userRepo.findById(studentId).orElseThrow();
        Subject subject = subjectRepo.findById(subjectId).orElseThrow();
        long total   = attendanceRepo.countByStudentAndSubject(student, subject);
        long present = attendanceRepo.countByStudentAndSubjectAndStatus(student, subject, Attendance.Status.PRESENT);
        int pct = total > 0 ? (int) Math.round((present * 100.0) / total) : 0;
        return Map.of("present", present, "total", total, "pct", pct);
    }

    // Full report for admin
    public List<Map<String, Object>> getFullReport() {
        List<Map<String, Object>> rows = new ArrayList<>();
        List<User> students = userRepo.findByRole(User.Role.student);
        List<Subject> subjects = subjectRepo.findAll();
        students.forEach(s -> subjects.forEach(sub -> {
            long total   = attendanceRepo.countByStudentAndSubject(s, sub);
            long present = attendanceRepo.countByStudentAndSubjectAndStatus(s, sub, Attendance.Status.PRESENT);
            int pct = total > 0 ? (int) Math.round((present * 100.0) / total) : 0;
            rows.add(Map.of(
                "studentId", s.getId(), "studentName", s.getName(),
                "subjectId", sub.getId(), "subjectName", sub.getName(),
                "present", present, "total", total, "pct", pct
            ));
        }));
        return rows;
    }
}
