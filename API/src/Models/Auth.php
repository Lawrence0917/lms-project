<?php

namespace App\Models;

use App\Utils\Encryption;
use Exception;

class Auth {
    private $pdo;
    private $key = "YOUR_JWT_SECRET_KEY";

    public function __construct(\PDO $pdo) {
        $this->pdo = $pdo;
        if (isset($_ENV['JWT_SECRET'])) {
            $this->key = $_ENV['JWT_SECRET'];
        }
    }

    public function register($data) {
        try {
            $full_name = $data->full_name;
            $username = $data->username;
            $password = $this->encryptPassword($data->password);
            $role_id = isset($data->role_id) ? $data->role_id : 3; // Default to student

            // Encrypt email
            $emailEnc = Encryption::encrypt(isset($data->email) ? $data->email : "");
            // Encrypt phone
            $phoneEnc = Encryption::encrypt(isset($data->phone_number) ? $data->phone_number : "");
            // Encrypt address
            $addressEnc = Encryption::encrypt(isset($data->address) ? $data->address : "");

            $sql = "CALL registerUser(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([
                $role_id, $username, $password,
                $emailEnc['cipher'] ?? null, $emailEnc['iv'] ?? null, $emailEnc['tag'] ?? null,
                $phoneEnc['cipher'] ?? null, $phoneEnc['iv'] ?? null, $phoneEnc['tag'] ?? null,
                $addressEnc['cipher'] ?? null, $addressEnc['iv'] ?? null, $addressEnc['tag'] ?? null,
                $full_name
            ]);

            $res = $stmt->fetch();
            $stmt->closeCursor();

            if ($res && isset($res['FETCHSTATUS']) && $res['FETCHSTATUS'] === 'FAILED') {
                return [
                    "status" => "error",
                    "message" => $res['MESSAGE_TEXT']
                ];
            }

            return [
                "status" => "success",
                "message" => "User registered successfully"
            ];
        } catch (Exception $e) {
            return [
                "status" => "error",
                "message" => $e->getMessage()
            ];
        }
    }

    public function login($d) {
        $un = isset($d->username) ? $d->username : (isset($d->fld_username) ? $d->fld_username : null);
        $pw = isset($d->password) ? $d->password : (isset($d->fld_pword) ? $d->fld_pword : null);

        if (!$un || !$pw) {
            http_response_code(400);
            return array("msg" => "Username and password are required");
        }

        $res = execQuery("CALL checkLogin(?)", [$un], $this->pdo);

        if(count($res) > 0 && $this->checkPassword($pw, $res[0]['fld_pword'])) {
            $user = $res[0];
            $payload = [
                "id" => isset($user['fld_acct_id']) ? $user['fld_acct_id'] : (isset($user['id']) ? $user['id'] : null),
                "username" => $user['fld_username'],
                "role_id" => $user['fld_role'],
                "full_name" => $user['fld_fname']
            ];
            
            $token = $this->generateJWT($payload);
            return [
                "status" => "success",
                "message" => "Login successful",
                "token" => $token,
                "data" => [
                    "id" => $payload['id'],
                    "username" => $payload['username'],
                    "role_id" => $payload['role_id'],
                    "name" => $payload['full_name']
                ]
            ];
        } else {
            http_response_code(401);
            return array("status" => "error", "message" => "Incorrect username or password");
        }
    }

    public function changePassword($d) {
        $username = $d->username ?? null;
        $newPassword = $d->new_password ?? $d->newpword ?? null;

        if (!$username || !$newPassword) {
            return ["status" => "error", "message" => "Username and new password are required"];
        }

        try {
            $hashedPassword = $this->encryptPassword($newPassword);
            $sql = "UPDATE tbl_accounts SET fld_pword = ? WHERE fld_username = ?";
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute([$hashedPassword, $username]);

            if ($stmt->rowCount() > 0) {
                return [
                    "status" => "success",
                    "message" => "Password updated successfully"
                ];
            } else {
                return [
                    "status" => "error",
                    "message" => "User not found or password unchanged"
                ];
            }
        } catch (Exception $e) {
            return [
                "status" => "error",
                "message" => $e->getMessage()
            ];
        }
    }

    private function generateJWT($payload) {
        $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
        $payload = json_encode(['data' => $payload, 'exp' => time() + (60 * 60 * 24)]);
        $base64UrlHeader = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($header));
        $base64UrlPayload = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($payload));
        $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, $this->key, true);
        $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
        return $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
    }

    private function checkPassword($pword, $existingHash) {
        // Modern PHP password_verify is better, but keeping your logic compatible
        if (password_verify($pword, $existingHash)) {
            return true;
        }
        $hash = crypt($pword, $existingHash);
        return hash_equals($existingHash, $hash);
    }

    private function encryptPassword($pword) {
        return password_hash($pword, PASSWORD_BCRYPT);
    }

    private function generateSalt($len) {
        $urs = md5(uniqid(mt_rand(), true));
        $urs = base64_encode($urs);
        $urs = str_replace("+", ".", $urs);
        return substr($urs, 0, $len);
    }

    public function validateToken($token) {
        try {
            $parts = explode('.', $token);
            if (count($parts) !== 3) return false;

            $header = $parts[0];
            $payload = $parts[1];
            $signature = $parts[2];

            $validSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode(hash_hmac('sha256', $header . "." . $payload, $this->key, true)));

            if ($signature !== $validSignature) return false;

            $decoded = json_decode(base64_decode(str_replace(['-', '_'], ['+', '/'], $payload)), true);
            if ($decoded['exp'] < time()) return false;

            return $decoded['data'];
        } catch (Exception $e) {
            return false;
        }
    }
}
