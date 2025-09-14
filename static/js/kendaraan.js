// Vehicle Management JavaScript Functions
let currentPage = 1;
let entriesPerPage = 20; // Default to 20
let sortState = { column: null, asc: true };

// Fungsi-fungsi aksi untuk tombol
function viewVehicle(vehicleId) {
    window.location.href = `/vehicle/${vehicleId}`;
}

function editVehicle(vehicleId) {
    let vehicleData = null;
    const editBtns = document.querySelectorAll('button[onclick^="editVehicle("]');
    for (const btn of editBtns) {
        if (btn.getAttribute('onclick').includes(`'${vehicleId}'`)) {
            const dataAttr = btn.getAttribute('data-vehicle');
            if (dataAttr) {
                try {
                    vehicleData = JSON.parse(dataAttr);
                } catch (e) {
                    console.error('Error parsing vehicle data:', e);
                }
            }
            break;
        }
    }
    if (!vehicleData) {
        alert('Data kendaraan tidak ditemukan!');
        return;
    }
    openEditModal(vehicleData);
}

function trackVehicle(vehicleId) {
    alert(`Tracking vehicle: ${vehicleId}`);
}

// Fungsi untuk inisialisasi modal dan form
function initializeModals() {
    const addVehicleBtn = document.getElementById('addVehicleBtn');
    const addFirstVehicleBtn = document.getElementById('addFirstVehicleBtn');
    const addVehicleModal = document.getElementById('addVehicleModal');
    const closeAddVehicle = document.getElementById('closeAddVehicle');
    const cancelAddVehicle = document.getElementById('cancelAddVehicle');
    const editVehicleModal = document.getElementById('editVehicleModal');
    const closeEditVehicle = document.getElementById('closeEditVehicle');
    const cancelEditVehicle = document.getElementById('cancelEditVehicle');

    if (addVehicleBtn) addVehicleBtn.onclick = () => addVehicleModal.classList.remove('hidden');
    if (addFirstVehicleBtn) addFirstVehicleBtn.onclick = () => addVehicleModal.classList.remove('hidden');
    if (closeAddVehicle) closeAddVehicle.onclick = () => addVehicleModal.classList.add('hidden');
    if (cancelAddVehicle) cancelAddVehicle.onclick = () => addVehicleModal.classList.add('hidden');
    if (closeEditVehicle) closeEditVehicle.onclick = () => editVehicleModal.classList.add('hidden');
    if (cancelEditVehicle) cancelEditVehicle.onclick = () => editVehicleModal.classList.add('hidden');
}

function initializeForms() {
    const addVehicleForm = document.getElementById('addVehicleForm');
    if (addVehicleForm) {
        addVehicleForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const form = e.target;
            const data = {
                kode_kendaraan: form.kode_kendaraan.value.trim(),
                kode_nopol: form.kode_nopol.value.trim(),
                jenis_kendaraan: form.jenis_kendaraan.value,
                max_berat_muatan_kg: parseInt(form.max_berat_muatan_kg.value),
                berat_paket_sekarang_kg: 0,
                sisa_berat_muatan_kg: parseInt(form.max_berat_muatan_kg.value),
                riwayat_perjalanan: [],
                nama_rute_utama_kendaraan: form.nama_rute_utama_kendaraan.value.trim(),
                rute: {
                    dari_lokasi_nama: form.dari_lokasi_nama.value.trim(),
                    dari_lokasi_hub_code: form.dari_lokasi_hub_code.value.trim(),
                    ke_lokasi_nama: form.ke_lokasi_nama.value.trim(),
                    ke_lokasi_tujuan_code: form.ke_lokasi_tujuan_code.value.trim()
                },
                jadwal: {
                    jam_berangkat: form.jam_berangkat.value,
                    estimasi_tiba: form.estimasi_tiba.value
                }
            };
            if (!data.kode_kendaraan || !data.kode_nopol || !data.jenis_kendaraan || 
                !data.max_berat_muatan_kg || !data.nama_rute_utama_kendaraan ||
                !data.rute.dari_lokasi_nama || !data.rute.dari_lokasi_hub_code ||
                !data.rute.ke_lokasi_nama || !data.rute.ke_lokasi_tujuan_code ||
                !data.jadwal.jam_berangkat || !data.jadwal.estimasi_tiba) {
                alert('Semua field wajib diisi!');
                return;
            }
            data.sisa_berat_muatan_kg = data.max_berat_muatan_kg - data.berat_paket_sekarang_kg;
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Adding...';
            submitBtn.disabled = true;
            try {
                const res = await fetch('/add_vehicle', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                if (!res.ok) {
                    throw new Error(`HTTP error! status: ${res.status}`);
                }
                const result = await res.json();
                if (result.success) {
                    alert('Kendaraan berhasil ditambahkan!');
                    window.location.reload();
                } else {
                    alert(result.message || 'Gagal menambah kendaraan');
                }
            } catch (err) {
                console.error('Error:', err);
                alert(`Gagal menambah kendaraan: ${err.message}`);
            } finally {
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            }
        });
    }
    const editVehicleForm = document.getElementById('editVehicleForm');
    if (editVehicleForm) {
        editVehicleForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const form = e.target;
            const data = {
                original_kode: form.original_kode.value,
                kode_kendaraan: form.kode_kendaraan.value.trim(),
                jenis_kendaraan: form.jenis_kendaraan.value,
                max_berat_muatan_kg: parseInt(form.max_berat_muatan_kg.value),
                kode_nopol: form.kode_nopol.value.trim(),
                nama_rute_utama_kendaraan: form.nama_rute_utama_kendaraan.value.trim(),
                rute: {
                    dari_lokasi_nama: form.dari_lokasi_nama.value.trim(),
                    dari_lokasi_hub_code: form.dari_lokasi_hub_code.value.trim(),
                    ke_lokasi_nama: form.ke_lokasi_nama.value.trim(),
                    ke_lokasi_tujuan_code: form.ke_lokasi_tujuan_code.value.trim()
                },
                jadwal: {
                    jam_berangkat: form.jam_berangkat.value,
                    estimasi_tiba: form.estimasi_tiba.value
                },
                status: form.status.value
            };
            if (!data.kode_kendaraan || !data.jenis_kendaraan || !data.max_berat_muatan_kg || !data.kode_nopol ||
                !data.nama_rute_utama_kendaraan || !data.rute.dari_lokasi_nama || !data.rute.dari_lokasi_hub_code ||
                !data.rute.ke_lokasi_nama || !data.rute.ke_lokasi_tujuan_code ||
                !data.jadwal.jam_berangkat || !data.jadwal.estimasi_tiba || !data.status) {
                alert('Semua field wajib diisi!');
                return;
            }
            try {
                const res = await fetch('/edit_vehicle', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                const result = await res.json();
                if (result.success) {
                    alert('Kendaraan berhasil diupdate!');
                    window.location.reload();
                } else {
                    alert(result.message || 'Gagal mengupdate kendaraan');
                }
            } catch (err) {
                console.error('Error:', err);
                alert('Gagal mengupdate kendaraan');
            }
        });
    }
}

function openEditModal(vehicleData) {
    const editOriginalKode = document.getElementById('editOriginalKode');
    const editKodeKendaraan = document.getElementById('editKodeKendaraan');
    const editKodeNopol = document.getElementById('editKodeNopol');
    const editJenisKendaraan = document.getElementById('editJenisKendaraan');
    const editMaxBerat = document.getElementById('editMaxBerat');
    const editNamaRuteUtama = document.getElementById('editNamaRuteUtama');
    const editDariLokasiNama = document.getElementById('editDariLokasiNama');
    const editDariLokasiHubCode = document.getElementById('editDariLokasiHubCode');
    const editKeLokasiNama = document.getElementById('editKeLokasiNama');
    const editKeLokasiTujuanCode = document.getElementById('editKeLokasiTujuanCode');
    const editJamBerangkat = document.getElementById('editJamBerangkat');
    const editEstimasiTiba = document.getElementById('editEstimasiTiba');
    const editStatus = document.getElementById('editStatus');
    const editVehicleModal = document.getElementById('editVehicleModal');
    
    if (editOriginalKode) editOriginalKode.value = vehicleData.kode_kendaraan || '';
    if (editKodeKendaraan) editKodeKendaraan.value = vehicleData.kode_kendaraan || '';
    if (editKodeNopol) editKodeNopol.value = vehicleData.kode_nopol || '';
    if (editJenisKendaraan) editJenisKendaraan.value = vehicleData.jenis_kendaraan || '';
    if (editMaxBerat) editMaxBerat.value = vehicleData.max_berat_muatan_kg || '';
    if (editNamaRuteUtama) editNamaRuteUtama.value = vehicleData.nama_rute_utama_kendaraan || '';
    if (vehicleData.rute && typeof vehicleData.rute === 'object') {
        if (editDariLokasiNama) editDariLokasiNama.value = vehicleData.rute.dari_lokasi_nama || '';
        if (editDariLokasiHubCode) editDariLokasiHubCode.value = vehicleData.rute.dari_lokasi_hub_code || '';
        if (editKeLokasiNama) editKeLokasiNama.value = vehicleData.rute.ke_lokasi_nama || '';
        if (editKeLokasiTujuanCode) editKeLokasiTujuanCode.value = vehicleData.rute.ke_lokasi_tujuan_code || '';
    } else {
        if (editDariLokasiNama) editDariLokasiNama.value = '';
        if (editDariLokasiHubCode) editDariLokasiHubCode.value = '';
        if (editKeLokasiNama) editKeLokasiNama.value = '';
        if (editKeLokasiTujuanCode) editKeLokasiTujuanCode.value = '';
    }
    if (vehicleData.jadwal && typeof vehicleData.jadwal === 'object') {
        if (editJamBerangkat) editJamBerangkat.value = vehicleData.jadwal.jam_berangkat || '';
        if (editEstimasiTiba) editEstimasiTiba.value = vehicleData.jadwal.estimasi_tiba || '';
    } else {
        if (editJamBerangkat) editJamBerangkat.value = '';
        if (editEstimasiTiba) editEstimasiTiba.value = '';
    }
    if (editStatus && vehicleData.status && vehicleData.status.status_kend) {
        editStatus.value = vehicleData.status.status_kend.toLowerCase();
    } else if (editStatus) {
        editStatus.value = 'available';
    }
    if (editVehicleModal) editVehicleModal.classList.remove('hidden');
}

function sortTableByColumn(column) {
    const tableBody = document.querySelector('tbody');
    const allRows = Array.from(tableBody.querySelectorAll('tr'));
    const nonEmptyRows = allRows.filter(row => !row.querySelector('td[colspan]'));
    
    // Check if there are no rows to sort
    if (nonEmptyRows.length === 0) {
        return;
    }

    if (sortState.column === column) {
        sortState.asc = !sortState.asc;
    } else {
        sortState.column = column;
        sortState.asc = true;
    }
    
    const headers = ['kendaraan', 'type', 'rute', 'jadwal', 'kapasitas', 'status'];
    const colIndex = headers.indexOf(column);

    nonEmptyRows.sort((a, b) => {
        let aVal = a.cells[colIndex].textContent.trim();
        let bVal = b.cells[colIndex].textContent.trim();
        
        // Handle numeric values
        if (!isNaN(aVal) && !isNaN(bVal)) {
            aVal = parseFloat(aVal);
            bVal = parseFloat(bVal);
        }

        if (sortState.asc) {
            return aVal > bVal ? 1 : -1;
        } else {
            return aVal < bVal ? 1 : -1;
        }
    });

    const sortedHtml = nonEmptyRows.map(row => row.outerHTML).join('');
    tableBody.innerHTML = sortedHtml;
    
    const perPageSelect = document.getElementById('entriesPerPage');
    entriesPerPage = perPageSelect.value === 'all' ? 999999 : parseInt(perPageSelect.value);
    
    updatePaginationDisplay(nonEmptyRows.length, Math.ceil(nonEmptyRows.length / entriesPerPage));
}

function getColumnIndex(column) {
    const headers = ['kendaraan', 'type', 'rute', 'jadwal', 'kapasitas', 'status'];
    return headers.indexOf(column);
}

function updatePaginationDisplay(totalEntries, totalPages) {
    const startEntry = totalEntries > 0 ? (currentPage - 1) * entriesPerPage + 1 : 0;
    const endEntry = Math.min(currentPage * entriesPerPage, totalEntries);
    
    const entriesEndSpan = document.getElementById('entriesEnd');
    const totalEntriesSpan = document.getElementById('totalEntries');
    
    if (entriesEndSpan) {
        entriesEndSpan.textContent = endEntry;
    }
    if (totalEntriesSpan) {
        totalEntriesSpan.textContent = totalEntries;
    }
    
    updatePaginationButtons(totalPages);
}

function updatePaginationButtons(totalPages) {
    const prevBtn = document.getElementById('prevPage');
    const nextBtn = document.getElementById('nextPage');
    const pageNumbers = document.getElementById('pageNumbers');

    if (!pageNumbers) return;

    prevBtn.disabled = currentPage <= 1;
    prevBtn.onclick = () => goToPage(currentPage - 1);
    nextBtn.disabled = currentPage >= totalPages;
    nextBtn.onclick = () => goToPage(currentPage + 1);

    pageNumbers.innerHTML = '';
    
    const maxPagesToShow = 5;
    let startPage, endPage;

    if (totalPages <= maxPagesToShow) {
        startPage = 1;
        endPage = totalPages;
    } else {
        startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
        endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);
        
        if (endPage === totalPages) {
            startPage = Math.max(1, totalPages - maxPagesToShow + 1);
        }
    }

    if (startPage > 1) {
        pageNumbers.appendChild(createPageButton(1));
        if (startPage > 2) {
            pageNumbers.appendChild(createEllipsis());
        }
    }

    for (let i = startPage; i <= endPage; i++) {
        pageNumbers.appendChild(createPageButton(i));
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            pageNumbers.appendChild(createEllipsis());
        }
        pageNumbers.appendChild(createPageButton(totalPages));
    }
}

function createPageButton(page) {
    const pageBtn = document.createElement('button');
    pageBtn.textContent = page;
    pageBtn.className = `px-3 py-1 text-sm border border-gray-300 rounded transition-colors ${
        page === currentPage 
            ? 'bg-blue-600 text-white border-blue-600' 
            : 'hover:bg-gray-50'
    }`;
    pageBtn.onclick = () => goToPage(page);
    return pageBtn;
}

function createEllipsis() {
    const ellipsis = document.createElement('span');
    ellipsis.textContent = '...';
    ellipsis.className = 'px-2 text-sm text-gray-500';
    return ellipsis;
}

function updateTableWithNewData(vehicles, totalCount) {
    const tableBody = document.querySelector('tbody');
    tableBody.innerHTML = '';

    if (!vehicles || vehicles.length === 0) {
        // ... (kode untuk tabel kosong tetap sama)
        tableBody.innerHTML = `<tr><td colspan="7" class="px-6 py-12 text-center"><div class="flex flex-col items-center justify-center"><i class="fas fa-truck text-6xl text-gray-300 mb-4"></i><h3 class="text-lg font-medium text-gray-900 mb-2">Tidak ada kendaraan yang ditemukan</h3><p class="text-gray-500 mb-6">Mulai dengan menambahkan kendaraan pertama ke armada.</p><button id="addFirstVehicleBtn" class="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold shadow-lg"><i class="fas fa-plus mr-2"></i>Tambahkan Kendaraan Pertama</button></div></td></tr>`;
        initializeModals(); // Pastikan event listener untuk tombol baru ini diaktifkan
        return;
    }

    vehicles.forEach(vehicle => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50';

        // --- INI BAGIAN YANG DIPERBAIKI ---
        // 1. Ambil data berat langsung dari field database asli untuk kepastian.
        const maxWeight = vehicle.max_berat_muatan_kg || 0;
        const currentWeight = vehicle.berat_paket_sekarang_kg || 0;

        // 2. Hitung persentase dan warna bar di sini (lebih aman).
        const usagePercent = maxWeight > 0 ? Math.round((currentWeight / maxWeight) * 100) : 0;
        const barColor = usagePercent > 80 ? 'bg-red-500' : usagePercent > 50 ? 'bg-yellow-500' : 'bg-green-500';

        // 3. Buat HTML untuk kolom kapasitas yang bersih.
        const capacityCellHTML = `
            <div class="text-sm text-gray-900 font-medium">${maxWeight} kg</div>
            <div class="w-full bg-gray-200 rounded-full h-2 mt-1">
                <div class="${barColor} h-2 rounded-full" style="width: ${usagePercent}%"></div>
            </div>
            <div class="text-xs text-gray-500 mt-1">${currentWeight.toFixed(1)} / ${maxWeight} kg (${usagePercent}% terpakai)</div>
        `;
        // --- AKHIR PERBAIKAN ---

        let routeDisplay = 'Tidak ada rute';
        if (vehicle.rute && vehicle.rute.dari_lokasi_nama) {
            routeDisplay = `${vehicle.rute.dari_lokasi_nama} - ${vehicle.rute.ke_lokasi_nama}`;
        }

        let statusText = vehicle.status?.status_kend?.toLowerCase() || 'unknown';
        let statusClass = 'bg-gray-200 text-gray-800';
        if (statusText === 'active') statusClass = 'bg-green-100 text-green-800';
        else if (statusText === 'available') statusClass = 'bg-yellow-100 text-yellow-800';
        else if (statusText === 'maintenance') statusClass = 'bg-red-100 text-red-800';

        row.innerHTML = `
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="text-sm font-medium text-gray-900">${vehicle.kode_kendaraan}</div>
                <div class="text-sm text-gray-500">${vehicle.kode_nopol || ''}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-800">${vehicle.jenis_kendaraan}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${routeDisplay}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${vehicle.jadwal?.jam_berangkat || '-'}</td>
            <td class="px-6 py-4 whitespace-nowrap">${capacityCellHTML}</td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusClass}">
                    ${statusText.charAt(0).toUpperCase() + statusText.slice(1)}
                </span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                <div class="flex space-x-2">
                    <button onclick="viewVehicle('${vehicle.kode_kendaraan}')" class="text-blue-600 hover:text-blue-800" title="View Details"><i class="fas fa-eye"></i></button>
                    <button onclick="editVehicle('${vehicle.kode_kendaraan}')" class="text-green-600 hover:text-green-800" title="Edit Vehicle" data-vehicle='${JSON.stringify(vehicle).replace(/'/g, "&apos;")}'>
                        <i class="fas fa-edit"></i>
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

function goToPage(page) {
    currentPage = page;
    const perPageSelect = document.getElementById('entriesPerPage');
    entriesPerPage = perPageSelect.value === 'all' ? 999999 : parseInt(perPageSelect.value);
    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const typeFilter = document.getElementById('typeFilter')?.value || 'all';
    const statusFilter = document.getElementById('statusFilter')?.value || 'all';
    const tableBody = document.querySelector('tbody');
    tableBody.innerHTML = '<tr><td colspan="7" class="text-center py-12"><i class="fas fa-spinner fa-spin text-4xl text-blue-500"></i><p class="mt-4 text-gray-500">Loading...</p></td></tr>';
    fetch(`/api/vehicles?page=${currentPage}&per_page=${entriesPerPage}&search=${searchTerm}&jenis=${typeFilter}&status=${statusFilter}`)
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            if (data.success) {
                const totalPages = Math.ceil(data.total_count / entriesPerPage);
                updateTableWithNewData(data.vehicles, data.total_count);
                updatePaginationDisplay(data.total_count, totalPages);
            } else {
                throw new Error(data.message || 'Gagal memuat data.');
            }
        })
        .catch(error => {
            console.error('Error fetching new data:', error);
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center py-12 text-red-500">Gagal memuat data. ' + error.message + '</td></tr>';
            updatePaginationDisplay(0, 0);
        });
}

function applyFilters() {
    currentPage = 1;
    goToPage(currentPage);
}

function handleEntriesPerPageChange() {
    currentPage = 1;
    goToPage(currentPage);
}

function resetAllFilters() {
    const searchInput = document.getElementById('searchInput');
    const typeFilter = document.getElementById('typeFilter');
    const statusFilter = document.getElementById('statusFilter');
    const entriesSelect = document.getElementById('entriesPerPage');
    if (searchInput) searchInput.value = '';
    if (typeFilter) typeFilter.value = 'all';
    if (statusFilter) statusFilter.value = 'all';
    if (entriesSelect) entriesSelect.value = '10';
    applyFilters();
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function initializeSearchAndFilter() {
    const searchInput = document.getElementById('searchInput');
    const typeFilter = document.getElementById('typeFilter');
    const statusFilter = document.getElementById('statusFilter');
    const entriesSelect = document.getElementById('entriesPerPage');
    if (searchInput) searchInput.addEventListener('input', debounce(applyFilters, 300));
    if (typeFilter) typeFilter.addEventListener('change', applyFilters);
    if (statusFilter) statusFilter.addEventListener('change', applyFilters);
    if (entriesSelect) entriesSelect.addEventListener('change', handleEntriesPerPageChange);
    
    // Initial data load
    goToPage(1);
}

document.addEventListener('DOMContentLoaded', function() {
    initializeModals();
    initializeForms();
    initializeSearchAndFilter();
    
    const animateElements = document.querySelectorAll('.animate-slide-in');
    animateElements.forEach((element, index) => {
        element.style.animationDelay = `${index * 0.1}s`;
    });
});