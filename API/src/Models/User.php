<?php

namespace App\Models;

use App\Utils\Encryption;
use Exception;

class User {
    private $pdo;

    public function __construct(\PDO $pdo) {
        $this->pdo = $pdo;
    }

    public function getProfile($userId) {
        try {
            // Using the Routine for profile fetching
            $sql = "CALL getProfile(?)";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$userId]);
            $user = $stmt->fetch();

            if ($user) {
                // Decrypt sensitive data using the new global decryptData if needed, 
                // but let's stick to the structure if the routine returns individual fields.
                // Based on tbl_information structure:
                if (isset($user['fld_email_cipher'])) {
                    $user['email'] = Encryption::decrypt($user['fld_email_cipher'], $user['fld_email_iv'], $user['fld_email_tag']);
                }
                
                // Remove sensitive cipher fields from response
                unset($user['fld_email_cipher'], $user['fld_email_iv'], $user['fld_email_tag']);
                unset($user['fld_pword']);

                return [
                    "status" => "success",
                    "data" => $user
                ];
            } else {
                return [
                    "status" => "error",
                    "message" => "User not found"
                ];
            }
        } catch (Exception $e) {
            return [
                "status" => "error",
                "message" => $e->getMessage()
            ];
        }
    }

    public function updateProfile($userId, $data) {
        try {
            // Get custno for this user
            $sql = "SELECT fld_custno FROM tbl_accounts WHERE fld_acct_id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$userId]);
            $account = $stmt->fetch();

            if (!$account) {
                return ["status" => "error", "message" => "User account not found"];
            }

            $custno = $account['fld_custno'];

            // Prepare encrypted email if provided
            $emailCipher = null; $emailIv = null; $emailTag = null;
            if (isset($data->email)) {
                $enc = Encryption::encrypt($data->email);
                $emailCipher = $enc['cipher'];
                $emailIv = $enc['iv'];
                $emailTag = $enc['tag'];
            }

            // Update tbl_information
            $sql = "UPDATE tbl_information SET 
                    fld_fname = COALESCE(?, fld_fname),
                    fld_email_cipher = COALESCE(?, fld_email_cipher),
                    fld_email_iv = COALESCE(?, fld_email_iv),
                    fld_email_tag = COALESCE(?, fld_email_tag)
                    WHERE fld_custno = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([
                $data->name ?? $data->full_name ?? null,
                $emailCipher,
                $emailIv,
                $emailTag,
                $custno
            ]);

            return [
                "status" => "success",
                "message" => "Profile updated successfully"
            ];
        } catch (Exception $e) {
            return [
                "status" => "error",
                "message" => $e->getMessage()
            ];
        }
    }

    public function adminUpdateUser($userId, $data) {
        try {
            $this->pdo->beginTransaction();

            // Update tbl_accounts (username and role)
            $sql = "UPDATE tbl_accounts SET 
                    fld_username = COALESCE(?, fld_username),
                    fld_role = COALESCE(?, fld_role)
                    WHERE fld_acct_id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([
                $data->username ?? null,
                $data->role_id ?? null,
                $userId
            ]);

            // Update password if provided
            if (!empty($data->password)) {
                $hashedPassword = password_hash($data->password, PASSWORD_DEFAULT);
                $sql = "UPDATE tbl_accounts SET fld_pword = ? WHERE fld_acct_id = ?";
                $stmt = $this->pdo->prepare($sql);
                $stmt->execute([$hashedPassword, $userId]);
            }

            // Get custno
            $sql = "SELECT fld_custno FROM tbl_accounts WHERE fld_acct_id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$userId]);
            $custno = $stmt->fetchColumn();

            // Update tbl_information (full name)
            if ($custno) {
                $sql = "UPDATE tbl_information SET 
                        fld_fname = COALESCE(?, fld_fname)
                        WHERE fld_custno = ?";
                $stmt = $this->pdo->prepare($sql);
                $stmt->execute([
                    $data->full_name ?? null,
                    $custno
                ]);
            }

            $this->pdo->commit();
            return [
                "status" => "success",
                "message" => "User updated successfully"
            ];
        } catch (Exception $e) {
            if ($this->pdo->inTransaction()) $this->pdo->rollBack();
            return [
                "status" => "error",
                "message" => $e->getMessage()
            ];
        }
    }

    public function getAllUsers($u = null) {
        try {
            $roleId = isset($u['role_id']) ? (int)$u['role_id'] : (isset($u['fld_role']) ? (int)$u['fld_role'] : 0);
            $userId = isset($u['id']) ? $u['id'] : (isset($u['fld_acct_id']) ? $u['fld_acct_id'] : null);

            // Base SQL - Use LEFT JOIN to ensure users without profile info still appear
            $sql = "SELECT DISTINCT a.fld_acct_id as id, a.fld_username as username, a.fld_role as role_id, 
                           COALESCE(i.fld_fname, a.fld_username) as full_name 
                    FROM tbl_accounts a 
                    LEFT JOIN tbl_information i ON a.fld_custno = i.fld_custno";
            
            // If Instructor (Role 2), filter by their enrolled students
            if ($roleId === 2) {
                $sql .= " JOIN enrollments e ON a.fld_acct_id = e.student_id 
                          JOIN courses c ON e.course_id = c.id 
                          WHERE c.instructor_id = ? AND a.fld_role = 3";
                $stmt = $this->pdo->prepare($sql);
                $stmt->execute([$userId]);
            } else {
                // For Admin (Role 1) or others, show all
                $stmt = $this->pdo->query($sql);
            }

            $users = $stmt->fetchAll();

            return [
                "status" => "success",
                "data" => $users
            ];
        } catch (Exception $e) {
            return [
                "status" => "error",
                "message" => $e->getMessage()
            ];
        }
    }

    public function deleteUser($userId) {
        try {
            // First, check if the user is an instructor of any courses
            // If they are, we might want to prevent deletion or reassign courses
            // For now, let's allow it but we need to handle the FK in courses table
            // which is set to ON DELETE SET NULL in setup_tasks.php

            // Delete from tbl_accounts. 
            // Note: tbl_information, enrollments, submissions, tasks should have 
            // ON DELETE CASCADE or similar constraints.
            $sql = "DELETE FROM tbl_accounts WHERE fld_acct_id = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$userId]);

            if ($stmt->rowCount() > 0) {
                return [
                    "status" => "success",
                    "message" => "User deleted successfully"
                ];
            } else {
                return [
                    "status" => "error",
                    "message" => "User not found or could not be deleted"
                ];
            }
        } catch (\PDOException $e) {
            // If there's a foreign key constraint error, provide a clearer message
            if ($e->getCode() == '23000') {
                return [
                    "status" => "error", 
                    "message" => "Cannot delete user: They are linked to other data (like courses or enrollments)."
                ];
            }
            return [
                "status" => "error",
                "message" => "Database error: " . $e->getMessage()
            ];
        } catch (Exception $e) {
            return [
                "status" => "error",
                "message" => $e->getMessage()
            ];
        }
    }
}
