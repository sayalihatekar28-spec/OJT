package com.attendsys.service;

import com.attendsys.dto.*;
import com.attendsys.model.User;
import com.attendsys.repository.UserRepository;
import com.attendsys.security.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    @Autowired private UserRepository userRepo;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private PasswordEncoder encoder;

    public LoginResponse login(LoginRequest req) {
        User.Role role = User.Role.valueOf(req.getRole());
        User user = userRepo.findByUsernameAndRole(req.getUsername(), role)
                .orElseThrow(() -> new RuntimeException("Invalid credentials"));

        if (!encoder.matches(req.getPassword(), user.getPassword()))
            throw new RuntimeException("Invalid credentials");

        String token = jwtUtil.generateToken(user.getUsername(), user.getRole().name());
        return new LoginResponse(token, user.getId(), user.getName(),
                user.getUsername(), user.getRole().name(),
                user.getRollNumber(), user.getSpecialization());
    }
}
