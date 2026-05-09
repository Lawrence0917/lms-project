<?php

namespace App\Models;

class Task {
    private $pdo;

    public function __construct(\PDO $pdo) {
        $this->pdo = $pdo;
    }

    public function getTasks($studentId) {
        try {
            $sql = "SELECT * FROM tasks WHERE student_id = ? ORDER BY created_at DESC";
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

    public function createTask($data, $studentId) {
        try {
            $sql = "INSERT INTO tasks (student_id, title, course_name, due_date, priority) VALUES (?, ?, ?, ?, ?)";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([
                $studentId,
                $data->title,
                $data->course_name,
                $data->due_date,
                $data->priority ?? 'medium'
            ]);
            return ["status" => "success", "message" => "Task created successfully"];
        } catch (\PDOException $e) {
            return ["status" => "error", "message" => $e->getMessage()];
        }
    }

    public function toggleTask($taskId, $studentId) {
        try {
            $sql = "UPDATE tasks SET status = IF(status = 'pending', 'completed', 'pending') WHERE id = ? AND student_id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$taskId, $studentId]);
            return ["status" => "success", "message" => "Task status updated"];
        } catch (\PDOException $e) {
            return ["status" => "error", "message" => $e->getMessage()];
        }
    }
}
