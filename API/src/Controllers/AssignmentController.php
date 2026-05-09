<?php

namespace App\Controllers;

class AssignmentController {
    private $assignmentModel;

    public function __construct($assignmentModel) {
        $this->assignmentModel = $assignmentModel;
    }

    public function handle($param, $dt, $method, $user) {
        if (!$user) return ["status" => "error", "message" => "Unauthorized"];
        $userId = $user['id'] ?? $user['fld_acct_id'];

        switch ($method) {
            case 'GET':
                if (isset($param[1])) {
                    if ($param[1] === 'pending-submissions') {
                        $role = $user['role_id'] ?? $user['fld_role'];
                        return $this->assignmentModel->getPendingSubmissions($userId, $role);
                    }
                    if ($param[1] === 'course' && isset($param[2])) {
                        return $this->assignmentModel->getAssignmentsByCourse($param[2]);
                    }
                    return $this->assignmentModel->getAssignment($param[1], $userId);
                }
                return $this->assignmentModel->getStudentAssignments($userId);
            case 'POST':
                if (isset($param[1])) {
                    if ($param[1] === 'submit') {
                        // Handle file upload
                        $data = (array)$dt;
                        if (isset($_FILES['file'])) {
                            $file = $_FILES['file'];
                            $uploadDir = __DIR__ . '/../../uploads/submissions/';
                            if (!is_dir($uploadDir)) mkdir($uploadDir, 0777, true);
                            
                            $fileName = time() . '_' . basename($file['name']);
                            $targetPath = $uploadDir . $fileName;
                            
                            if (move_uploaded_file($file['tmp_name'], $targetPath)) {
                                $data['file_path'] = 'uploads/submissions/' . $fileName;
                            }
                        }
                        return $this->assignmentModel->submitAssignment($data, $userId);
                    }
                    if ($param[1] === 'grade') {
                        return $this->assignmentModel->gradeSubmission($dt);
                    }
                }
                
                // Handle assignment creation with optional file
                $data = (array)$dt;
                if (isset($_FILES['file'])) {
                    $file = $_FILES['file'];
                    $uploadDir = __DIR__ . '/../../uploads/assignments/';
                    if (!is_dir($uploadDir)) mkdir($uploadDir, 0777, true);
                    
                    $fileName = time() . '_' . basename($file['name']);
                    $targetPath = $uploadDir . $fileName;
                    
                    if (move_uploaded_file($file['tmp_name'], $targetPath)) {
                        $data['file_path'] = 'uploads/assignments/' . $fileName;
                    }
                }
                return $this->assignmentModel->createAssignment($data);
            case 'PUT':
                $data = (array)$dt;
                if (isset($_FILES['file'])) {
                    $file = $_FILES['file'];
                    $uploadDir = __DIR__ . '/../../uploads/assignments/';
                    if (!is_dir($uploadDir)) mkdir($uploadDir, 0777, true);
                    
                    $fileName = time() . '_' . basename($file['name']);
                    $targetPath = $uploadDir . $fileName;
                    
                    if (move_uploaded_file($file['tmp_name'], $targetPath)) {
                        $data['file_path'] = 'uploads/assignments/' . $fileName;
                    }
                }
                return $this->assignmentModel->updateAssignment($data);
            case 'DELETE':
                if (isset($param[1])) {
                    return $this->assignmentModel->deleteAssignment($param[1]);
                }
                break;
        }
        return ["status" => "error", "message" => "Invalid request"];
    }
}
