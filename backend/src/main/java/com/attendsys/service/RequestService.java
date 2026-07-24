package com.attendsys.service;

import com.attendsys.model.*;
import com.attendsys.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class RequestService {

    @Autowired private AttendanceRequestRepository requestRepo;
    @Autowired private UserRepository userRepo;
    @Autowired private SubjectRepository subjectRepo;
    @Autowired private AttendanceRepository attendanceRepo;

    public AttendanceRequest sendRequest(Long studentId, Long subjectId, String date, String reason) {
        User student    = userRepo.findById(studentId).orElseThrow();
        Subject subject = subjectRepo.findById(subjectId).orElseThrow();
        return requestRepo.save(AttendanceRequest.builder()
                .student(student).subject(subject)
                .teacher(subject.getTeacher())
                .date(LocalDate.parse(date))
                .reason(reason).build());
    }

    public List<AttendanceRequest> getMyRequests(Long studentId) {
        User student = userRepo.findById(studentId).orElseThrow();
        return requestRepo.findByStudent(student);
    }

    public List<AttendanceRequest> getPendingForTeacher(Long teacherId) {
        User teacher = userRepo.findById(teacherId).orElseThrow();
        return requestRepo.findByTeacherAndStatus(teacher, AttendanceRequest.Status.PENDING);
    }

    public AttendanceRequest resolve(Long requestId, String decision, String note) {
        AttendanceRequest req = requestRepo.findById(requestId).orElseThrow();
        req.setStatus(AttendanceRequest.Status.valueOf(decision));
        req.setTeacherNote(note);
        req.setResolvedAt(LocalDateTime.now());
        requestRepo.save(req);

        // If approved, mark attendance PRESENT
        if ("APPROVED".equals(decision)) {
            attendanceRepo.findByStudentAndSubjectAndDate(req.getStudent(), req.getSubject(), req.getDate())
                .ifPresentOrElse(
                    a -> { a.setStatus(Attendance.Status.PRESENT); attendanceRepo.save(a); },
                    () -> attendanceRepo.save(Attendance.builder()
                            .student(req.getStudent()).subject(req.getSubject())
                            .date(req.getDate()).status(Attendance.Status.PRESENT).build())
                );
        }
        return req;
    }

    public Map<String, Long> getStats() {
        return Map.of("pending", requestRepo.countByStatus(AttendanceRequest.Status.PENDING));
    }
}
