<?php

namespace App\Controllers;

use App\Models\User;

class UserController {
    private $userModel;

    public function __construct(User $userModel) {
        $this->userModel = $userModel;
    }

    public function getProfile($userId) {
        return $this->userModel->getProfile($userId);
    }

    public function getAllUsers($u = null) {
        return $this->userModel->getAllUsers($u);
    }

    public function deleteUser($userId, $u) {
        $roleId = isset($u['role_id']) ? (int)$u['role_id'] : (isset($u['fld_role']) ? (int)$u['fld_role'] : 0);
        $currentAdminId = isset($u['id']) ? $u['id'] : (isset($u['fld_acct_id']) ? $u['fld_acct_id'] : null);

        // Safeguard: Prevent deleting yourself
        if ((int)$userId === (int)$currentAdminId) {
            return ["status" => "error", "message" => "You cannot delete your own account"];
        }
        
        // Security check: Only Admins can delete users, OR Instructors can delete students 
        if ($roleId === 2) {
            $userToDelete = $this->userModel->getProfile($userId);
            if ($userToDelete['status'] === 'success' && (int)$userToDelete['data']['fld_role'] !== 3) {
                return ["status" => "error", "message" => "Instructors can only delete students"];
            }
        }

        // Additional safeguard for admins: prevent deleting the last admin
        $userToDelete = $this->userModel->getProfile($userId);
        if ($userToDelete['status'] === 'success' && (int)$userToDelete['data']['fld_role'] === 1) {
            $allUsers = $this->userModel->getAllUsers($u);
            $adminCount = count(array_filter($allUsers['data'], function($usr) {
                return (int)$usr['role_id'] === 1;
            }));
            
            if ($adminCount <= 1) {
                return ["status" => "error", "message" => "Cannot delete the last admin account"];
            }
        }

        return $this->userModel->deleteUser($userId);
    }

    public function adminUpdateUser($userId, $data, $u) {
        $roleId = isset($u['role_id']) ? (int)$u['role_id'] : (isset($u['fld_role']) ? (int)$u['fld_role'] : 0);
        
        // Security check: If instructor, verify they are only updating students
        if ($roleId === 2) {
            $userToUpdate = $this->userModel->getProfile($userId);
            if ($userToUpdate['status'] === 'success' && (int)$userToUpdate['data']['fld_role'] !== 3) {
                return ["status" => "error", "message" => "Instructors can only edit students"];
            }
            // Force role to 3 if instructor is editing
            $data->role_id = 3;
        }

        return $this->userModel->adminUpdateUser($userId, $data);
    }

    public function updateProfile($userId, $data) {
        return $this->userModel->updateProfile($userId, $data);
    }
}
