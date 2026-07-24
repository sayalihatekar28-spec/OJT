package com.attendsys.controller;

import com.attendsys.dto.AttendanceMarkRequest;
import com.attendsys.service.AttendanceService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/attendance")
@CrossOrigin(origins = "*")
public class AttendanceController {

    @Autowired private AttendanceService attendanceService;

    // Mark bulk attendance (teacher)
    @PostMapping("/mark")
    public ResponseEntity<?> mark(@RequestBody AttendanceMarkRequest req) {
        attendanceService.markBulk(req);
        return ResponseEntity.ok("Attendance saved");
    }

    // Get all attendance for a student
    @GetMapping("/student/{studentId}")
    public ResponseEntity<?> getByStudent(@PathVariable Long studentId) {
        return ResponseEntity.ok(attendanceService.getByStudent(studentId));
    }

    // Get attendance for a subject on a date
    @GetMapping("/subject/{subjectId}/date/{date}")
    public ResponseEntity<?> getBySubjectDate(@PathVariable Long subjectId, @PathVariable String date) {
        return ResponseEntity.ok(attendanceService.getBySubjectAndDate(subjectId, date));
    }

    // Attendance % for a student in a subject
    @GetMapping("/pct/student/{studentId}/subject/{subjectId}")
    public ResponseEntity<?> getPct(@PathVariable Long studentId, @PathVariable Long subjectId) {
        return ResponseEntity.ok(attendanceService.getAttendancePct(studentId, subjectId));
    }

    // Full report (admin)
    @GetMapping("/report")
    public ResponseEntity<?> getFullReport() {
        return ResponseEntity.ok(attendanceService.getFullReport());
    }
}
