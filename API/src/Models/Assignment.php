<?php

namespace App\Models;

class Assignment {
    private $pdo;

    public function __construct(\PDO $pdo) {
        $this->pdo = $pdo;
    }

    public function getPendingSubmissions($userId, $role = 2) {
        try {
            // Role 1 = Admin, Role 2 = Instructor
            // Admins can see all submissions, Instructors only see their own courses
            $sql = "SELECT 
                        s.id as submission_id,
                        s.assignment_id,
                        s.student_id,
                        s.status,
                        s.submitted_at,
                        s.file_path,
                        a.title as assignment_title,
                        COALESCE(i.fld_fname, acc.fld_username) as student_name
                    FROM submissions s
                    JOIN assignments a ON s.assignment_id = a.id
                    JOIN courses c ON a.course_id = c.id
                    LEFT JOIN tbl_accounts acc ON s.student_id = acc.fld_acct_id
                    LEFT JOIN tbl_information i ON acc.fld_custno = i.fld_custno
                    WHERE s.status = 'submitted'";
            
            if ((int)$role !== 1) {
                $sql .= " AND c.instructor_id = ?";
            }
            
            $sql .= " ORDER BY s.submitted_at DESC";
            
            $stmt = $this->pdo->prepare($sql);
            
            if ((int)$role !== 1) {
                $stmt->execute([$userId]);
            } else {
                $stmt->execute();
            }
            
            return [
                "status" => "success",
                "data" => $stmt->fetchAll()
            ];
        } catch (\PDOException $e) {
            return ["status" => "error", "message" => $e->getMessage()];
        }
    }

    public function gradeSubmission($data) {
        try {
            $sql = "UPDATE submissions SET status = 'graded', grade = ?, feedback = ? WHERE id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([
                $data->grade,
                $data->feedback,
                $data->submission_id
            ]);
            return [
                "status" => "success",
                "message" => "Submission graded successfully"
            ];
        } catch (\PDOException $e) {
            return ["status" => "error", "message" => $e->getMessage()];
        }
    }

    public function getStudentAssignments($studentId) {
        try {
            // Get all assignments from courses the student is enrolled in
            // And join with submissions to see if they've submitted it
            $sql = "SELECT 
                        a.id as assignment_id, 
                        a.title, 
                        a.due_date, 
                        a.description,
                        c.id as course_id,
                        c.title as course_name,
                        s.status as submission_status
                    FROM assignments a
                    JOIN courses c ON a.course_id = c.id
                    JOIN enrollments e ON c.id = e.course_id
                    LEFT JOIN submissions s ON a.id = s.assignment_id AND s.student_id = e.student_id
                    WHERE e.student_id = ?
                    ORDER BY a.due_date ASC";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$studentId]);
            return [
                "status" => "success",
                "data" => $stmt->fetchAll()
            ];
        } catch (\PDOException $e) {
            return ["status" => "error", "message" => $e->getMessage()];
        }
    }

    public function createAssignment($data) {
        try {
            $data = (object)$data;
            $sql = "INSERT INTO assignments (course_id, title, description, due_date, file_path) VALUES (?, ?, ?, ?, ?)";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([
                $data->course_id,
                $data->title,
                $data->description,
                $data->due_date,
                $data->file_path ?? null
            ]);
            return [
                "status" => "success",
                "message" => "Assignment created successfully",
                "id" => $this->pdo->lastInsertId()
            ];
        } catch (\PDOException $e) {
            return ["status" => "error", "message" => $e->getMessage()];
        }
    }

    public function getAssignmentsByCourse($courseId) {
        try {
            $sql = "SELECT * FROM assignments WHERE course_id = ? ORDER BY due_date DESC";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$courseId]);
            return [
                "status" => "success",
                "data" => $stmt->fetchAll()
            ];
        } catch (\PDOException $e) {
            return ["status" => "error", "message" => $e->getMessage()];
        }
    }

    public function updateAssignment($data) {
        try {
            $data = (object)$data;
            $sql = "UPDATE assignments SET title = ?, description = ?, due_date = ? WHERE id = ?";
            $params = [
                $data->title,
                $data->description,
                $data->due_date,
                $data->id
            ];

            if (isset($data->file_path)) {
                $sql = "UPDATE assignments SET title = ?, description = ?, due_date = ?, file_path = ? WHERE id = ?";
                $params = [
                    $data->title,
                    $data->description,
                    $data->due_date,
                    $data->file_path,
                    $data->id
                ];
            }

            $stmt = $this->pdo->prepare($sql);
            $stmt->execute($params);
            return [
                "status" => "success",
                "message" => "Assignment updated successfully"
            ];
        } catch (\PDOException $e) {
            return ["status" => "error", "message" => $e->getMessage()];
        }
    }

    public function deleteAssignment($id) {
        try {
            $sql = "DELETE FROM assignments WHERE id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$id]);
            return [
                "status" => "success",
                "message" => "Assignment deleted successfully"
            ];
        } catch (\PDOException $e) {
            return ["status" => "error", "message" => $e->getMessage()];
        }
    }

    public function getAssignment($assignmentId, $studentId = null) {
        try {
            $sql = "SELECT a.*, c.title as course_name, s.status as submission_status, s.submitted_at, s.file_path as submitted_file 
                    FROM assignments a 
                    JOIN courses c ON a.course_id = c.id 
                    LEFT JOIN submissions s ON a.id = s.assignment_id AND s.student_id = ?
                    WHERE a.id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$studentId, $assignmentId]);
            $assignment = $stmt->fetch();
            
            if ($assignment) {
                return ["status" => "success", "data" => $assignment];
            } else {
                return ["status" => "error", "message" => "Assignment not found"];
            }
        } catch (\PDOException $e) {
            return ["status" => "error", "message" => $e->getMessage()];
        }
    }

    public function submitAssignment($data, $studentId) {
        try {
            $assignmentId = $data['assignment_id'] ?? $data->assignment_id;
            $filePath = $data['file_path'] ?? null;

            // Check if already submitted
            $checkSql = "SELECT id FROM submissions WHERE assignment_id = ? AND student_id = ?";
            $checkStmt = $this->pdo->prepare($checkSql);
            $checkStmt->execute([$assignmentId, $studentId]);
            
            if ($checkStmt->fetch()) {
                $sql = "UPDATE submissions SET status = 'submitted', submitted_at = NOW(), file_path = ? WHERE assignment_id = ? AND student_id = ?";
                $stmt = $this->pdo->prepare($sql);
                $stmt->execute([$filePath, $assignmentId, $studentId]);
            } else {
                $sql = "INSERT INTO submissions (assignment_id, student_id, status, submitted_at, file_path) VALUES (?, ?, 'submitted', NOW(), ?)";
                $stmt = $this->pdo->prepare($sql);
                $stmt->execute([$assignmentId, $studentId, $filePath]);
            }

            // Update Progress table
            $this->updateProgress($assignmentId, $studentId);
            
            return ["status" => "success", "message" => "Assignment submitted successfully"];
        } catch (\PDOException $e) {
            return ["status" => "error", "message" => $e->getMessage()];
        }
    }

    private function updateProgress($assignmentId, $studentId) {
        // 1. Get course_id for this assignment
        $courseSql = "SELECT course_id FROM assignments WHERE id = ?";
        $courseStmt = $this->pdo->prepare($courseSql);
        $courseStmt->execute([$assignmentId]);
        $courseId = $courseStmt->fetchColumn();

        if (!$courseId) return;

        // 2. Get enrollment_id for this student and course
        $enrollSql = "SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?";
        $enrollStmt = $this->pdo->prepare($enrollSql);
        $enrollStmt->execute([$studentId, $courseId]);
        $enrollmentId = $enrollStmt->fetchColumn();

        if (!$enrollmentId) return;

        // 3. Calculate total assignments and completed assignments for this course
        $totalSql = "SELECT COUNT(*) FROM assignments WHERE course_id = ?";
        $totalStmt = $this->pdo->prepare($totalSql);
        $totalStmt->execute([$courseId]);
        $total = (int)$totalStmt->fetchColumn();

        $compSql = "SELECT COUNT(*) FROM submissions s 
                    JOIN assignments a ON s.assignment_id = a.id 
                    WHERE a.course_id = ? AND s.student_id = ? AND (s.status = 'submitted' OR s.status = 'graded')";
        $compStmt = $this->pdo->prepare($compSql);
        $compStmt->execute([$courseId, $studentId]);
        $completed = (int)$compStmt->fetchColumn();

        $percent = $total > 0 ? round(($completed / $total) * 100) : 0;

        // 4. Update or Insert into progress table
        $progCheckSql = "SELECT id FROM progress WHERE enrollment_id = ?";
        $progCheckStmt = $this->pdo->prepare($progCheckSql);
        $progCheckStmt->execute([$enrollmentId]);
        
        if ($progCheckStmt->fetch()) {
            $updateSql = "UPDATE progress SET progress_percent = ?, updated_at = NOW(), completed_at = ? WHERE enrollment_id = ?";
            $updateStmt = $this->pdo->prepare($updateSql);
            $completedAt = ($percent === 100) ? date('Y-m-d H:i:s') : null;
            $updateStmt->execute([$percent, $completedAt, $enrollmentId]);
        } else {
            $insertSql = "INSERT INTO progress (enrollment_id, progress_percent, updated_at, completed_at) VALUES (?, ?, NOW(), ?)";
            $insertStmt = $this->pdo->prepare($insertSql);
            $completedAt = ($percent === 100) ? date('Y-m-d H:i:s') : null;
            $insertStmt->execute([$enrollmentId, $percent, $completedAt]);
        }
    }
}
