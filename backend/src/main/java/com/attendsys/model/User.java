package com.attendsys.model;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String username;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    private String rollNumber;
    private String specialization;

    public enum Role { admin, teacher, student }

    public User() {}

    public User(Long id, String name, String username, String password, Role role, String rollNumber, String specialization) {
        this.id = id; this.name = name; this.username = username;
        this.password = password; this.role = role;
        this.rollNumber = rollNumber; this.specialization = specialization;
    }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private Long id; private String name, username, password, rollNumber, specialization; private Role role;
        public Builder id(Long id)                       { this.id = id; return this; }
        public Builder name(String v)                    { this.name = v; return this; }
        public Builder username(String v)                { this.username = v; return this; }
        public Builder password(String v)                { this.password = v; return this; }
        public Builder role(Role v)                      { this.role = v; return this; }
        public Builder rollNumber(String v)              { this.rollNumber = v; return this; }
        public Builder specialization(String v)          { this.specialization = v; return this; }
        public User build() { return new User(id, name, username, password, role, rollNumber, specialization); }
    }

    public Long getId()               { return id; }
    public String getName()           { return name; }
    public String getUsername()       { return username; }
    public String getPassword()       { return password; }
    public Role getRole()             { return role; }
    public String getRollNumber()     { return rollNumber; }
    public String getSpecialization() { return specialization; }
    public void setId(Long id)                       { this.id = id; }
    public void setName(String name)                 { this.name = name; }
    public void setUsername(String username)         { this.username = username; }
    public void setPassword(String password)         { this.password = password; }
    public void setRole(Role role)                   { this.role = role; }
    public void setRollNumber(String rollNumber)     { this.rollNumber = rollNumber; }
    public void setSpecialization(String s)          { this.specialization = s; }
}
