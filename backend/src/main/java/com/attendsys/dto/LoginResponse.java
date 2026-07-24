package com.attendsys.dto;

public class LoginResponse {
    private String token;
    private Long   id;
    private String name;
    private String username;
    private String role;
    private String rollNumber;
    private String specialization;

    public LoginResponse(String token, Long id, String name, String username,
                         String role, String rollNumber, String specialization) {
        this.token = token; this.id = id; this.name = name;
        this.username = username; this.role = role;
        this.rollNumber = rollNumber; this.specialization = specialization;
    }

    public String getToken()          { return token; }
    public Long   getId()             { return id; }
    public String getName()           { return name; }
    public String getUsername()       { return username; }
    public String getRole()           { return role; }
    public String getRollNumber()     { return rollNumber; }
    public String getSpecialization() { return specialization; }
}
