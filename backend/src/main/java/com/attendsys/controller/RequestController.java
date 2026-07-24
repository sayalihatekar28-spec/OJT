package com.attendsys.controller;

import com.attendsys.service.RequestService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/requests")
@CrossOrigin(origins = "*")
public class RequestController {

    @Autowired private RequestService requestService;

    // Student sends a request
    @PostMapping
    public ResponseEntity<?> send(@RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(requestService.sendRequest(
            Long.valueOf(body.get("studentId").toString()),
            Long.valueOf(body.get("subjectId").toString()),
            (String) body.get("date"),
            (String) body.get("reason")
        ));
    }

    // Student views their requests
    @GetMapping("/student/{studentId}")
    public ResponseEntity<?> getMyRequests(@PathVariable Long studentId) {
        return ResponseEntity.ok(requestService.getMyRequests(studentId));
    }

    // Teacher views pending requests
    @GetMapping("/teacher/{teacherId}/pending")
    public ResponseEntity<?> getPending(@PathVariable Long teacherId) {
        return ResponseEntity.ok(requestService.getPendingForTeacher(teacherId));
    }

    // Teacher approves/rejects
    @PutMapping("/{id}/resolve")
    public ResponseEntity<?> resolve(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(requestService.resolve(id, body.get("decision"), body.get("note")));
    }

    // Pending count (for badges)
    @GetMapping("/stats")
    public ResponseEntity<?> stats() {
        return ResponseEntity.ok(requestService.getStats());
    }
}
