package com.attendsys.repository;

import com.attendsys.model.AttendanceRequest;
import com.attendsys.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AttendanceRequestRepository extends JpaRepository<AttendanceRequest, Long> {
    List<AttendanceRequest> findByStudent(User student);
    List<AttendanceRequest> findByTeacher(User teacher);
    List<AttendanceRequest> findByTeacherAndStatus(User teacher, AttendanceRequest.Status status);
    long countByStatus(AttendanceRequest.Status status);
}
