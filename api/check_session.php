<?php
// api/check_session.php
// API untuk mengecek status session

session_start();
require_once '../config/database.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

try {
    if (isset($_SESSION['user_id']) && isset($_SESSION['nama'])) {
        jsonResponse(true, 'Session active', [
            'user_id' => $_SESSION['user_id'],
            'nama' => $_SESSION['nama'],
            'bidang' => $_SESSION['bidang'],
            'role' => $_SESSION['role']
        ]);
    } else {
        jsonResponse(false, 'No active session');
    }
    
} catch (Exception $e) {
    jsonResponse(false, 'Session check failed');
}
?>