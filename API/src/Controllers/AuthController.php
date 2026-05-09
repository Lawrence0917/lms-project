<?php

namespace App\Controllers;

use App\Models\Auth;

class AuthController {
    private $authModel;

    public function __construct(Auth $authModel) {
        $this->authModel = $authModel;
    }

    public function handle($param, $dt) {
        if ($param[1] == 'register') {
            return $this->authModel->register($dt);
        } elseif ($param[1] == 'login') {
            return $this->authModel->login($dt);
        } elseif ($param[1] == 'change-password') {
            return $this->authModel->changePassword($dt);
        }
        return ["status" => "error", "message" => "Invalid auth action"];
    }
}
