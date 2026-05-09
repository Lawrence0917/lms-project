<?php

namespace App\Models;

class Course {
    private $pdo;

    public function __construct(\PDO $pdo) {
        $this->pdo = $pdo;
    }

    public function createCourse($data, $instructorId) {
        try {
            $title = $data->title;
            $description = $data->description;
            $modules = isset($data->modules) ? $data->modules : [];
            // For now, materials are just names of files or strings
            $materials = isset($data->materials) ? $data->materials : [];

            $this->pdo->beginTransaction();

            $sql = "INSERT INTO courses (title, description, instructor_id) VALUES (?, ?, ?)";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$title, $description, $instructorId]);
            $courseId = $this->pdo->lastInsertId();

            // Save modules/materials
            if (!empty($modules)) {
                $moduleSql = "INSERT INTO course_materials (course_id, title, type) VALUES (?, ?, 'module')";
                $moduleStmt = $this->pdo->prepare($moduleSql);
                foreach ($modules as $module) {
                    $moduleStmt->execute([$courseId, $module]);
                }
            }

            if (!empty($materials)) {
                $materialSql = "INSERT INTO course_materials (course_id, title, type, file_path) VALUES (?, ?, 'file', ?)";
                $materialStmt = $this->pdo->prepare($materialSql);
                foreach ($materials as $material) {
                    $title = $material['title'] ?? 'Unnamed Material';
                    $filePath = $material['file_path'] ?? null;
                    $materialStmt->execute([$courseId, $title, $filePath]);
                }
            }

            $this->pdo->commit();

            return [
                "status" => "success",
                "message" => "Course created successfully",
                "id" => $courseId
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

    public function getCourses($instructorId = null) {
        try {
            // Include student count and a material count
            $sql = "SELECT 
                        c.id as course_id, 
                        c.title as course_name, 
                        i.fld_fname as instructor_name,
                        c.instructor_id,
                        (SELECT COUNT(*) FROM enrollments WHERE course_id = c.id) as student_count,
                        (SELECT COUNT(*) FROM course_materials WHERE course_id = c.id) as material_count,
                        (SELECT COUNT(*) FROM assignments WHERE course_id = c.id) as assignment_count
                    FROM courses c
                    LEFT JOIN tbl_accounts a ON c.instructor_id = a.fld_acct_id
                    LEFT JOIN tbl_information i ON a.fld_custno = i.fld_custno";
            
            if ($instructorId !== null) {
                // Filter by instructor ID. We also allow NULL instructor_id courses to be seen by everyone in management? 
                // No, let's stick to the instructor ID but make it more robust.
                $sql .= " WHERE c.instructor_id = ?";
            }

            $sql .= " GROUP BY c.id";
            
            $stmt = $this->pdo->prepare($sql);
            if ($instructorId !== null) {
                $stmt->execute([$instructorId]);
            } else {
                $stmt->execute();
            }
            $courses = $stmt->fetchAll();

            return [
                "status" => "success",
                "data" => $courses
            ];
        } catch (\PDOException $e) {
            return [
                "status" => "error",
                "message" => $e->getMessage()
            ];
        }
    }

    public function getCourse($courseId) {
        try {
            // Get main course details
            $sql = "SELECT c.*, i.fld_fname as instructor_name,
                    (SELECT COUNT(*) FROM enrollments WHERE course_id = c.id) as student_count,
                    (SELECT COUNT(*) FROM course_materials WHERE course_id = c.id) as material_count,
                    (SELECT COUNT(*) FROM assignments WHERE course_id = c.id) as assignment_count
                    FROM courses c
                    LEFT JOIN tbl_accounts a ON c.instructor_id = a.fld_acct_id
                    LEFT JOIN tbl_information i ON a.fld_custno = i.fld_custno
                    WHERE c.id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$courseId]);
            $course = $stmt->fetch();

            if ($course) {
                // Get materials
                $mSql = "SELECT title, type, file_path FROM course_materials WHERE course_id = ?";
                $mStmt = $this->pdo->prepare($mSql);
                $mStmt->execute([$courseId]);
                $course['materials'] = $mStmt->fetchAll();

                return [
                    "status" => "success",
                    "data" => $course
                ];
            } else {
                return [
                    "status" => "error",
                    "message" => "Course not found"
                ];
            }
        } catch (\PDOException $e) {
            return [
                "status" => "error",
                "message" => $e->getMessage()
            ];
        }
    }

    public function getAdminCourses($instructorId = null) {
        return $this->getCourses($instructorId);
    }

    public function updateCourse($courseId, $data) {
        try {
            $title = $data->title;
            $description = $data->description;
            $materials = isset($data->materials) ? $data->materials : [];

            $this->pdo->beginTransaction();

            $sql = "UPDATE courses SET title = ?, description = ? WHERE id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$title, $description, $courseId]);

            // Save new materials if any
            if (!empty($materials)) {
                $materialSql = "INSERT INTO course_materials (course_id, title, type, file_path) VALUES (?, ?, 'file', ?)";
                $materialStmt = $this->pdo->prepare($materialSql);
                foreach ($materials as $material) {
                    $mTitle = $material['title'] ?? 'Unnamed Material';
                    $filePath = $material['file_path'] ?? null;
                    $materialStmt->execute([$courseId, $mTitle, $filePath]);
                }
            }

            $this->pdo->commit();

            return [
                "status" => "success",
                "message" => "Course updated successfully"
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

    public function deleteCourse($courseId) {
        try {
            // First, let's find all assignments for this course to manually delete their submissions
            // if the database doesn't have the CASCADE constraint correctly.
            $sql = "SELECT id FROM assignments WHERE course_id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$courseId]);
            $assignmentIds = $stmt->fetchAll(\PDO::FETCH_COLUMN);

            $this->pdo->beginTransaction();

            // 1. Delete submissions for all assignments in this course
            if (!empty($assignmentIds)) {
                $placeholders = implode(',', array_fill(0, count($assignmentIds), '?'));
                $sql = "DELETE FROM submissions WHERE assignment_id IN ($placeholders)";
                $stmt = $this->pdo->prepare($sql);
                $stmt->execute($assignmentIds);
            }

            // 2. Delete associated assignments
            $sql = "DELETE FROM assignments WHERE course_id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$courseId]);

            // 3. Delete associated materials/modules (all in course_materials table)
            $sql = "DELETE FROM course_materials WHERE course_id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$courseId]);

            // 4. Delete associated enrollments
            $sql = "DELETE FROM enrollments WHERE course_id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$courseId]);

            // 5. Finally, delete the course itself
            $sql = "DELETE FROM courses WHERE id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$courseId]);

            $this->pdo->commit();

            if ($stmt->rowCount() > 0) {
                return [
                    "status" => "success",
                    "message" => "Course and all related data deleted successfully"
                ];
            } else {
                return [
                    "status" => "error",
                    "message" => "Course not found"
                ];
            }
        } catch (\PDOException $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            return [
                "status" => "error",
                "message" => "Database error: " . $e->getMessage()
            ];
        }
    }
}
