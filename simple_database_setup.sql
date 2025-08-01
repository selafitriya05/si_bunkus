-- Setup Database SI BUNKUS - Versi Sederhana
-- Jalankan satu per satu di phpMyAdmin

-- 1. BUAT DATABASE DULU
-- Klik "New" di phpMyAdmin, buat database dengan nama: si_bunkus
-- Atau jalankan query ini:
CREATE DATABASE si_bunkus;

-- 2. PILIH DATABASE si_bunkus
-- Klik database si_bunkus di sidebar kiri phpMyAdmin
-- Atau jalankan query ini:
USE si_bunkus;

-- 3. BUAT TABEL users
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(255) NOT NULL,
    bidang VARCHAR(100) NOT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    password VARCHAR(255) NULL,
    email VARCHAR(255) NULL,
    foto_profil VARCHAR(255) NULL,
    status ENUM('active', 'inactive') DEFAULT 'active',
    total_poin DECIMAL(10,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 4. BUAT TABEL jenis_sampah
CREATE TABLE jenis_sampah (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    deskripsi TEXT NULL,
    poin_per_kg DECIMAL(5,2) DEFAULT 1.00,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 5. BUAT TABEL setoran_sampah
CREATE TABLE setoran_sampah (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    jenis_sampah_id INT NOT NULL,
    tanggal DATE NOT NULL,
    berat DECIMAL(8,2) NOT NULL,
    poin DECIMAL(8,2) NOT NULL,
    foto VARCHAR(255) NOT NULL,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    catatan_admin TEXT NULL,
    admin_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    approved_at TIMESTAMP NULL,
    rejected_at TIMESTAMP NULL
);

-- 6. BUAT TABEL log_aktivitas
CREATE TABLE log_aktivitas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    aktivitas VARCHAR(255) NOT NULL,
    detail TEXT NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. INSERT DATA ADMIN DEFAULT
INSERT INTO users (nama, bidang, role, password) VALUES 
('Administrator', 'Admin', 'admin', 'admin123');

-- 8. INSERT DATA JENIS SAMPAH
INSERT INTO jenis_sampah (nama, deskripsi, poin_per_kg) VALUES
('Plastik', 'Botol plastik, kemasan, dll', 2.00),
('Kertas', 'Kertas bekas, koran, kardus', 1.50),
('Logam', 'Kaleng, aluminium, besi', 3.00),
('Kaca', 'Botol kaca, pecahan kaca', 1.00),
('Organik', 'Sisa makanan, daun, ranting', 0.50),
('Elektronik', 'Barang elektronik bekas', 5.00),
('Kain', 'Pakaian bekas, kain perca', 1.20),
('Minyak Jelantah', 'Minyak goreng bekas', 2.50);

-- 9. INSERT BEBERAPA USER SAMPLE
INSERT INTO users (nama, bidang, role) VALUES
('Budi Santoso', 'Kesehatan Lingkungan', 'user'),
('Siti Nurhaliza', 'IFK', 'user'),
('Ahmad Dahlan', 'P2PM', 'user'),
('Dewi Sartika', 'Promkes', 'user');