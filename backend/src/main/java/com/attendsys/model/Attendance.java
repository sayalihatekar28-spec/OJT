package com.attendsys.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "attendance",
       uniqueConstraints = @UniqueConstraint(columnNames = {"student_id","subject_id","date"}))
public class Attendance {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "subject_id", nullable = false)
    private Subject subject;

    @Column(nullable = false)
    private LocalDate date;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status;

    public enum Status { PRESENT, ABSENT }

    public Attendance() {}
    public Attendance(Long id, User student, Subject subject, LocalDate date, Status status) {
        this.id = id; this.student = student; this.subject = subject;
        this.date = date; this.status = status;
    }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private Long id; private User student; private Subject subject; private LocalDate date; private Status status;
        public Builder id(Long id)          { this.id = id; return this; }
        public Builder student(User v)      { this.student = v; return this; }
        public Builder subject(Subject v)   { this.subject = v; return this; }
        public Builder date(LocalDate v)    { this.date = v; return this; }
        public Builder status(Status v)     { this.status = v; return this; }
        public Attendance build()           { return new Attendance(id, student, subject, date, status); }
    }

    public Long getId()         { return id; }
    public User getStudent()    { return student; }
    public Subject getSubject() { return subject; }
    public LocalDate getDate()  { return date; }
    public Status getStatus()   { return status; }
    public void setId(Long id)          { this.id = id; }
    public void setStudent(User s)      { this.student = s; }
    public void setSubject(Subject s)   { this.subject = s; }
    public void setDate(LocalDate d)    { this.date = d; }
    public void setStatus(Status s)     { this.status = s; }
}
