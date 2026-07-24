package com.attendsys.model;

import jakarta.persistence.*;

@Entity
@Table(name = "subjects")
public class Subject {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "teacher_id", nullable = false)
    private User teacher;

    public Subject() {}
    public Subject(Long id, String name, User teacher) { this.id = id; this.name = name; this.teacher = teacher; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private Long id; private String name; private User teacher;
        public Builder id(Long id)         { this.id = id; return this; }
        public Builder name(String v)      { this.name = v; return this; }
        public Builder teacher(User v)     { this.teacher = v; return this; }
        public Subject build()             { return new Subject(id, name, teacher); }
    }

    public Long getId()       { return id; }
    public String getName()   { return name; }
    public User getTeacher()  { return teacher; }
    public void setId(Long id)         { this.id = id; }
    public void setName(String name)   { this.name = name; }
    public void setTeacher(User t)     { this.teacher = t; }
}
