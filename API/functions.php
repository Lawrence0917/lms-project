<?php
function execQuery($sql, $params, $pdo){
  $data = [];
  $stmt = $pdo->prepare($sql);
  try {
    $stmt->execute($params);
    if($stmt->rowCount() > 0 ) {
      if($res=$stmt->fetchAll()) {
        $data = $res;
      }
    }
    $stmt->closeCursor();
  } catch (\Throwable $th) {
    http_response_code(403);
  }
  return $data;
}

function encryptData($dt) {
    $key = $_ENV['ENCRYPTION_KEY'];
    $iv = openssl_random_pseudo_bytes(openssl_cipher_iv_length('aes-256-cbc'));
    $encrypted = openssl_encrypt($dt, 'aes-256-cbc', $key, 0, $iv);
    return base64_encode($encrypted . '::' . $iv);
}

function decryptData($dt) {
    $key = $_ENV['ENCRYPTION_KEY'];
    list($encrypted_data, $iv) = explode('::', base64_decode($dt), 2);
    return openssl_decrypt($encrypted_data, 'aes-256-cbc', $key, 0, $iv);
}