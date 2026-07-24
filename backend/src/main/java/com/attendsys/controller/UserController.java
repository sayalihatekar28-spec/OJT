package com.attendsys.controller;

import com.attendsys.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*")
public class UserController {

    @Autowired private UserService userService;

    @GetMapping("/students")
    public ResponseEntity<?> getStudents() { return ResponseEntity.ok(userService.getAllStudents()); }

    @GetMapping("/teachers")
    public ResponseEntity<?> getTeachers() { return ResponseEntity.ok(userService.getAllTeachers()); }

    @GetMapping
    public ResponseEntity<?> getAll() { return ResponseEntity.ok(userService.getAllUsers()); }

    @PostMapping("/students")
    public ResponseEntity<?> addStudent(@RequestBody Map<String, String> body) {
        try {
            return ResponseEntity.ok(userService.addStudent(
                body.get("name"), body.get("username"), body.get("password"), body.get("rollNumber")));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/teachers")
    public ResponseEntity<?> addTeacher(@RequestBody Map<String, String> body) {
        try {
            return ResponseEntity.ok(userService.addTeacher(
                body.get("name"), body.get("username"), body.get("password"), body.get("specialization")));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.ok("Deleted");
    }
}
