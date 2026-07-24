package com.attendsys.config;

import com.attendsys.model.*;
import com.attendsys.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Random;

@Component
public class DataSeeder implements CommandLineRunner {

    @Autowired private UserRepository userRepo;
    @Autowired private SubjectRepository subjectRepo;
    @Autowired private ScheduleRepository scheduleRepo;
    @Autowired private AttendanceRepository attendanceRepo;
    @Autowired private PasswordEncoder encoder;

    @Override
    public void run(String... args) {
        if (userRepo.count() > 0) return;

        // ── Users — IDs match localStorage: u1→1, u2→2 ... ──
        User admin    = save(User.builder().name("Administrator").username("admin")  .password(encoder.encode("admin123")).role(User.Role.admin).build());
        User student1 = save(User.builder().name("Amit Sharma")  .username("student").password(encoder.encode("pass123")) .role(User.Role.student).rollNumber("CS2024001").build());
        User student2 = save(User.builder().name("Priya Singh")  .username("priya")  .password(encoder.encode("pass123")) .role(User.Role.student).rollNumber("CS2024002").build());
        User student3 = save(User.builder().name("Rahul Verma")  .username("rahul")  .password(encoder.encode("pass123")) .role(User.Role.student).rollNumber("CS2024003").build());
        User teacher1 = save(User.builder().name("Prof. Kumar")  .username("teacher").password(encoder.encode("pass123")) .role(User.Role.teacher).specialization("Java, DBMS").build());
        User teacher2 = save(User.builder().name("Prof. Meena")  .username("meena")  .password(encoder.encode("pass123")) .role(User.Role.teacher).specialization("Math, OS").build());

        // ── Subjects ──
        Subject javaSub = subjectRepo.save(Subject.builder().name("Java Programming")   .teacher(teacher1).build());
        Subject dbmsSub = subjectRepo.save(Subject.builder().name("Database Management").teacher(teacher1).build());
        Subject osSub   = subjectRepo.save(Subject.builder().name("Operating Systems")  .teacher(teacher2).build());
        Subject mathSub = subjectRepo.save(Subject.builder().name("Mathematics")        .teacher(teacher2).build());

        // ── Schedule ──
        scheduleRepo.saveAll(List.of(
            Schedule.builder().subject(javaSub).dayOfWeek(1).startTime(LocalTime.of(9,0))  .endTime(LocalTime.of(10,0)).build(),
            Schedule.builder().subject(dbmsSub).dayOfWeek(1).startTime(LocalTime.of(10,15)).endTime(LocalTime.of(11,15)).build(),
            Schedule.builder().subject(osSub)  .dayOfWeek(2).startTime(LocalTime.of(9,0))  .endTime(LocalTime.of(10,0)).build(),
            Schedule.builder().subject(mathSub).dayOfWeek(2).startTime(LocalTime.of(10,15)).endTime(LocalTime.of(11,15)).build(),
            Schedule.builder().subject(javaSub).dayOfWeek(3).startTime(LocalTime.of(11,30)).endTime(LocalTime.of(12,30)).build(),
            Schedule.builder().subject(dbmsSub).dayOfWeek(4).startTime(LocalTime.of(9,0))  .endTime(LocalTime.of(10,0)).build(),
            Schedule.builder().subject(osSub)  .dayOfWeek(4).startTime(LocalTime.of(10,15)).endTime(LocalTime.of(11,15)).build(),
            Schedule.builder().subject(mathSub).dayOfWeek(5).startTime(LocalTime.of(9,0))  .endTime(LocalTime.of(10,0)).build(),
            Schedule.builder().subject(javaSub).dayOfWeek(5).startTime(LocalTime.of(10,15)).endTime(LocalTime.of(11,15)).build()
        ));

        // ── Attendance for last 10 days ──
        List<User> students = List.of(student1, student2, student3);
        List<Subject> subjects = List.of(javaSub, dbmsSub, osSub, mathSub);
        Random rnd = new Random();
        Attendance.Status[] statuses = {
            Attendance.Status.PRESENT, Attendance.Status.PRESENT,
            Attendance.Status.PRESENT, Attendance.Status.ABSENT
        };

        for (int d = 10; d >= 1; d--) {
            LocalDate date = LocalDate.now().minusDays(d);
            for (Subject sub : subjects) {
                for (User student : students) {
                    attendanceRepo.save(Attendance.builder()
                        .student(student).subject(sub).date(date)
                        .status(statuses[rnd.nextInt(statuses.length)]).build());
                }
            }
        }

        System.out.println("✅ AttendSys seed data loaded into MySQL.");
    }

    private User save(User u) { return userRepo.save(u); }
}
