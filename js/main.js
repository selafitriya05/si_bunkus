// SI BUNKUS - Main JavaScript dengan Backend Integration

// ===== GLOBAL VARIABLES =====
let currentUser = null;
let currentFilterMonth = '';
let currentRankingFilterMonth = '';

// ===== API HELPER FUNCTIONS =====
async function apiCall(endpoint, options = {}) {
    try {
        const response = await fetch(`api/${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        const data = await response.json();
        
        if (!data.success) {
            throw new Error(data.message);
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

async function apiUpload(endpoint, formData) {
    try {
        const response = await fetch(`api/${endpoint}`, {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (!data.success) {
            throw new Error(data.message);
        }
        
        return data;
    } catch (error) {
        console.error('Upload Error:', error);
        throw error;
    }
}

// ===== LOGIN FUNCTIONS =====
function initLogin() {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        // Set focus pada input nama
        document.getElementById('nama').focus();
        
        // Handle form submission
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const nama = document.getElementById('nama').value.trim();
            const bidang = document.getElementById('bidang').value;
            const password = document.getElementById('password')?.value || '';

            // Validasi
            if (!nama) {
                alert('Nama lengkap harus diisi!');
                document.getElementById('nama').focus();
                return;
            }

            if (!bidang) {
                alert('Seksi/Bidang harus dipilih!');
                document.getElementById('bidang').focus();
                return;
            }

            // Jika admin, harus ada password
            if (bidang === 'Admin' && !password) {
                alert('Password admin harus diisi!');
                return;
            }

            // Animasi loading
            const btn = document.querySelector('.login-btn');
            const originalText = btn.innerHTML;
            btn.innerHTML = 'Memproses...';
            btn.style.background = '#666';
            btn.disabled = true;
            
            try {
                const loginData = { nama, bidang };
                if (bidang === 'Admin') {
                    loginData.password = password;
                }
                
                const response = await apiCall('login.php', {
                    method: 'POST',
                    body: JSON.stringify(loginData)
                });
                
                // Simpan data user
                currentUser = response.data.user;
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
                
                // Redirect
                setTimeout(() => {
                    window.location.href = response.data.redirect;
                }, 1000);
                
            } catch (error) {
                alert('Error: ' + error.message);
                btn.innerHTML = originalText;
                btn.style.background = '';
                btn.disabled = false;
            }
        });

        // Add password field for admin
        const bidangSelect = document.getElementById('bidang');
        bidangSelect.addEventListener('change', function() {
            const existingPasswordField = document.getElementById('password-group');
            
            if (this.value === 'Admin') {
                if (!existingPasswordField) {
                    const passwordGroup = document.createElement('div');
                    passwordGroup.className = 'form-group';
                    passwordGroup.id = 'password-group';
                    passwordGroup.innerHTML = `
                        <label for="password">Password Admin</label>
                        <input type="password" id="password" name="password" required placeholder="Masukkan password admin">
                    `;
                    
                    bidangSelect.parentElement.insertAdjacentElement('afterend', passwordGroup);
                }
            } else {
                if (existingPasswordField) {
                    existingPasswordField.remove();
                }
            }
        });
    }
}

// ===== DASHBOARD USER FUNCTIONS =====
function initDashboardUser() {
    // Load user dari localStorage atau redirect ke login
    currentUser = JSON.parse(localStorage.getItem('currentUser'));
    
    if (!currentUser || currentUser.role !== 'user') {
        window.location.href = 'login.html';
        return;
    }

    // Load user info
    document.getElementById('userName').textContent = currentUser.nama;
    document.getElementById('userBidang').textContent = currentUser.bidang;

    // Set tanggal hari ini
    const tanggalInput = document.getElementById('tanggal');
    if (tanggalInput) {
        tanggalInput.value = new Date().toISOString().split('T')[0];
    }

    // Initialize file upload preview
    initFileUpload();
    
    // Initialize form submission
    initSetorForm();
    
    // Load initial data
    loadRiwayat();
    loadRekap();
}

// Navigation functions
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Remove active class from all nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Show selected section
    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.classList.add('active');
    }
    
    // Add active class to clicked nav item
    event.target.classList.add('active');

    // Update data when switching sections
    if (sectionName === 'riwayat') {
        loadRiwayat();
    } else if (sectionName === 'rekap') {
        loadRekap();
    }
}

// File upload preview
function initFileUpload() {
    const fotoInput = document.getElementById('foto');
    if (fotoInput) {
        fotoInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            const preview = document.getElementById('imagePreview');
            const label = document.querySelector('.file-upload-label');
            
            if (file) {
                // Validasi ukuran file (max 5MB)
                if (file.size > 5 * 1024 * 1024) {
                    alert('Ukuran file terlalu besar! Maksimal 5MB');
                    this.value = '';
                    return;
                }

                // Validasi tipe file
                if (!file.type.startsWith('image/')) {
                    alert('File harus berupa gambar!');
                    this.value = '';
                    return;
                }

                const reader = new FileReader();
                reader.onload = function(e) {
                    preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
                };
                reader.readAsDataURL(file);
                
                // Update label
                label.innerHTML = `
                    ✅ ${file.name}<br>
                    <small>Klik untuk ganti foto</small>
                `;
            } else {
                preview.innerHTML = '';
                label.innerHTML = `
                    📷 Klik disini untuk upload foto sampah<br>
                    <small>Format: JPG, PNG, maksimal 5MB</small>
                `;
            }
        });
    }
}

// Form submission
function initSetorForm() {
    const setorForm = document.getElementById('setorForm');
    if (setorForm) {
        setorForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const formData = new FormData(this);
            
            // Validasi
            if (!formData.get('tanggal') || !formData.get('jenis_sampah') || 
                !formData.get('berat') || !formData.get('foto').name) {
                alert('Semua field harus diisi!');
                return;
            }

            const berat = parseFloat(formData.get('berat'));
            if (berat <= 0) {
                alert('Berat sampah harus lebih dari 0!');
                return;
            }
            
            // Animasi loading
            const btn = document.querySelector('.submit-btn');
            const originalText = btn.innerHTML;
            btn.innerHTML = '📤 Mengirim...';
            btn.disabled = true;
            
            try {
                const response = await apiUpload('setor_sampah.php', formData);
                
                alert('Data setor sampah berhasil dikirim dan menunggu persetujuan admin!');
                
                // Reset form
                resetSetorForm();
                
            } catch (error) {
                alert('Error: ' + error.message);
            } finally {
                btn.innerHTML = originalText;
                btn.disabled = false;
            }
        });
    }
}

// Reset setor form
function resetSetorForm() {
    const form = document.getElementById('setorForm');
    if (form) {
        form.reset();
        
        // Reset image preview
        const preview = document.getElementById('imagePreview');
        if (preview) preview.innerHTML = '';
        
        // Reset file upload label
        const label = document.querySelector('.file-upload-label');
        if (label) {
            label.innerHTML = `
                📷 Klik disini untuk upload foto sampah<br>
                <small>Format: JPG, PNG, maksimal 5MB</small>
            `;
        }
        
        // Set today's date again
        const tanggalInput = document.getElementById('tanggal');
        if (tanggalInput) {
            tanggalInput.value = new Date().toISOString().split('T')[0];
        }
    }
}

// Load riwayat data
async function loadRiwayat() {
    const tbody = document.getElementById('riwayatData');
    if (!tbody) return;
    
    try {
        const response = await apiCall('setor_sampah.php?action=riwayat');
        const riwayat = response.data;
        
        if (riwayat.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #666;">Belum ada data setor sampah yang disetujui</td></tr>';
            return;
        }
        
        tbody.innerHTML = riwayat.map((item, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${formatDate(item.tanggal)}</td>
                <td>${item.jenis_sampah_nama}</td>
                <td>${parseFloat(item.berat).toFixed(1)}</td>
                <td>${parseFloat(item.poin).toFixed(1)}</td>
                <td>📷 ${item.foto}</td>
            </tr>
        `).join('');
        
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #f44336;">Error loading data</td></tr>';
        console.error('Error loading riwayat:', error);
    }
}

// Load rekap data
async function loadRekap() {
    try {
        const response = await apiCall('setor_sampah.php?action=rekap');
        const data = response.data;
        
        // Update stat cards
        document.getElementById('totalBerat').textContent = parseFloat(data.total.total_berat).toFixed(1);
        document.getElementById('totalPoin').textContent = parseFloat(data.total.total_poin).toFixed(1);
        document.getElementById('totalSetor').textContent = data.total.total_setoran;
        
        // Update rekap table
        const rekapTbody = document.getElementById('rekapData');
        if (!rekapTbody) return;
        
        if (data.per_jenis.length === 0) {
            rekapTbody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: #666;">Belum ada data untuk direkap</td></tr>';
            return;
        }
        
        rekapTbody.innerHTML = data.per_jenis.map(item => `
            <tr>
                <td>${item.jenis_sampah}</td>
                <td>${parseFloat(item.total_berat).toFixed(1)}</td>
                <td>${parseFloat(item.total_poin).toFixed(1)}</td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error('Error loading rekap:', error);
    }
}

// ===== DASHBOARD ADMIN FUNCTIONS =====
function initDashboardAdmin() {
    // Load user dari localStorage atau redirect ke login
    currentUser = JSON.parse(localStorage.getItem('currentUser'));
    
    if (!currentUser || currentUser.role !== 'admin') {
        alert('Akses ditolak! Halaman ini khusus untuk Admin.');
        window.location.href = 'login.html';
        return;
    }

    // Load admin info
    document.getElementById('userName').textContent = currentUser.nama;
    document.getElementById('userBidang').textContent = currentUser.bidang;

    // Load admin data
    loadAdminStats();
    loadPendingData();
}

// Admin navigation
function showAdminSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Remove active class from all nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Show selected section
    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.classList.add('active');
    }
    
    // Add active class to clicked nav item
    event.target.classList.add('active');

    // Load data based on section
    switch(sectionName) {
        case 'laporan':
            loadLaporanData();
            break;
        case 'riwayat':
            loadAllRiwayat();
            break;
        case 'tinjau':
            loadPendingData();
            break;
        case 'ranking':
            loadRankingData();
            break;
    }
}

// Load admin statistics
async function loadAdminStats() {
    try {
        const response = await apiCall('admin.php?action=stats');
        const stats = response.data;
        
        document.getElementById('adminTotalBerat').textContent = parseFloat(stats.total_berat).toFixed(1);
        document.getElementById('adminTotalPoin').textContent = parseFloat(stats.total_poin).toFixed(1);
        document.getElementById('adminTotalUser').textContent = stats.total_user;
        document.getElementById('adminTotalSetor').textContent = stats.total_setoran;
        document.getElementById('pendingCount').textContent = stats.pending_count;
        
        // Update pending notification
        const pendingNotifications = document.getElementById('pendingNotifications');
        if (stats.pending_count > 0) {
            pendingNotifications.innerHTML = `
                <div class="notification-item">
                    <span class="notification-text">Ada ${stats.pending_count} setoran yang menunggu persetujuan</span>
                    <span class="notification-count">${stats.pending_count}</span>
                </div>
            `;
        } else {
            pendingNotifications.innerHTML = '';
        }
        
    } catch (error) {
        console.error('Error loading admin stats:', error);
    }
}

// Load pending data
async function loadPendingData() {
    const tbody = document.getElementById('pendingData');
    if (!tbody) return;
    
    try {
        const response = await apiCall('admin.php?action=pending');
        const pendingData = response.data;
        
        if (pendingData.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: #666;">Tidak ada setoran yang menunggu persetujuan</td></tr>';
            return;
        }
        
        tbody.innerHTML = pendingData.map(item => `
            <tr>
                <td>${formatDate(item.created_at)}</td>
                <td>${item.user_nama}</td>
                <td>${item.user_bidang}</td>
                <td>${formatDate(item.tanggal)}</td>
                <td>${item.jenis_sampah_nama}</td>
                <td>${parseFloat(item.berat).toFixed(1)}</td>
                <td>${parseFloat(item.poin).toFixed(1)}</td>
                <td><button class="view-btn" onclick="viewImage('uploads/${item.foto}')">👁️ Lihat</button></td>
                <td>
                    <div class="action-buttons">
                        <button class="approve-btn" onclick="approveSetoran(${item.id})">✅ Setuju</button>
                        <button class="reject-btn" onclick="rejectSetoran(${item.id})">❌ Tolak</button>
                    </div>
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: #f44336;">Error loading data</td></tr>';
        console.error('Error loading pending data:', error);
    }
}

// Load laporan data
async function loadLaporanData() {
    try {
        const bulan = currentFilterMonth;
        const url = `admin.php?action=laporan${bulan ? `&bulan=${bulan}` : ''}`;
        const response = await apiCall(url);
        const data = response.data;
        
        // Load rekap per bidang
        const rekapBidangTbody = document.getElementById('rekapBidangData');
        if (rekapBidangTbody) {
            if (data.rekap_bidang.length === 0) {
                rekapBidangTbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #666;">Belum ada data</td></tr>';
            } else {
                rekapBidangTbody.innerHTML = data.rekap_bidang.map(item => `
                    <tr>
                        <td>${item.bidang}</td>
                        <td>${item.jumlah_user}</td>
                        <td>${item.total_setoran}</td>
                        <td>${parseFloat(item.total_berat).toFixed(1)}</td>
                        <td>${parseFloat(item.total_poin).toFixed(1)}</td>
                    </tr>
                `).join('');
            }
        }
        
        // Load rekap per jenis
        const rekapJenisTbody = document.getElementById('rekapJenisData');
        if (rekapJenisTbody) {
            if (data.rekap_jenis.length === 0) {
                rekapJenisTbody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: #666;">Belum ada data</td></tr>';
            } else {
                rekapJenisTbody.innerHTML = data.rekap_jenis.map(item => `
                    <tr>
                        <td>${item.jenis_sampah}</td>
                        <td>${item.total_setoran}</td>
                        <td>${parseFloat(item.total_berat).toFixed(1)}</td>
                        <td>${parseFloat(item.total_poin).toFixed(1)}</td>
                    </tr>
                `).join('');
            }
        }
        
    } catch (error) {
        console.error('Error loading laporan data:', error);
    }
}

// Load all riwayat
async function loadAllRiwayat() {
    const tbody = document.getElementById('allDataBody');
    if (!tbody) return;
    
    try {
        const response = await apiCall('admin.php?action=riwayat');
        const riwayat = response.data;
        
        if (riwayat.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: #666;">Belum ada data</td></tr>';
            return;
        }
        
        tbody.innerHTML = riwayat.map((item, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${item.user_nama}</td>
                <td>${item.user_bidang}</td>
                <td>${formatDate(item.tanggal)}</td>
                <td>${item.jenis_sampah_nama}</td>
                <td>${parseFloat(item.berat).toFixed(1)}</td>
                <td>${parseFloat(item.poin).toFixed(1)}</td>
                <td><span class="status-badge status-approved">Disetujui</span></td>
            </tr>
        `).join('');
        
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: #f44336;">Error loading data</td></tr>';
        console.error('Error loading riwayat:', error);
    }
}

// Load ranking data
async function loadRankingData() {
    try {
        const bulan = currentRankingFilterMonth;
        const url = `admin.php?action=ranking${bulan ? `&bulan=${bulan}` : ''}`;
        const response = await apiCall(url);
        const ranking = response.data;
        
        // Update podium
        const firstPlace = document.getElementById('firstPlace');
        const secondPlace = document.getElementById('secondPlace');
        const thirdPlace = document.getElementById('thirdPlace');
        
        // Reset podium
        [firstPlace, secondPlace, thirdPlace].forEach(place => {
            place.querySelector('.podium-name').textContent = '-';
            place.querySelector('.podium-points').textContent = '0 poin';
            place.querySelector('.podium-bidang').textContent = '-';
        });
        
        // Fill podium
        if (ranking.length > 0) {
            firstPlace.querySelector('.podium-name').textContent = ranking[0].nama;
            firstPlace.querySelector('.podium-points').textContent = parseFloat(ranking[0].total_poin).toFixed(1) + ' poin';
            firstPlace.querySelector('.podium-bidang').textContent = ranking[0].bidang;
        }
        
        if (ranking.length > 1) {
            secondPlace.querySelector('.podium-name').textContent = ranking[1].nama;
            secondPlace.querySelector('.podium-points').textContent = parseFloat(ranking[1].total_poin).toFixed(1) + ' poin';
            secondPlace.querySelector('.podium-bidang').textContent = ranking[1].bidang;
        }
        
        if (ranking.length > 2) {
            thirdPlace.querySelector('.podium-name').textContent = ranking[2].nama;
            thirdPlace.querySelector('.podium-points').textContent = parseFloat(ranking[2].total_poin).toFixed(1) + ' poin';
            thirdPlace.querySelector('.podium-bidang').textContent = ranking[2].bidang;
        }
        
        // Update ranking table
        const rankingTbody = document.getElementById('rankingData');
        if (rankingTbody) {
            if (ranking.length === 0) {
                rankingTbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #666;">Belum ada data ranking</td></tr>';
            } else {
                rankingTbody.innerHTML = ranking.map((item, index) => `
                    <tr>
                        <td><span class="ranking-number ranking-${index + 1}">${index + 1}</span></td>
                        <td>${item.nama}</td>
                        <td>${item.bidang}</td>
                        <td>${item.total_setoran}</td>
                        <td>${parseFloat(item.total_berat).toFixed(1)}</td>
                        <td>${parseFloat(item.total_poin).toFixed(1)}</td>
                    </tr>
                `).join('');
            }
        }
        
    } catch (error) {
        console.error('Error loading ranking data:', error);
    }
}

// Approve setoran
async function approveSetoran(setoran_id) {
    if (!confirm('Apakah Anda yakin ingin menyetujui setoran ini?')) {
        return;
    }
    
    try {
        await apiCall('admin.php', {
            method: 'POST',
            body: JSON.stringify({
                action: 'approve',
                setoran_id: setoran_id
            })
        });
        
        alert('Setoran berhasil disetujui!');
        
        // Reload data
        loadPendingData();
        loadAdminStats();
        
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

// Reject setoran
async function rejectSetoran(setoran_id) {
    const catatan = prompt('Alasan penolakan (opsional):');
    
    if (!confirm('Apakah Anda yakin ingin menolak setoran ini?')) {
        return;
    }
    
    try {
        await apiCall('admin.php', {
            method: 'POST',
            body: JSON.stringify({
                action: 'reject',
                setoran_id: setoran_id,
                catatan: catatan || ''
            })
        });
        
        alert('Setoran berhasil ditolak!');
        
        // Reload data
        loadPendingData();
        loadAdminStats();
        
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

// View image modal
function viewImage(imagePath) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'block';
    
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3 class="modal-title">Foto Sampah</h3>
                <span class="close">&times;</span>
            </div>
            <div class="modal-body">
                <img src="${imagePath}" alt="Foto Sampah" class="modal-image" style="width: 100%; max-width: 500px;">
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Close modal
    modal.querySelector('.close').onclick = function() {
        document.body.removeChild(modal);
    };
    
    modal.onclick = function(e) {
        if (e.target === modal) {
            document.body.removeChild(modal);
        }
    };
}

// Filter functions
function filterByMonth() {
    currentFilterMonth = document.getElementById('filterBulan').value;
    loadLaporanData();
}

function filterRankingByMonth() {
    currentRankingFilterMonth = document.getElementById('filterRankingBulan').value;
    loadRankingData();
}

function searchRiwayat() {
    const searchTerm = document.getElementById('searchRiwayat').value;
    // Implement search functionality
    // For now, just reload data
    loadAllRiwayat();
}

// Export to Excel
async function exportToExcel() {
    try {
        // Create CSV content
        const response = await apiCall('admin.php?action=riwayat');
        const data = response.data;
        
        if (data.length === 0) {
            alert('Tidak ada data untuk diekspor!');
            return;
        }
        
        const headers = ['No', 'Nama', 'Bidang', 'Tanggal', 'Jenis Sampah', 'Berat (kg)', 'Poin'];
        const csvContent = [
            headers.join(','),
            ...data.map((item, index) => [
                index + 1,
                `"${item.user_nama}"`,
                `"${item.user_bidang}"`,
                formatDate(item.tanggal),
                `"${item.jenis_sampah_nama}"`,
                parseFloat(item.berat).toFixed(1),
                parseFloat(item.poin).toFixed(1)
            ].join(','))
        ].join('\n');
        
        // Download file
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `data-bank-sampah-${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
        
    } catch (error) {
        alert('Error saat export: ' + error.message);
    }
}

// ===== UTILITY FUNCTIONS =====
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

// Logout function
async function logout() {
    if (confirm('Apakah Anda yakin ingin logout?')) {
        try {
            await apiCall('logout.php', { method: 'POST' });
            localStorage.removeItem('currentUser');
            window.location.href = 'login.html';
        } catch (error) {
            // Even if API call fails, still logout locally
            localStorage.removeItem('currentUser');
            window.location.href = 'login.html';
        }
    }
}

// Check session status
async function checkSession() {
    try {
        const response = await fetch('api/check_session.php');
        const data = await response.json();
        
        if (!data.success) {
            localStorage.removeItem('currentUser');
            window.location.href = 'login.html';
        }
    } catch (error) {
        console.error('Session check failed:', error);
    }
}

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    // Determine which page we're on and initialize accordingly
    const currentPage = window.location.pathname.split('/').pop();
    
    switch(currentPage) {
        case 'login.html':
        case '':
        case 'index.html':
            initLogin();
            break;
            
        case 'user.html':
        case 'dashboard-user.html':
            initDashboardUser();
            // Check session every 5 minutes
            setInterval(checkSession, 5 * 60 * 1000);
            break;
            
        case 'admin.html':
        case 'dashboard-admin.html':
            initDashboardAdmin();
            // Check session every 5 minutes
            setInterval(checkSession, 5 * 60 * 1000);
            break;
    }
    
    // Add body classes for styling
    if (currentPage === 'login.html' || currentPage === '' || currentPage === 'index.html') {
        document.body.classList.add('login-body');
    } else {
        document.body.classList.add('dashboard-body');
    }
});

// ===== ADDITIONAL EVENT LISTENERS =====
// Handle form input animations
document.addEventListener('focusin', function(e) {
    if (e.target.matches('input, select, textarea')) {
        e.target.parentElement.style.transform = 'scale(1.02)';
        e.target.parentElement.style.transition = 'transform 0.2s ease';
    }
});

document.addEventListener('focusout', function(e) {
    if (e.target.matches('input, select, textarea')) {
        e.target.parentElement.style.transform = 'scale(1)';
    }
});

// Handle button hover effects
document.addEventListener('mouseover', function(e) {
    if (e.target.matches('.submit-btn, .login-btn, .nav-item, .stat-card')) {
        e.target.style.transform = 'translateY(-2px)';
    }
});

document.addEventListener('mouseout', function(e) {
    if (e.target.matches('.submit-btn, .login-btn, .nav-item, .stat-card')) {
        e.target.style.transform = 'translateY(0px)';
    }
});

// Error handling for images
document.addEventListener('error', function(e) {
    if (e.target.tagName === 'IMG') {
        e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="%23f0f0f0"/><text x="50" y="50" text-anchor="middle" dy="0.3em" fill="%23999">No Image</text></svg>';
    }
}, true);