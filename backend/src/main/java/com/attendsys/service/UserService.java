package com.attendsys.service;

import com.attendsys.model.User;
import com.attendsys.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class UserService {

    @Autowired private UserRepository userRepo;
    @Autowired private PasswordEncoder encoder;

    public List<User> getAllStudents() { return userRepo.findByRole(User.Role.student); }
    public List<User> getAllTeachers() { return userRepo.findByRole(User.Role.teacher); }
    public List<User> getAllUsers()    { return userRepo.findAll(); }

    public User addStudent(String name, String username, String password, String roll) {
        if (userRepo.existsByUsername(username)) throw new RuntimeException("Username already exists");
        return userRepo.save(User.builder()
                .name(name).username(username)
                .password(encoder.encode(password))
                .role(User.Role.student).rollNumber(roll).build());
    }

    public User addTeacher(String name, String username, String password, String specialization) {
        if (userRepo.existsByUsername(username)) throw new RuntimeException("Username already exists");
        return userRepo.save(User.builder()
                .name(name).username(username)
                .password(encoder.encode(password))
                .role(User.Role.teacher).specialization(specialization).build());
    }

    public void deleteUser(Long id) { userRepo.deleteById(id); }

    public User getById(Long id) {
        return userRepo.findById(id).orElseThrow(() -> new RuntimeException("User not found"));
    }
}
