<?php

namespace App\Models;

class Enrollment {
    private $pdo;

    public function __construct(\PDO $pdo) {
        $this->pdo = $pdo;
    }

    public function enroll($data) {
        try {
            $studentId = $data->student_id;
            $courseId = $data->course_id;

            // Prevent instructor from enrolling in their own course
            $courseSql = "SELECT instructor_id FROM courses WHERE id = ?";
            $courseStmt = $this->pdo->prepare($courseSql);
            $courseStmt->execute([$courseId]);
            $course = $courseStmt->fetch();
            
            if ($course && (int)$course['instructor_id'] === (int)$studentId) {
                return ["status" => "error", "message" => "Instructors cannot enroll in their own courses"];
            }

            // Check if already enrolled (Keep this check in PHP or move to Routine)
            $sql = "SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$studentId, $courseId]);
            if ($stmt->fetch()) {
                return ["status" => "error", "message" => "Already enrolled in this course"];
            }

            // Manually handle both Enrollment and Progress creation to avoid faulty routine
            $this->pdo->beginTransaction();
            
            $sql = "INSERT INTO enrollments (student_id, course_id) VALUES (?, ?)";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$studentId, $courseId]);
            $enrollmentId = $this->pdo->lastInsertId();

            // Initialize progress for the new enrollment
            $sql = "INSERT INTO progress (enrollment_id, progress_percent, updated_at) VALUES (?, 0, NOW())";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$enrollmentId]);

            $this->pdo->commit();

            return [
                "status" => "success",
                "message" => "Enrolled successfully"
            ];
        } catch (\PDOException $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            return [
                "status" => "error",
                "message" => $e->getMessage()
            ];
        }
    }

    public function checkEnrollment($studentId, $courseId) {
        try {
            $sql = "SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$studentId, $courseId]);
            $enrollment = $stmt->fetch();

            if ($enrollment) {
                return [
                    "status" => "success",
                    "enrolled" => true,
                    "enrollment_id" => $enrollment['id']
                ];
            } else {
                return [
                    "status" => "success",
                    "enrolled" => false
                ];
            }
        } catch (\PDOException $e) {
            return [
                "status" => "error",
                "message" => $e->getMessage()
            ];
        }
    }

    public function getProgress($studentId) {
        try {
            // Fetch progress from the progress table joined with enrollments and courses
            $sql = "SELECT 
                        c.id as course_id, 
                        c.title as course_name,
                        p.progress_percent,
                        (SELECT COUNT(*) FROM assignments WHERE course_id = c.id) as total_assignments,
                        (SELECT COUNT(*) FROM submissions s 
                         JOIN assignments a ON s.assignment_id = a.id 
                         WHERE a.course_id = c.id AND s.student_id = ? AND (s.status = 'submitted' OR s.status = 'graded')) as completed_assignments
                    FROM enrollments e
                    JOIN courses c ON e.course_id = c.id
                    LEFT JOIN progress p ON e.id = p.enrollment_id
                    WHERE e.student_id = ?";
            
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$studentId, $studentId]);
            $results = $stmt->fetchAll();

            $progressData = array_map(function($row) {
                return [
                    "course_id" => $row['course_id'],
                    "course_name" => $row['course_name'],
                    "total_assignments" => (int)$row['total_assignments'],
                    "completed_assignments" => (int)$row['completed_assignments'],
                    "progress_percent" => (int)($row['progress_percent'] ?? 0)
                ];
            }, $results);

            return [
                "status" => "success",
                "data" => $progressData
            ];
        } catch (\PDOException $e) {
            return [
                "status" => "error",
                "message" => $e->getMessage()
            ];
        }
    }

    public function getEnrolledCourses($studentId) {
        try {
            // Use GROUP BY to avoid duplicates from joins if multiple info records exist
            $sql = "SELECT 
                        c.id as course_id, 
                        c.title as course_name, 
                        i.fld_fname as instructor_name,
                        (SELECT COUNT(*) FROM enrollments WHERE course_id = c.id) as student_count,
                        (SELECT COUNT(*) FROM course_materials WHERE course_id = c.id) as material_count,
                        (SELECT COUNT(*) FROM assignments WHERE course_id = c.id) as assignment_count
                    FROM enrollments e
                    JOIN courses c ON e.course_id = c.id
                    LEFT JOIN tbl_accounts a ON c.instructor_id = a.fld_acct_id
                    LEFT JOIN tbl_information i ON a.fld_custno = i.fld_custno
                    WHERE e.student_id = ?
                    GROUP BY c.id";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$studentId]);
            $courses = $stmt->fetchAll();

            return [
                "status" => "success",
                "data" => $courses
            ];
        } catch (\PDOException $e) {
            return ["status" => "error", "message" => $e->getMessage()];
        }
    }
}
