package com.attendsys.dto;

public class LoginRequest {
    private String username;
    private String password;
    private String role;

    public String getUsername() { return username; }
    public String getPassword() { return password; }
    public String getRole()     { return role; }
    public void setUsername(String v) { this.username = v; }
    public void setPassword(String v) { this.password = v; }
    public void setRole(String v)     { this.role = v; }
}
