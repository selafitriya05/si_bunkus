<?php
// api/logout.php
// API untuk logout user/admin

session_start();
require_once '../config/database.php';

// Set headers
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

try {
    if (isset($_SESSION['user_id'])) {
        // Log aktivitas logout
        logActivity($_SESSION['user_id'], 'Logout', 
            $_SESSION['role'] === 'admin' ? 'Admin logout' : 'User logout');
        
        // Hapus semua session
        session_unset();
        session_destroy();
        
        jsonResponse(true, 'Logout berhasil');
    } else {
        jsonResponse(false, 'Tidak ada session yang aktif');
    }
    
} catch (Exception $e) {
    error_log("Logout error: " . $e->getMessage());
    jsonResponse(false, 'Terjadi kesalahan saat logout');
}
?>