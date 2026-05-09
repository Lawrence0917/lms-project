<?php

namespace App\Controllers;

use App\Models\Enrollment;

class EnrollmentController {
    private $enrollmentModel;

    public function __construct(Enrollment $enrollmentModel) {
        $this->enrollmentModel = $enrollmentModel;
    }

    public function handleGet($param, $dt) {
        // Check for student_id and course_id in either JSON body or Query String
        $studentId = $dt->student_id ?? $_GET['student_id'] ?? null;
        $courseId = $dt->course_id ?? $_GET['course_id'] ?? null;

        if ($studentId && $courseId) {
            return $this->enrollmentModel->checkEnrollment($studentId, $courseId);
        } elseif (isset($param[1])) {
            return $this->enrollmentModel->getProgress($param[1]);
        }
        return ["status" => "error", "message" => "Missing parameters"];
    }

    public function getStudentProgress($studentId) {
        return $this->enrollmentModel->getProgress($studentId);
    }

    public function getEnrolledCourses($studentId) {
        return $this->enrollmentModel->getEnrolledCourses($studentId);
    }

    public function enroll($dt) {
        return $this->enrollmentModel->enroll($dt);
    }
}
