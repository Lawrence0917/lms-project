<?php

namespace App\Controllers;

class TaskController {
    private $taskModel;

    public function __construct($taskModel) {
        $this->taskModel = $taskModel;
    }

    public function handle($param, $dt, $method, $user) {
        if (!$user) return ["status" => "error", "message" => "Unauthorized"];
        $studentId = $user['id'] ?? $user['fld_acct_id'];

        switch ($method) {
            case 'GET':
                return $this->taskModel->getTasks($studentId);
            case 'POST':
                return $this->taskModel->createTask($dt, $studentId);
            case 'PUT':
                if (isset($param[1])) {
                    return $this->taskModel->toggleTask($param[1], $studentId);
                }
                break;
        }
        return ["status" => "error", "message" => "Invalid request"];
    }
}
