<?php

namespace App\Models;

class Report {
    private $pdo;

    public function __construct(\PDO $pdo) {
        $this->pdo = $pdo;
    }

    public function getCourseCompletion($instructorId = null) {
        try {
            // Fetch course completion data directly with correct column names
            $sql = "SELECT 
                        c.id as course_id, 
                        c.title as course_title, 
                        COUNT(e.id) as total_enrolled,
                        IFNULL(AVG(p.progress_percent), 0) as average_progress
                    FROM courses c
                    LEFT JOIN enrollments e ON c.id = e.course_id
                    LEFT JOIN progress p ON e.id = p.enrollment_id";
            
            if ($instructorId) {
                $sql .= " WHERE c.instructor_id = ?";
            }

            $sql .= " GROUP BY c.id, c.title";
            
            $stmt = $this->pdo->prepare($sql);
            if ($instructorId) {
                $stmt->execute([$instructorId]);
            } else {
                $stmt->execute();
            }
            $reports = $stmt->fetchAll();

            return [
                "status" => "success",
                "data" => $reports
            ];
        } catch (\PDOException $e) {
            return [
                "status" => "error",
                "message" => $e->getMessage()
            ];
        }
    }

    public function getStudentPerformance($instructorId = null) {
        try {
            // Fetch student performance data directly with correct column names
            $sql = "SELECT 
                        a.fld_acct_id as student_id,
                        i.fld_fname as student_name,
                        COUNT(DISTINCT e.id) as courses_enrolled,
                        IFNULL(AVG(p.progress_percent), 0) as overall_progress
                    FROM tbl_accounts a
                    JOIN tbl_information i ON a.fld_custno = i.fld_custno
                    LEFT JOIN enrollments e ON a.fld_acct_id = e.student_id
                    LEFT JOIN progress p ON e.id = p.enrollment_id";
            
            if ($instructorId) {
                // If instructor, only show students enrolled in THEIR courses
                $sql .= " JOIN courses c ON e.course_id = c.id WHERE c.instructor_id = ? AND a.fld_role = 3";
            } else {
                $sql .= " WHERE a.fld_role = 3";
            }

            $sql .= " GROUP BY a.fld_acct_id, i.fld_fname";
            
            $stmt = $this->pdo->prepare($sql);
            if ($instructorId) {
                $stmt->execute([$instructorId]);
            } else {
                $stmt->execute();
            }
            $reports = $stmt->fetchAll();

            return [
                "status" => "success",
                "data" => $reports
            ];
        } catch (\PDOException $e) {
            return [
                "status" => "error",
                "message" => $e->getMessage()
            ];
        }
    }
}
