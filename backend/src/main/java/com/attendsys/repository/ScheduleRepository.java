package com.attendsys.repository;

import com.attendsys.model.Schedule;
import com.attendsys.model.Subject;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ScheduleRepository extends JpaRepository<Schedule, Long> {
    List<Schedule> findByDayOfWeek(int day);
    List<Schedule> findBySubjectIn(List<Subject> subjects);
    List<Schedule> findBySubjectInAndDayOfWeek(List<Subject> subjects, int day);
}
