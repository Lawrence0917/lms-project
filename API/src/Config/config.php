<?php
// Load environment variables if not already loaded
if (!isset($_ENV['ENCRYPTION_KEY'])) {
    $dotenv = Dotenv\Dotenv::createImmutable(__DIR__);
    $dotenv->load();
}

if (!defined('ENCRYPTION_KEY')) {
    define('ENCRYPTION_KEY', hex2bin($_ENV['ENCRYPTION_KEY']));
}
