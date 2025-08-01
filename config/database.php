<?php
// config/database.php
// Konfigurasi Database untuk SI BUNKUS

class Database {
    private $host = 'localhost';
    private $db_name = 'si_bunkus';
    private $username = 'root'; // Sesuaikan dengan username database Anda
    private $password = '';     // Sesuaikan dengan password database Anda
    private $conn;

    // Mendapatkan koneksi database
    public function getConnection() {
        $this->conn = null;

        try {
            $this->conn = new PDO(
                "mysql:host=" . $this->host . ";dbname=" . $this->db_name . ";charset=utf8",
                $this->username,
                $this->password
            );
            
            // Set error mode
            $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            
            // Set default fetch mode
            $this->conn->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
            
        } catch(PDOException $e) {
            echo "Connection error: " . $e->getMessage();
            die();
        }

        return $this->conn;
    }

    // Test koneksi
    public function testConnection() {
        $conn = $this->getConnection();
        if ($conn) {
            return true;
        }
        return false;
    }

    // Close connection
    public function closeConnection() {
        $this->conn = null;
    }
}

// Fungsi helper untuk mendapatkan koneksi
function getDBConnection() {
    $database = new Database();
    return $database->getConnection();
}

// Fungsi untuk log aktivitas
function logActivity($user_id, $aktivitas, $detail = null) {
    try {
        $conn = getDBConnection();
        $ip_address = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        
        $stmt = $conn->prepare("
            INSERT INTO log_aktivitas (user_id, aktivitas, detail, ip_address) 
            VALUES (?, ?, ?, ?)
        ");
        
        $stmt->execute([$user_id, $aktivitas, $detail, $ip_address]);
        
    } catch(Exception $e) {
        error_log("Error logging activity: " . $e->getMessage());
    }
}

// Fungsi untuk response JSON
function jsonResponse($success, $message, $data = null) {
    header('Content-Type: application/json');
    echo json_encode([
        'success' => $success,
        'message' => $message,
        'data' => $data,
        'timestamp' => date('Y-m-d H:i:s')
    ]);
    exit;
}

// Fungsi untuk validasi input
function validateInput($data) {
    return htmlspecialchars(strip_tags(trim($data)));
}

// Fungsi untuk upload file
function uploadFile($file, $allowed_types = ['jpg', 'jpeg', 'png'], $max_size = 5242880) {
    if (!isset($file['tmp_name']) || empty($file['tmp_name'])) {
        throw new Exception('No file uploaded');
    }

    // Check file size (default 5MB)
    if ($file['size'] > $max_size) {
        throw new Exception('File size too large. Maximum 5MB allowed.');
    }

    // Check file type
    $file_extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (!in_array($file_extension, $allowed_types)) {
        throw new Exception('Invalid file type. Only ' . implode(', ', $allowed_types) . ' allowed.');
    }

    // Generate unique filename
    $new_filename = uniqid() . '_' . time() . '.' . $file_extension;
    $upload_path = 'uploads/' . $new_filename;

    // Create uploads directory if not exists
    if (!file_exists('uploads/')) {
        mkdir('uploads/', 0777, true);
    }

    // Move uploaded file
    if (move_uploaded_file($file['tmp_name'], $upload_path)) {
        return $new_filename;
    } else {
        throw new Exception('Failed to upload file');
    }
}

// Fungsi untuk format tanggal Indonesia
function formatTanggalIndo($tanggal) {
    $bulan = [
        1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
        5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
        9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember'
    ];
    
    $timestamp = strtotime($tanggal);
    $hari = date('d', $timestamp);
    $bulan_num = date('n', $timestamp);
    $tahun = date('Y', $timestamp);
    
    return $hari . ' ' . $bulan[$bulan_num] . ' ' . $tahun;
}

// Error handling
set_error_handler(function($severity, $message, $file, $line) {
    if (!(error_reporting() & $severity)) {
        return;
    }
    
    error_log("Error: $message in $file on line $line");
    
    if ($severity === E_ERROR || $severity === E_PARSE) {
        jsonResponse(false, 'Internal server error occurred');
    }
});

// Exception handling
set_exception_handler(function($exception) {
    error_log("Uncaught exception: " . $exception->getMessage());
    jsonResponse(false, 'An unexpected error occurred');
});
?>