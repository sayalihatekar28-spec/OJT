package com.attendsys.controller;

import com.attendsys.service.SubjectService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/subjects")
@CrossOrigin(origins = "*")
public class SubjectController {

    @Autowired private SubjectService subjectService;

    @GetMapping
    public ResponseEntity<?> getAll() { return ResponseEntity.ok(subjectService.getAll()); }

    @GetMapping("/teacher/{teacherId}")
    public ResponseEntity<?> getByTeacher(@PathVariable Long teacherId) {
        return ResponseEntity.ok(subjectService.getByTeacher(teacherId));
    }

    @PostMapping
    public ResponseEntity<?> add(@RequestBody Map<String, Object> body) {
        try {
            return ResponseEntity.ok(subjectService.add(
                (String) body.get("name"),
                Long.valueOf(body.get("teacherId").toString())));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        subjectService.delete(id);
        return ResponseEntity.ok("Deleted");
    }
}
