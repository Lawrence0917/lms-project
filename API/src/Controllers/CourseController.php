<?php

namespace App\Controllers;

use App\Models\Course;

class CourseController {
    private $courseModel;

    public function __construct(Course $courseModel) {
        $this->courseModel = $courseModel;
    }

    public function getCourses($param, $u = null) {
        if (isset($param[1])) {
            return $this->courseModel->getCourse($param[1]);
        }
        
        $roleId = isset($u['role_id']) ? (int)$u['role_id'] : (isset($u['fld_role']) ? (int)$u['fld_role'] : 0);
        $userId = isset($u['id']) ? $u['id'] : (isset($u['fld_acct_id']) ? $u['fld_acct_id'] : null);

        // For public/student view, we might want to show all courses or filtered by instructor
        // But if an instructor is logged in, they might want to see only theirs.
        // Let's stick to showing everything unless it's the admin/management route.
        return $this->courseModel->getCourses(null);
    }

    public function createCourse($dt, $u) {
        $userId = isset($u['id']) ? $u['id'] : (isset($u['fld_acct_id']) ? $u['fld_acct_id'] : null);
        
        // Handle multiple file uploads for materials
        $data = (array)$dt;
        $materials = [];
        
        if (isset($_FILES['materials'])) {
            $files = $_FILES['materials'];
            $uploadDir = __DIR__ . '/../../uploads/materials/';
            if (!is_dir($uploadDir)) mkdir($uploadDir, 0777, true);
            
            for ($i = 0; $i < count($files['name']); $i++) {
                if ($files['error'][$i] === UPLOAD_ERR_OK) {
                    $fileName = time() . '_' . basename($files['name'][$i]);
                    $targetPath = $uploadDir . $fileName;
                    
                    if (move_uploaded_file($files['tmp_name'][$i], $targetPath)) {
                        $materials[] = [
                            'title' => $files['name'][$i],
                            'file_path' => 'uploads/materials/' . $fileName
                        ];
                    }
                }
            }
        }
        
        $data['materials'] = $materials;
        return $this->courseModel->createCourse((object)$data, $userId);
    }

    public function updateCourse($courseId, $dt, $u) {
        $roleId = isset($u['role_id']) ? (int)$u['role_id'] : (isset($u['fld_role']) ? (int)$u['fld_role'] : 0);
        $userId = isset($u['id']) ? $u['id'] : (isset($u['fld_acct_id']) ? $u['fld_acct_id'] : null);

        // Security check: If instructor, verify they own the course
        if ($roleId === 2) {
            $course = $this->courseModel->getCourse($courseId);
            if ($course['status'] === 'success' && (int)$course['data']['instructor_id'] !== (int)$userId) {
                return ["status" => "error", "message" => "You are not authorized to update this course"];
            }
        }

        // Handle multiple file uploads for materials during update
        $data = (array)$dt;
        $materials = [];
        
        if (isset($_FILES['materials'])) {
            $files = $_FILES['materials'];
            $uploadDir = __DIR__ . '/../../uploads/materials/';
            if (!is_dir($uploadDir)) mkdir($uploadDir, 0777, true);
            
            for ($i = 0; $i < count($files['name']); $i++) {
                if ($files['error'][$i] === UPLOAD_ERR_OK) {
                    $fileName = time() . '_' . basename($files['name'][$i]);
                    $targetPath = $uploadDir . $fileName;
                    
                    if (move_uploaded_file($files['tmp_name'][$i], $targetPath)) {
                        $materials[] = [
                            'title' => $files['name'][$i],
                            'file_path' => 'uploads/materials/' . $fileName
                        ];
                    }
                }
            }
        }
        
        $data['materials'] = $materials;
        return $this->courseModel->updateCourse($courseId, (object)$data);
    }

    public function getAdminCourses($u = null) {
        $roleId = isset($u['role_id']) ? (int)$u['role_id'] : (isset($u['fld_role']) ? (int)$u['fld_role'] : 0);
        $userId = isset($u['id']) ? $u['id'] : (isset($u['fld_acct_id']) ? $u['fld_acct_id'] : null);

        // If Admin (role 1), show all courses
        if ($roleId === 1) {
            return $this->courseModel->getAdminCourses(null);
        }
        
        // For instructors (role 2), show their courses
        // We use $userId to filter.
        return $this->courseModel->getAdminCourses($userId);
    }

    public function deleteCourse($courseId, $u) {
        $roleId = isset($u['role_id']) ? (int)$u['role_id'] : (isset($u['fld_role']) ? (int)$u['fld_role'] : 0);
        $userId = isset($u['id']) ? $u['id'] : (isset($u['fld_acct_id']) ? $u['fld_acct_id'] : null);

        // Security check: If instructor, verify they own the course
        if ($roleId === 2) {
            $course = $this->courseModel->getCourse($courseId);
            if ($course['status'] === 'success' && (int)$course['data']['instructor_id'] !== (int)$userId) {
                return ["status" => "error", "message" => "You are not authorized to delete this course"];
            }
        }

        return $this->courseModel->deleteCourse($courseId);
    }
}
