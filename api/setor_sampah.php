<?php
// api/setor_sampah.php
// API untuk menyimpan data setoran sampah

session_start();
require_once '../config/database.php';

// Set headers
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET');
header('Access-Control-Allow-Headers: Content-Type');

// Cek apakah user sudah login
if (!isset($_SESSION['user_id'])) {
    jsonResponse(false, 'Silakan login terlebih dahulu');
}

$method = $_SERVER['REQUEST_METHOD'];

try {
    $conn = getDBConnection();
    
    if ($method === 'POST') {
        // Simpan data setoran baru
        
        // Validasi input
        $tanggal = validateInput($_POST['tanggal'] ?? '');
        $jenis_sampah = validateInput($_POST['jenis_sampah'] ?? '');
        $berat = floatval($_POST['berat'] ?? 0);
        
        if (empty($tanggal)) {
            jsonResponse(false, 'Tanggal harus diisi');
        }
        
        if (empty($jenis_sampah)) {
            jsonResponse(false, 'Jenis sampah harus dipilih');
        }
        
        if ($berat <= 0) {
            jsonResponse(false, 'Berat sampah harus lebih dari 0');
        }
        
        if (!isset($_FILES['foto']) || $_FILES['foto']['error'] !== UPLOAD_ERR_OK) {
            jsonResponse(false, 'Foto sampah harus diupload');
        }
        
        // Upload foto
        try {
            $filename = uploadFile($_FILES['foto']);
        } catch (Exception $e) {
            jsonResponse(false, 'Error upload foto: ' . $e->getMessage());
        }
        
        // Ambil data jenis sampah untuk menghitung poin
        $stmt = $conn->prepare("SELECT id, poin_per_kg FROM jenis_sampah WHERE nama = ?");
        $stmt->execute([$jenis_sampah]);
        $jenis_data = $stmt->fetch();
        
        if (!$jenis_data) {
            jsonResponse(false, 'Jenis sampah tidak valid');
        }
        
        // Hitung poin
        $poin = $berat * $jenis_data['poin_per_kg'];
        
        // Simpan ke database
        $stmt = $conn->prepare("
            INSERT INTO setoran (user_id, tanggal, jenis_sampah_id, berat, poin, foto, status) 
            VALUES (?, ?, ?, ?, ?, ?, 'pending')
        ");
        
        $stmt->execute([
            $_SESSION['user_id'],
            $tanggal,
            $jenis_data['id'],
            $berat,
            $poin,
            $filename
        ]);
        
        $setoran_id = $conn->lastInsertId();
        
        // Log aktivitas
        logActivity($_SESSION['user_id'], 'Setor Sampah', 
            "Mengajukan setoran: {$jenis_sampah} {$berat}kg");
        
        jsonResponse(true, 'Data setoran berhasil disimpan dan menunggu persetujuan admin', [
            'id' => $setoran_id,
            'poin' => $poin
        ]);
        
    } elseif ($method === 'GET') {
        // Ambil data setoran user
        
        $action = $_GET['action'] ?? 'riwayat';
        
        if ($action === 'riwayat') {
            // Ambil riwayat setoran user yang sudah approved
            $stmt = $conn->prepare("
                SELECT s.*, js.nama as jenis_sampah_nama
                FROM setoran s
                JOIN jenis_sampah js ON s.jenis_sampah_id = js.id
                WHERE s.user_id = ? AND s.status = 'approved'
                ORDER BY s.tanggal DESC, s.created_at DESC
            ");
            $stmt->execute([$_SESSION['user_id']]);
            $riwayat = $stmt->fetchAll();
            
            jsonResponse(true, 'Data riwayat berhasil diambil', $riwayat);
            
        } elseif ($action === 'rekap') {
            // Ambil rekap total user
            $stmt = $conn->prepare("
                SELECT 
                    COUNT(*) as total_setoran,
                    COALESCE(SUM(berat), 0) as total_berat,
                    COALESCE(SUM(poin), 0) as total_poin
                FROM setoran 
                WHERE user_id = ? AND status = 'approved'
            ");
            $stmt->execute([$_SESSION['user_id']]);
            $total = $stmt->fetch();
            
            // Ambil rekap per jenis sampah
            $stmt = $conn->prepare("
                SELECT 
                    js.nama as jenis_sampah,
                    COALESCE(SUM(s.berat), 0) as total_berat,
                    COALESCE(SUM(s.poin), 0) as total_poin
                FROM jenis_sampah js
                LEFT JOIN setoran s ON js.id = s.jenis_sampah_id 
                    AND s.user_id = ? AND s.status = 'approved'
                GROUP BY js.id, js.nama
                HAVING total_berat > 0
                ORDER BY total_poin DESC
            ");
            $stmt->execute([$_SESSION['user_id']]);
            $per_jenis = $stmt->fetchAll();
            
            jsonResponse(true, 'Data rekap berhasil diambil', [
                'total' => $total,
                'per_jenis' => $per_jenis
            ]);
            
        } elseif ($action === 'pending') {
            // Ambil data setoran yang masih pending
            $stmt = $conn->prepare("
                SELECT s.*, js.nama as jenis_sampah_nama
                FROM setoran s
                JOIN jenis_sampah js ON s.jenis_sampah_id = js.id
                WHERE s.user_id = ? AND s.status = 'pending'
                ORDER BY s.created_at DESC
            ");
            $stmt->execute([$_SESSION['user_id']]);
            $pending = $stmt->fetchAll();
            
            jsonResponse(true, 'Data pending berhasil diambil', $pending);
        }
    }
    
} catch (Exception $e) {
    error_log("Setor sampah error: " . $e->getMessage());
    jsonResponse(false, 'Terjadi kesalahan sistem: ' . $e->getMessage());
}
?>