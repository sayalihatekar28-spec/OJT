package com.attendsys.repository;

import com.attendsys.model.Attendance;
import com.attendsys.model.Subject;
import com.attendsys.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByStudent(User student);
    List<Attendance> findByStudentAndSubject(User student, Subject subject);
    List<Attendance> findBySubjectAndDate(Subject subject, LocalDate date);
    Optional<Attendance> findByStudentAndSubjectAndDate(User student, Subject subject, LocalDate date);

    @Query("SELECT a FROM Attendance a WHERE a.subject IN :subjects AND a.date = :date")
    List<Attendance> findBySubjectsAndDate(List<Subject> subjects, LocalDate date);

    long countByStudentAndSubjectAndStatus(User student, Subject subject, Attendance.Status status);
    long countByStudentAndSubject(User student, Subject subject);
}
