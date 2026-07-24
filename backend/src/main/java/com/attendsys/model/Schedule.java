package com.attendsys.model;

import jakarta.persistence.*;
import java.time.LocalTime;

@Entity
@Table(name = "schedule")
public class Schedule {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "subject_id", nullable = false)
    private Subject subject;

    @Column(name = "day_of_week", nullable = false)
    private int dayOfWeek;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    public Schedule() {}
    public Schedule(Long id, Subject subject, int dayOfWeek, LocalTime startTime, LocalTime endTime) {
        this.id = id; this.subject = subject; this.dayOfWeek = dayOfWeek;
        this.startTime = startTime; this.endTime = endTime;
    }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private Long id; private Subject subject; private int dayOfWeek; private LocalTime startTime, endTime;
        public Builder id(Long id)              { this.id = id; return this; }
        public Builder subject(Subject v)       { this.subject = v; return this; }
        public Builder dayOfWeek(int v)         { this.dayOfWeek = v; return this; }
        public Builder startTime(LocalTime v)   { this.startTime = v; return this; }
        public Builder endTime(LocalTime v)     { this.endTime = v; return this; }
        public Schedule build()                 { return new Schedule(id, subject, dayOfWeek, startTime, endTime); }
    }

    public Long getId()           { return id; }
    public Subject getSubject()   { return subject; }
    public int getDayOfWeek()     { return dayOfWeek; }
    public LocalTime getStartTime() { return startTime; }
    public LocalTime getEndTime()   { return endTime; }
    public void setId(Long id)              { this.id = id; }
    public void setSubject(Subject s)       { this.subject = s; }
    public void setDayOfWeek(int d)         { this.dayOfWeek = d; }
    public void setStartTime(LocalTime t)   { this.startTime = t; }
    public void setEndTime(LocalTime t)     { this.endTime = t; }
}
