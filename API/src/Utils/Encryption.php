<?php

namespace App\Utils;

class Encryption {
    private static $method = 'aes-256-gcm';

    /**
     * Encrypts data and returns an array with the cipher, iv, and tag
     */
    public static function encrypt($data) {
        if (empty($data)) return null;
        
        $iv = openssl_random_pseudo_bytes(12);
        $tag = '';
        $cipher = openssl_encrypt(
            $data,
            self::$method,
            ENCRYPTION_KEY,
            OPENSSL_RAW_DATA,
            $iv,
            $tag
        );

        if ($cipher === false) {
            throw new Exception("Encryption failed");
        }

        return [
            'cipher' => base64_encode($cipher),
            'iv' => base64_encode($iv),
            'tag' => base64_encode($tag)
        ];
    }

    /**
     * Decrypts data using individual cipher, iv, and tag
     */
    public static function decrypt($cipher, $iv, $tag) {
        if (empty($cipher) || empty($iv) || empty($tag)) return null;

        $decrypted = openssl_decrypt(
            base64_decode($cipher),
            self::$method,
            ENCRYPTION_KEY,
            OPENSSL_RAW_DATA,
            base64_decode($iv),
            base64_decode($tag)
        );

        if ($decrypted === false) {
            return "Error: Decryption failed";
        }

        return $decrypted;
    }
}
