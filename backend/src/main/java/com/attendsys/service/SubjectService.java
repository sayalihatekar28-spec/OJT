package com.attendsys.service;

import com.attendsys.model.*;
import com.attendsys.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class SubjectService {

    @Autowired private SubjectRepository subjectRepo;
    @Autowired private UserRepository userRepo;

    public List<Subject> getAll() { return subjectRepo.findAll(); }

    public List<Subject> getByTeacher(Long teacherId) {
        User teacher = userRepo.findById(teacherId).orElseThrow();
        return subjectRepo.findByTeacher(teacher);
    }

    public Subject add(String name, Long teacherId) {
        User teacher = userRepo.findById(teacherId).orElseThrow(() -> new RuntimeException("Teacher not found"));
        return subjectRepo.save(Subject.builder().name(name).teacher(teacher).build());
    }

    public void delete(Long id) { subjectRepo.deleteById(id); }

    public Subject getById(Long id) {
        return subjectRepo.findById(id).orElseThrow(() -> new RuntimeException("Subject not found"));
    }
}
