<?php

namespace App\Controllers;

use App\Models\Report;

class ReportController {
    private $reportModel;

    public function __construct(Report $reportModel) {
        $this->reportModel = $reportModel;
    }

    public function getReports($param, $u = null) {
        // If user is instructor, filter by their ID
        $instructorId = ($u && (int)$u['role_id'] === 2) ? $u['id'] : null;

        if ($param[1] == 'course-completion') {
            return $this->reportModel->getCourseCompletion($instructorId);
        } elseif ($param[1] == 'student-performance') {
            return $this->reportModel->getStudentPerformance($instructorId);
        }
        return ["status" => "error", "message" => "Invalid report type"];
    }
}
