<?php
// api/login.php
// API untuk login user dan admin

session_start();
require_once '../config/database.php';

// Set headers
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Hanya terima POST request
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Method not allowed');
}

try {
    // Ambil data input
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Jika data dari form (multipart/form-data)
    if (!$input) {
        $input = $_POST;
    }
    
    $nama = validateInput($input['nama'] ?? '');
    $bidang = validateInput($input['bidang'] ?? '');
    $password = $input['password'] ?? '';
    
    // Validasi input
    if (empty($nama)) {
        jsonResponse(false, 'Nama lengkap harus diisi');
    }
    
    if (empty($bidang)) {
        jsonResponse(false, 'Bidang harus dipilih');
    }
    
    $conn = getDBConnection();
    
    // Cek apakah ini login admin
    if ($bidang === 'Admin') {
        if (empty($password)) {
            jsonResponse(false, 'Password admin harus diisi');
        }
        
        // Validasi admin
        $stmt = $conn->prepare("
            SELECT id, nama, bidang, role 
            FROM users 
            WHERE bidang = 'Admin' AND role = 'admin' AND password = ?
        ");
        $stmt->execute([$password]);
        $admin = $stmt->fetch();
        
        if (!$admin) {
            jsonResponse(false, 'Password admin salah');
        }
        
        // Set session admin
        $_SESSION['user_id'] = $admin['id'];
        $_SESSION['nama'] = $admin['nama'];
        $_SESSION['bidang'] = $admin['bidang'];
        $_SESSION['role'] = $admin['role'];
        
        // Log aktivitas
        logActivity($admin['id'], 'Login Admin', 'Admin berhasil login');
        
        jsonResponse(true, 'Login admin berhasil', [
            'user' => [
                'id' => $admin['id'],
                'nama' => $admin['nama'],
                'bidang' => $admin['bidang'],
                'role' => $admin['role']
            ],
            'redirect' => 'admin.html'
        ]);
        
    } else {
        // Login user biasa
        // Cek apakah user sudah ada
        $stmt = $conn->prepare("
            SELECT id, nama, bidang, role 
            FROM users 
            WHERE nama = ? AND bidang = ? AND role = 'user'
        ");
        $stmt->execute([$nama, $bidang]);
        $user = $stmt->fetch();
        
        if (!$user) {
            // Buat user baru jika belum ada
            $stmt = $conn->prepare("
                INSERT INTO users (nama, bidang, role) 
                VALUES (?, ?, 'user')
            ");
            $stmt->execute([$nama, $bidang]);
            
            $user_id = $conn->lastInsertId();
            
            // Log aktivitas
            logActivity($user_id, 'Registrasi User', 'User baru mendaftar: ' . $nama);
            
        } else {
            $user_id = $user['id'];
        }
        
        // Set session user
        $_SESSION['user_id'] = $user_id;
        $_SESSION['nama'] = $nama;
        $_SESSION['bidang'] = $bidang;
        $_SESSION['role'] = 'user';
        
        // Log aktivitas
        logActivity($user_id, 'Login User', 'User berhasil login');
        
        jsonResponse(true, 'Login berhasil', [
            'user' => [
                'id' => $user_id,
                'nama' => $nama,
                'bidang' => $bidang,
                'role' => 'user'
            ],
            'redirect' => 'user.html'
        ]);
    }
    
} catch (Exception $e) {
    error_log("Login error: " . $e->getMessage());
    jsonResponse(false, 'Terjadi kesalahan sistem: ' . $e->getMessage());
}
?>