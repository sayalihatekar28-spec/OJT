-- Run this in MySQL Workbench or CLI to reset and resync data
-- mysql -u root -p attendsys < resync.sql

USE attendsys;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE attendance_requests;
TRUNCATE TABLE attendance;
TRUNCATE TABLE schedule;
TRUNCATE TABLE subjects;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

-- Users (passwords are BCrypt of their plain text)
-- admin123, pass123
INSERT INTO users (id, name, username, password, role, roll_number, specialization) VALUES
(1, 'Administrator', 'admin',   '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'admin',   NULL,         NULL),
(2, 'Amit Sharma',   'student', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'student', 'CS2024001',  NULL),
(3, 'Priya Singh',   'priya',   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'student', 'CS2024002',  NULL),
(4, 'Rahul Verma',   'rahul',   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'student', 'CS2024003',  NULL),
(5, 'Prof. Kumar',   'teacher', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'teacher', NULL,         'Java, DBMS'),
(6, 'Prof. Meena',   'meena',   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'teacher', NULL,         'Math, OS');

ALTER TABLE users AUTO_INCREMENT = 7;

-- Subjects
INSERT INTO subjects (id, name, teacher_id) VALUES
(1, 'Java Programming',    5),
(2, 'Database Management', 5),
(3, 'Operating Systems',   6),
(4, 'Mathematics',         6);

ALTER TABLE subjects AUTO_INCREMENT = 5;

-- Schedule
INSERT INTO schedule (id, subject_id, day_of_week, start_time, end_time) VALUES
(1, 1, 1, '09:00:00', '10:00:00'),
(2, 2, 1, '10:15:00', '11:15:00'),
(3, 3, 2, '09:00:00', '10:00:00'),
(4, 4, 2, '10:15:00', '11:15:00'),
(5, 1, 3, '11:30:00', '12:30:00'),
(6, 2, 4, '09:00:00', '10:00:00'),
(7, 3, 4, '10:15:00', '11:15:00'),
(8, 4, 5, '09:00:00', '10:00:00'),
(9, 1, 5, '10:15:00', '11:15:00');

ALTER TABLE schedule AUTO_INCREMENT = 10;
