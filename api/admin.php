<?php
// api/admin.php
// API untuk dashboard admin

session_start();
require_once '../config/database.php';

// Set headers
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT');
header('Access-Control-Allow-Headers: Content-Type');

// Cek apakah user adalah admin
if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'admin') {
    jsonResponse(false, 'Akses ditolak. Halaman khusus admin.');
}

$method = $_SERVER['REQUEST_METHOD'];

try {
    $conn = getDBConnection();
    
    if ($method === 'GET') {
        $action = $_GET['action'] ?? 'stats';
        
        switch ($action) {
            case 'stats':
                // Statistik keseluruhan
                $stmt = $conn->prepare("
                    SELECT 
                        COUNT(*) as total_setoran,
                        COALESCE(SUM(berat), 0) as total_berat,
                        COALESCE(SUM(poin), 0) as total_poin,
                        COUNT(DISTINCT user_id) as total_user
                    FROM setoran 
                    WHERE status = 'approved'
                ");
                $stmt->execute();
                $stats = $stmt->fetch();
                
                // Hitung setoran pending
                $stmt = $conn->prepare("SELECT COUNT(*) as pending_count FROM setoran WHERE status = 'pending'");
                $stmt->execute();
                $pending = $stmt->fetch();
                
                $stats['pending_count'] = $pending['pending_count'];
                
                jsonResponse(true, 'Statistik berhasil diambil', $stats);
                break;
                
            case 'pending':
                // Data setoran yang menunggu persetujuan
                $stmt = $conn->prepare("
                    SELECT 
                        s.*,
                        u.nama as user_nama,
                        u.bidang as user_bidang,
                        js.nama as jenis_sampah_nama
                    FROM setoran s
                    JOIN users u ON s.user_id = u.id
                    JOIN jenis_sampah js ON s.jenis_sampah_id = js.id
                    WHERE s.status = 'pending'
                    ORDER BY s.created_at ASC
                ");
                $stmt->execute();
                $pending_data = $stmt->fetchAll();
                
                jsonResponse(true, 'Data pending berhasil diambil', $pending_data);
                break;
                
            case 'riwayat':
                // Riwayat semua setoran
                $bulan = $_GET['bulan'] ?? '';
                $search = $_GET['search'] ?? '';
                
                $sql = "
                    SELECT 
                        s.*,
                        u.nama as user_nama,
                        u.bidang as user_bidang,
                        js.nama as jenis_sampah_nama
                    FROM setoran s
                    JOIN users u ON s.user_id = u.id
                    JOIN jenis_sampah js ON s.jenis_sampah_id = js.id
                    WHERE s.status = 'approved'
                ";
                
                $params = [];
                
                if (!empty($bulan)) {
                    $sql .= " AND MONTH(s.tanggal) = ?";
                    $params[] = $bulan;
                }
                
                if (!empty($search)) {
                    $sql .= " AND u.nama LIKE ?";
                    $params[] = "%$search%";
                }
                
                $sql .= " ORDER BY s.tanggal DESC, s.created_at DESC";
                
                $stmt = $conn->prepare($sql);
                $stmt->execute($params);
                $riwayat = $stmt->fetchAll();
                
                jsonResponse(true, 'Data riwayat berhasil diambil', $riwayat);
                break;
                
            case 'laporan':
                // Laporan bulanan
                $bulan = $_GET['bulan'] ?? '';
                
                // Rekap per bidang
                $sql_bidang = "
                    SELECT 
                        u.bidang,
                        COUNT(DISTINCT u.id) as jumlah_user,
                        COUNT(s.id) as total_setoran,
                        COALESCE(SUM(s.berat), 0) as total_berat,
                        COALESCE(SUM(s.poin), 0) as total_poin
                    FROM users u
                    LEFT JOIN setoran s ON u.id = s.user_id AND s.status = 'approved'
                    WHERE u.role = 'user'
                ";
                
                $params_bidang = [];
                
                if (!empty($bulan)) {
                    $sql_bidang .= " AND MONTH(s.tanggal) = ?";
                    $params_bidang[] = $bulan;
                }
                
                $sql_bidang .= " GROUP BY u.bidang ORDER BY total_poin DESC";
                
                $stmt = $conn->prepare($sql_bidang);
                $stmt->execute($params_bidang);
                $rekap_bidang = $stmt->fetchAll();
                
                // Rekap per jenis sampah
                $sql_jenis = "
                    SELECT 
                        js.nama as jenis_sampah,
                        COUNT(s.id) as total_setoran,
                        COALESCE(SUM(s.berat), 0) as total_berat,
                        COALESCE(SUM(s.poin), 0) as total_poin
                    FROM jenis_sampah js
                    LEFT JOIN setoran s ON js.id = s.jenis_sampah_id AND s.status = 'approved'
                ";
                
                $params_jenis = [];
                
                if (!empty($bulan)) {
                    $sql_jenis .= " WHERE MONTH(s.tanggal) = ?";
                    $params_jenis[] = $bulan;
                }
                
                $sql_jenis .= " GROUP BY js.id, js.nama ORDER BY total_poin DESC";
                
                $stmt = $conn->prepare($sql_jenis);
                $stmt->execute($params_jenis);
                $rekap_jenis = $stmt->fetchAll();
                
                jsonResponse(true, 'Data laporan berhasil diambil', [
                    'rekap_bidang' => $rekap_bidang,
                    'rekap_jenis' => $rekap_jenis
                ]);
                break;
                
            case 'ranking':
                // Ranking user berdasarkan poin
                $bulan = $_GET['bulan'] ?? '';
                
                $sql = "
                    SELECT 
                        u.id,
                        u.nama,
                        u.bidang,
                        COUNT(s.id) as total_setoran,
                        COALESCE(SUM(s.berat), 0) as total_berat,
                        COALESCE(SUM(s.poin), 0) as total_poin
                    FROM users u
                    LEFT JOIN setoran s ON u.id = s.user_id AND s.status = 'approved'
                    WHERE u.role = 'user'
                ";
                
                $params = [];
                
                if (!empty($bulan)) {
                    $sql .= " AND MONTH(s.tanggal) = ?";
                    $params[] = $bulan;
                }
                
                $sql .= " GROUP BY u.id, u.nama, u.bidang ORDER BY total_poin DESC, total_berat DESC LIMIT 50";
                
                $stmt = $conn->prepare($sql);
                $stmt->execute($params);
                $ranking = $stmt->fetchAll();
                
                jsonResponse(true, 'Data ranking berhasil diambil', $ranking);
                break;
        }
        
    } elseif ($method === 'POST') {
        // Approve atau reject setoran
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!$input) {
            $input = $_POST;
        }
        
        $action = $input['action'] ?? '';
        $setoran_id = intval($input['setoran_id'] ?? 0);
        $catatan = validateInput($input['catatan'] ?? '');
        
        if (empty($action) || !in_array($action, ['approve', 'reject'])) {
            jsonResponse(false, 'Aksi tidak valid');
        }
        
        if ($setoran_id <= 0) {
            jsonResponse(false, 'ID setoran tidak valid');
        }
        
        // Cek apakah setoran ada dan masih pending
        $stmt = $conn->prepare("
            SELECT s.*, u.nama as user_nama, js.nama as jenis_sampah_nama
            FROM setoran s
            JOIN users u ON s.user_id = u.id
            JOIN jenis_sampah js ON s.jenis_sampah_id = js.id
            WHERE s.id = ? AND s.status = 'pending'
        ");
        $stmt->execute([$setoran_id]);
        $setoran = $stmt->fetch();
        
        if (!$setoran) {
            jsonResponse(false, 'Setoran tidak ditemukan atau sudah diproses');
        }
        
        // Update status setoran
        $new_status = ($action === 'approve') ? 'approved' : 'rejected';
        
        $stmt = $conn->prepare("
            UPDATE setoran 
            SET status = ?, catatan = ?, approved_by = ?, approved_at = NOW() 
            WHERE id = ?
        ");
        $stmt->execute([$new_status, $catatan, $_SESSION['user_id'], $setoran_id]);
        
        // Log aktivitas
        $log_message = ($action === 'approve') 
            ? "Menyetujui setoran: {$setoran['user_nama']} - {$setoran['jenis_sampah_nama']} {$setoran['berat']}kg"
            : "Menolak setoran: {$setoran['user_nama']} - {$setoran['jenis_sampah_nama']} {$setoran['berat']}kg";
            
        logActivity($_SESSION['user_id'], 'Review Setoran', $log_message);
        
        $message = ($action === 'approve') 
            ? 'Setoran berhasil disetujui' 
            : 'Setoran berhasil ditolak';
            
        jsonResponse(true, $message);
    }
    
} catch (Exception $e) {
    error_log("Admin API error: " . $e->getMessage());
    jsonResponse(false, 'Terjadi kesalahan sistem: ' . $e->getMessage());
}
?>