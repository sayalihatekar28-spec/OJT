package com.attendsys.model;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "attendance_requests")
public class AttendanceRequest {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "subject_id", nullable = false)
    private Subject subject;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "teacher_id", nullable = false)
    private User teacher;

    @Column(nullable = false)
    private LocalDate date;

    @Column(columnDefinition = "TEXT")
    private String reason;

    @Enumerated(EnumType.STRING)
    private Status status = Status.PENDING;

    private String teacherNote;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime resolvedAt;

    public enum Status { PENDING, APPROVED, REJECTED }

    public AttendanceRequest() {}

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private User student, teacher; private Subject subject;
        private LocalDate date; private String reason;
        public Builder student(User v)    { this.student = v; return this; }
        public Builder subject(Subject v) { this.subject = v; return this; }
        public Builder teacher(User v)    { this.teacher = v; return this; }
        public Builder date(LocalDate v)  { this.date = v; return this; }
        public Builder reason(String v)   { this.reason = v; return this; }
        public AttendanceRequest build() {
            AttendanceRequest r = new AttendanceRequest();
            r.student = student; r.subject = subject; r.teacher = teacher;
            r.date = date; r.reason = reason;
            return r;
        }
    }

    public Long getId()                 { return id; }
    public User getStudent()            { return student; }
    public Subject getSubject()         { return subject; }
    public User getTeacher()            { return teacher; }
    public LocalDate getDate()          { return date; }
    public String getReason()           { return reason; }
    public Status getStatus()           { return status; }
    public String getTeacherNote()      { return teacherNote; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getResolvedAt(){ return resolvedAt; }
    public void setStatus(Status s)             { this.status = s; }
    public void setTeacherNote(String n)        { this.teacherNote = n; }
    public void setResolvedAt(LocalDateTime t)  { this.resolvedAt = t; }
}
