// index.js

let geojsonLayer = null;
let map = null;
let currentTransactionsPage = 1;
let transactionsPerPage = 5;
let mapInterval = null;

const colors = ['#fde0dd', '#fcc2c0', '#fa969a', '#f56a70', '#e93740', '#d11d27', '#a90710'];

function getColor(d) {
    return d > 1000 ? colors[6] :
           d > 500  ? colors[5] :
           d > 200  ? colors[4] :
           d > 100  ? colors[3] :
           d > 50   ? colors[2] :
           d > 10   ? colors[1] :
                      colors[0];
}

function loadMapData(tipe) {
    const btnPengirim = document.getElementById('btnPengirim');
    const btnPenerima = document.getElementById('btnPenerima');

    if (tipe === 'pengirim') {
        btnPengirim.classList.add('bg-blue-600', 'text-white');
        btnPengirim.classList.remove('bg-gray-400', 'hover:bg-gray-500');
        btnPenerima.classList.remove('bg-blue-600', 'text-white');
        btnPenerima.classList.add('bg-gray-400', 'hover:bg-gray-500');
    } else {
        btnPenerima.classList.add('bg-blue-600', 'text-white');
        btnPenerima.classList.remove('bg-gray-400', 'hover:bg-gray-500');
        btnPengirim.classList.remove('bg-blue-600', 'text-white');
        btnPengirim.classList.add('bg-gray-400', 'hover:bg-gray-500');
    }

    fetch(`/api/mapdata?tipe=${tipe}`)
        .then(response => response.json())
        .then(data => {
            console.log('Data transaksi dari backend:', data);
            const dataMap = new Map(data.map(d => [d._id, d.count]));
            
            fetch('/api/geojson_provinsi')
                .then(res => res.json())
                .then(geojson => {
                    console.log('Data GeoJSON dari DB:', geojson);
                    
                    if (geojsonLayer) {
                        map.removeLayer(geojsonLayer);
                    }
                    
                    geojsonLayer = L.geoJSON(geojson, {
                        style: function (feature) {
                            const provinsiName = feature.properties.PROVINSI.toUpperCase();
                            const count = dataMap.get(provinsiName) || 0;
                            
                            return {
                                fillColor: getColor(count),
                                weight: 2,
                                opacity: 1,
                                color: 'white',
                                fillOpacity: 0.7
                            };
                        },
                        onEachFeature: function (feature, layer) {
                            const provinsiName = feature.properties.PROVINSI;
                            const normalizedName = provinsiName.toUpperCase();
                            const count = dataMap.get(normalizedName) || 0;

                            layer.bindPopup(`
                                <b>${provinsiName}</b><br/>
                                Jumlah Transaksi: <b>${count}</b>
                            `);

                            layer.on({
                                mouseover: (e) => {
                                    const layer = e.target;
                                    layer.setStyle({
                                        weight: 5,
                                        color: '#666',
                                        dashArray: '',
                                        fillOpacity: 0.9
                                    });
                                },
                                mouseout: (e) => {
                                    geojsonLayer.resetStyle(e.target);
                                },
                                click: (e) => {
                                    map.fitBounds(e.target.getBounds());
                                }
                            });
                        }
                    }).addTo(map);
                });
        })
        .catch(error => console.error('Error memuat data peta:', error));
}


function goToTransactionsPage(page) {
    currentTransactionsPage = page;
    const searchInput = document.getElementById('transactions-search-input');
    const searchTerm = searchInput ? searchInput.value.trim() : '';
    const activeTab = document.querySelector('.transaction-tab.tab-active');
    const statusFilter = activeTab ? activeTab.getAttribute('data-status') : 'all';
    const perPageSelect = document.getElementById('transactionsPerPageSelect');
    if (perPageSelect) {
        transactionsPerPage = parseInt(perPageSelect.value);
    }
    const tableBody = document.querySelector('.transaction-table tbody');
    tableBody.innerHTML = `<tr><td colspan="6" class="text-center py-12"><i class="fas fa-spinner fa-spin text-4xl text-blue-500"></i><p class="mt-4 text-gray-500">Loading...</p></td></tr>`;
    fetch(`/api/transactions?page=${currentTransactionsPage}&per_page=${transactionsPerPage}&status=${statusFilter}&search=${searchTerm}`)
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            if (data.success) {
                updateTransactionsTable(data.transactions);
                updateTransactionsPagination(data.total_count, data.total_pages);
            } else {
                throw new Error(data.message || 'Gagal memuat data transaksi.');
            }
        })
        .catch(error => {
            console.error('Error fetching transactions:', error);
            tableBody.innerHTML = `<tr><td colspan="6" class="text-center py-12 text-red-500">Gagal memuat data transaksi.</td></td>`;
            updateTransactionsPagination(0, 0);
        });
}

function updateTransactionsTable(transactions) {
    const tableBody = document.querySelector('.transaction-table tbody');
    tableBody.innerHTML = '';

    if (transactions && transactions.length > 0) {
        transactions.forEach(transaction => {
            const row = document.createElement('tr');
            row.className = 'hover:bg-gray-50 transition-colors duration-200';

            let statusClass = 'bg-gray-100 text-gray-800';
            let statusIcon = 'fas fa-clock';
            const statusText = transaction.status?.toLowerCase() || 'unknown';

            if (statusText === 'delivered' || statusText == 'received') {
                statusClass = 'status-delivered text-white';
                statusIcon = 'fas fa-check-circle';
            } else if (statusText === 'in transit' || statusText == "in location" || statusText === "on progress") {
                statusClass = 'status-in-transit text-white';
                statusIcon = 'fas fa-truck';
            } else if (statusText === 'out for delivery' || statusText == 'delivery') {
                statusClass = 'status-out-for-delivery text-white';
                statusIcon = 'fas fa-shipping-fast';
            } else if (statusText === 'processing') {
                statusClass = 'status-processing text-white';
                statusIcon = 'fas fa-cogs';
            } else if (statusText === 'pending') {
                statusClass = 'status-pending text-white';
                statusIcon = 'fas fa-clock';
            } else if (statusText === 'returned' || statusText == 'return') {
                statusClass = 'status-returned text-white';
                statusIcon = 'fas fa-undo';
            }

            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center">
                        <div class="text-sm font-mono font-medium text-gray-900">${transaction.orderId}</div>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-sm text-gray-900">
                        <div class="font-medium">${transaction.pengirim?.nama || '-'}</div>
                        <div class="text-xs text-gray-500">${transaction.pengirim?.alamat?.kodepos || '-'}</div>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-sm text-gray-900">
                        <div class="font-medium">${transaction.penerima?.nama || '-'}</div>
                        <div class="text-xs text-gray-500">${transaction.penerima?.alamat?.kodepos || '-'}</div>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusClass}">
                        <i class="${statusIcon} mr-2"></i>
                        ${transaction.status}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${new Date(transaction.timestamps.createdAt).toLocaleDateString() || 'N/A'}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div class="flex gap-2">
                        <button onclick="window.location.href='transaction/${transaction.orderId}'"
                                class="text-blue-600 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3 py-1 rounded-lg transition-all duration-300">
                            <i class="fas fa-eye mr-1"></i>Details
                        </button>
                        <button onclick="editTransaction('${transaction.orderId}', '${transaction.status || ''}', '${transaction.timestamps.createdAt || ''}')"
                                class="text-orange-600 hover:text-orange-900 bg-orange-50 hover:bg-orange-100 px-3 py-1 rounded-lg transition-all duration-300">
                            <i class="fas fa-edit mr-1"></i>Edit
                        </button>
                        <button onclick="addTransitForTransaction('${transaction.orderId}')"
                                class="text-purple-600 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 px-3 py-1 rounded-lg transition-all duration-300">
                            <i class="fas fa-route mr-1"></i>Transit
                        </button>
                    </div>
                </td>
            `;
            tableBody.appendChild(row);
        });
    } else {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="px-6 py-12 text-center">
                    <i class="fas fa-box-open text-6xl text-gray-300 mb-4"></i>
                    <p class="text-gray-500">Tidak ada transaksi yang ditemukan.</p>
                </td>
            </tr>
        `;
    }
}

function updateTransactionsPagination(totalEntries, totalPages) {
    const infoText = document.getElementById('transaction-pagination-info');
    const paginationNav = document.getElementById('transaction-pagination-nav');

    if (!infoText || !paginationNav) return;

    const startEntry = totalEntries > 0 ? (currentTransactionsPage - 1) * transactionsPerPage + 1 : 0;
    const endEntry = Math.min(currentTransactionsPage * transactionsPerPage, totalEntries);

    infoText.innerHTML = `Menampilkan <span class="font-medium">${startEntry}</span> sampai <span class="font-medium">${endEntry}</span> dari <span class="font-medium">${totalEntries}</span> hasil`;

    paginationNav.innerHTML = '';

    const prevBtn = document.createElement('button');
    prevBtn.className = 'relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50';
    prevBtn.innerHTML = '<i class="fas fa-chevron-left"></i>';
    prevBtn.disabled = currentTransactionsPage <= 1;
    prevBtn.onclick = () => goToTransactionsPage(currentTransactionsPage - 1);
    if (currentTransactionsPage <= 1) { prevBtn.classList.add('opacity-50', 'cursor-not-allowed'); }
    paginationNav.appendChild(prevBtn);

    const maxPagesToShow = 5;
    let startPage, endPage;

    if (totalPages <= maxPagesToShow) {
        startPage = 1;
        endPage = totalPages;
    } else {
        startPage = Math.max(1, currentTransactionsPage - Math.floor(maxPagesToShow / 2));
        endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);
        if (endPage === totalPages) {
            startPage = Math.max(1, totalPages - maxPagesToShow + 1);
        }
    }

    if (startPage > 1) {
        paginationNav.appendChild(createTransactionPageButton(1));
        if (startPage > 2) {
            paginationNav.appendChild(createEllipsis());
        }
    }

    for (let i = startPage; i <= endPage; i++) {
        paginationNav.appendChild(createTransactionPageButton(i));
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            paginationNav.appendChild(createEllipsis());
        }
        paginationNav.appendChild(createTransactionPageButton(totalPages));
    }

    const nextBtn = document.createElement('button');
    nextBtn.className = 'relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50';
    nextBtn.innerHTML = '<i class="fas fa-chevron-right"></i>';
    nextBtn.disabled = currentTransactionsPage >= totalPages;
    nextBtn.onclick = () => goToTransactionsPage(currentTransactionsPage + 1);
    if (currentTransactionsPage >= totalPages) { nextBtn.classList.add('opacity-50', 'cursor-not-allowed'); }
    paginationNav.appendChild(nextBtn);
}

function createTransactionPageButton(page) {
    const pageBtn = document.createElement('button');
    pageBtn.textContent = page;
    pageBtn.className = `relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
        page === currentTransactionsPage
            ? 'bg-blue-50 border-blue-500 text-blue-600'
            : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
    }`;
    pageBtn.onclick = () => goToTransactionsPage(page);
    return pageBtn;
}

function createEllipsis() {
    const ellipsis = document.createElement('span');
    ellipsis.textContent = '...';
    ellipsis.className = 'relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700';
    return ellipsis;
}

function handleViewTransaction(transactionId) {
    window.location.href = `/transaction/${transactionId}`;
}

function handleTrackingDetails(transactionId) {
    window.location.href = `/tracking/${transactionId}`;
}

function handleSearchInput() {
    goToTransactionsPage(1);
}

function handleTabClick(status) {
    const tabs = document.querySelectorAll('.transaction-tab');
    tabs.forEach(tab => tab.classList.remove('border-blue-500', 'text-blue-600'));
    tabs.forEach(tab => tab.classList.add('border-transparent', 'text-gray-500', 'hover:text-gray-700', 'hover:border-gray-300'));

    const clickedTab = document.querySelector(`.transaction-tab[data-status="${status}"]`);
    clickedTab.classList.remove('border-transparent', 'text-gray-500', 'hover:text-gray-700', 'hover:border-gray-300');
    clickedTab.classList.add('border-blue-500', 'text-blue-600');

    goToTransactionsPage(1);
}

function initializeTransactionTable() {
    const searchInput = document.getElementById('transactions-search-input');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(handleSearchInput, 300));
    }
    const tabs = document.querySelectorAll('.transaction-tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => handleTabClick(tab.getAttribute('data-status')));
    });

    // Set tab 'Semua' sebagai default aktif
    const initialTab = document.querySelector('.transaction-tab[data-status="all"]');
    if (initialTab) {
        initialTab.classList.remove('border-transparent', 'text-gray-500', 'hover:text-gray-700', 'hover:border-gray-300');
        initialTab.classList.add('border-blue-500', 'text-blue-600');
    }

    goToTransactionsPage(1);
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


function showAddTransaction() {
    document.getElementById('addTransactionModal').classList.remove('hidden');
    setTimeout(() => {
        document.querySelector('input[name="pengirim_nama"]').focus();
    }, 100);
}

function closeAddTransaction() {
    document.getElementById('addTransactionModal').classList.add('hidden');
    document.getElementById('addTransactionForm').reset();
    const itemsContainer = document.getElementById('itemsContainer');
    itemsContainer.innerHTML = `
        <div class="item-entry border border-purple-200 p-4 rounded-lg mb-4">
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Nama Barang *</label>
                    <input type="text" name="item_nama[]" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Berat (kg) *</label>
                    <input type="number" name="item_berat[]" step="0.1" min="0.1" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Jumlah *</label>
                    <input type="number" name="item_jumlah[]" min="1" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500">
                </div>
            </div>
            <div class="mt-4">
                <label class="block text-sm font-medium text-gray-700 mb-2">Deskripsi</label>
                <textarea name="item_deskripsi[]" rows="2" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"></textarea>
            </div>
        </div>
    `;
}

function addItemEntry() {
    const itemsContainer = document.getElementById('itemsContainer');
    const itemCount = itemsContainer.children.length + 1;

    const newItemDiv = document.createElement('div');
    newItemDiv.className = 'item-entry border border-purple-200 p-4 rounded-lg mb-4';
    newItemDiv.innerHTML = `
        <div class="flex justify-between items-center mb-4">
            <h5 class="font-medium text-purple-700">Barang ${itemCount}</h5>
            <button type="button" onclick="removeItemEntry(this)" class="text-red-600 hover:text-red-800">
                <i class="fas fa-trash"></i> Remove
            </button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Nama Barang *</label>
                <input type="text" name="item_nama[]" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500">
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Berat (kg) *</label>
                <input type="number" name="item_berat[]" step="0.1" min="0.1" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500">
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Jumlah *</label>
                <input type="number" name="item_jumlah[]" min="1" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500">
            </div>
        </div>
        <div class="mt-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">Deskripsi</label>
            <textarea name="item_deskripsi[]" rows="2" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"></textarea>
            </div>
        </div>
    `;

    itemsContainer.appendChild(newItemDiv);
}

function removeItemEntry(button) {
    const itemEntry = button.closest('.item-entry');
    itemEntry.remove();
    const itemEntries = document.querySelectorAll('.item-entry');
    itemEntries.forEach((entry, index) => {
        const header = entry.querySelector('h5');
        if (header) {
            header.textContent = `Barang ${index + 1}`;
        }
    });
}

function submitTransaction() {
    const form = document.getElementById('addTransactionForm');
    const formData = new FormData(form);
    const transactionData = {
        pengirim: {
            nama: formData.get('pengirim_nama'),
            telepon: formData.get('pengirim_telepon'),
            alamat: {
                jalan: formData.get('pengirim_alamat'),
                kota: formData.get('pengirim_kota'),
                kode_pos: formData.get('pengirim_kode_pos')
            }
        },
        penerima: {
            nama: formData.get('penerima_nama'),
            telepon: formData.get('penerima_telepon'),
            alamat: {
                jalan: formData.get('penerima_alamat'),
                kota: formData.get('penerima_kota'),
                kode_pos: formData.get('penerima_kode_pos')
            }
        },
        items: [],
        jenis_layanan: formData.get('jenis_layanan'),
        Status: formData.get('status') || 'Pending'
    };
    const itemNames = formData.getAll('item_nama[]');
    const itemWeights = formData.getAll('item_berat[]');
    const itemQuantities = formData.getAll('item_jumlah[]');
    const itemDescriptions = formData.getAll('item_deskripsi[]');
    for (let i = 0; i < itemNames.length; i++) {
        if (itemNames[i] && itemWeights[i] && itemQuantities[i]) {
            transactionData.items.push({
                nama: itemNames[i],
                berat_kg: parseFloat(itemWeights[i]),
                jumlah: parseInt(itemQuantities[i]),
                deskripsi: itemDescriptions[i] || ''
            });
        }
    }
    if (!transactionData.pengirim.nama || !transactionData.penerima.nama ||
        !transactionData.jenis_layanan || transactionData.items.length === 0) {
        alert('Please fill in all required fields and add at least one item!');
        return;
    }
    fetch('/add_transaction', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(transactionData)
    })
    .then(response => response.json())
    .then(result => {
        if (result.success) {
            alert(`Transaction created successfully!\nTransaction ID: ${result.transaction_id}`);
            closeAddTransaction();
            window.location.reload();
        } else {
            alert(`Error: ${result.message}`);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Failed to create transaction. Please try again.');
    });
}

function showAddTransit() {
    document.getElementById('addTransitModal').classList.remove('hidden');
    loadVehicles();
    const vehicleSelect = document.querySelector('select[name="kode_kendaraan"]');
    if (vehicleSelect) {
        vehicleSelect.addEventListener('change', showVehicleDetails);
    }
}

function closeAddTransit() {
    document.getElementById('addTransitModal').classList.add('hidden');
    document.getElementById('addTransitForm').reset();
    document.getElementById('transactionVerification').classList.add('hidden');
    document.getElementById('vehicleDetails').classList.add('hidden');
}

function verifyTransactionId() {
    const transactionId = document.querySelector('input[name="transaction_id"]').value.trim();
    const verificationDiv = document.getElementById('transactionVerification');

    if (!transactionId) {
        verificationDiv.innerHTML = '<i class="fas fa-exclamation-circle text-red-600 mr-2"></i><span class="text-red-600">Please enter Transaction ID</span>';
        verificationDiv.classList.remove('hidden');
        return;
    }

    verificationDiv.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Verifying...';
    verificationDiv.classList.remove('hidden');

    fetch(`/api/transactions?search=${transactionId}&per_page=1`)
        .then(response => response.json())
        .then(data => {
            if (data.success && data.transactions.length > 0) {
                verificationDiv.innerHTML = '<i class="fas fa-check-circle text-green-600 mr-2"></i><span class="text-green-600">Transaction verified</span>';
            } else {
                throw new Error('Transaction not found');
            }
        })
        .catch(error => {
            verificationDiv.innerHTML = `<i class="fas fa-exclamation-triangle text-red-600 mr-2"></i><span class="text-red-600">${error.message}</span>`;
        });
}

function loadVehicles() {
    const vehicleSelect = document.querySelector('select[name="kode_kendaraan"]');
    vehicleSelect.innerHTML = '<option value="">Loading vehicles...</option>';
    fetch('/api/vehicles')
        .then(response => response.json())
        .then(result => {
            if (result.success) {
                vehicleSelect.innerHTML = '<option value="">Select Vehicle</option>';
                result.vehicles.forEach(vehicle => {
                    const option = document.createElement('option');
                    option.value = vehicle.kode_kendaraan;
                    let routeDisplay = 'No route';
                    if (vehicle.rute) {
                        if (typeof vehicle.rute === 'object' && vehicle.rute.dari_lokasi_nama && vehicle.rute.ke_lokasi_nama) {
                            routeDisplay = `${vehicle.rute.dari_lokasi_nama} - ${vehicle.rute.ke_lokasi_nama}`;
                        } else if (typeof vehicle.rute === 'string') {
                            routeDisplay = vehicle.rute;
                        }
                    }
                    option.textContent = `${vehicle.kode_kendaraan} - ${vehicle.jenis_kendaraan} (${routeDisplay})`;
                    option.setAttribute('data-jenis', vehicle.jenis_kendaraan);
                    option.setAttribute('data-rute', routeDisplay);
                    option.setAttribute('data-max-berat', vehicle.max_berat_muatan_kg);
                    option.setAttribute('data-vehicle', JSON.stringify(vehicle));
                    vehicleSelect.appendChild(option);
                });
            } else {
                vehicleSelect.innerHTML = '<option value="">Error loading vehicles</option>';
                console.error('Error:', result.message);
            }
        })
        .catch(error => {
            console.error('Error loading vehicles:', error);
            vehicleSelect.innerHTML = `
                <option value="">Error loading vehicles</option>
                <option value="VH001">VH001 - Backup Option</option>
            `;
        });
}

function showVehicleDetails() {
    const vehicleSelect = document.querySelector('select[name="kode_kendaraan"]');
    const vehicleDetailsDiv = document.getElementById('vehicleDetails');
    const selectedOption = vehicleSelect.options[vehicleSelect.selectedIndex];
    if (selectedOption.value) {
        try {
            const vehicleData = JSON.parse(selectedOption.getAttribute('data-vehicle'));
            const jenis = vehicleData.jenis_kendaraan;
            const maxBerat = vehicleData.max_berat_muatan_kg || 0;
            const currentBerat = vehicleData.berat_paket_sekarang_kg || 0;
            const sisaBerat = vehicleData.sisa_berat_muatan_kg || 0;
            let routeDisplay = 'No route specified';
            let hubCodes = '';
            if (vehicleData.rute) {
                if (typeof vehicleData.rute === 'object') {
                    if (vehicleData.rute.dari_lokasi_nama && vehicleData.rute.ke_lokasi_nama) {
                        routeDisplay = `${vehicleData.rute.dari_lokasi_nama} - ${vehicleData.rute.ke_lokasi_nama}`;
                        if (vehicleData.rute.dari_lokasi_hub_code || vehicleData.rute.ke_lokasi_tujuan_code) {
                            const fromHub = vehicleData.rute.dari_lokasi_hub_code || '-';
                            const toHub = vehicleData.rute.ke_lokasi_tujuan_code || '-';
                            hubCodes = `<div class="text-xs text-gray-500 mt-1">Hub Codes: ${fromHub} → ${toHub}</div>`;
                        }
                    }
                } else if (typeof vehicleData.rute === 'string') {
                    routeDisplay = vehicleData.rute;
                }
            }
            let scheduleInfo = '';
            if (vehicleData.jadwal && vehicleData.jadwal.jam_berangkat) {
                scheduleInfo = `
                    <div><strong>Departure:</strong> ${vehicleData.jadwal.jam_berangkat}</div>
                    ${vehicleData.jadwal.estimasi_tiba ? `<div><strong>Est. Arrival:</strong> ${vehicleData.jadwal.estimasi_tiba}</div>` : ''}
                `;
            }
            const modaMapping = { 'Pesawat': 'Udara', 'Truk Medium': 'Darat', 'Van': 'Darat', 'Kapal': 'Laut' };
            const moda = modaMapping[jenis] || 'Darat';
            vehicleDetailsDiv.innerHTML = `
                <div class="bg-gray-50 p-3 rounded-lg">
                    <div class="grid grid-cols-1 gap-2 text-sm">
                        <div><strong>Type:</strong> ${jenis} (${moda})</div>
                        <div><strong>Route:</strong> ${routeDisplay}${hubCodes}</div>
                        <div><strong>Max Capacity:</strong> ${maxBerat} kg</div>
                        <div><strong>Current Load:</strong> ${currentBerat.toFixed(2)} kg</div>
                        <div><strong>Remaining Capacity:</strong> ${sisaBerat.toFixed(2)} kg</div>
                        ${scheduleInfo}
                    </div>
                </div>
            `;
            vehicleDetailsDiv.classList.remove('hidden');
        } catch (error) {
            console.error('Error parsing vehicle data:', error);
            const jenis = selectedOption.getAttribute('data-jenis');
            const rute = selectedOption.getAttribute('data-rute');
            const maxBerat = selectedOption.getAttribute('data-max-berat');
            const modaMapping = {
                'Pesawat': 'Udara', 'Truk Medium': 'Darat', 'Van': 'Darat', 'Kapal': 'Laut'
            };
            const moda = modaMapping[jenis] || 'Darat';
            vehicleDetailsDiv.innerHTML = `
                <div class="bg-gray-50 p-3 rounded-lg">
                    <div class="grid grid-cols-1 gap-2 text-sm">
                        <div><strong>Type:</strong> ${jenis} (${moda})</div>
                        <div><strong>Route:</strong> ${rute || 'No route specified'}</div>
                        <div><strong>Max Capacity:</strong> ${maxBerat} kg</div>
                    </div>
                </div>
            `;
            vehicleDetailsDiv.classList.remove('hidden');
        }
    } else {
        vehicleDetailsDiv.classList.add('hidden');
    }
}

function submitTransitPoint() {
    const form = document.getElementById('addTransitForm');
    const formData = new FormData(form);
    const data = {};
    for (let [key, value] of formData.entries()) {
        data[key] = value;
    }

    const status_transit_value = document.querySelector('select[name="status_transit"]').value;
    data['status_transit'] = status_transit_value === 'in_progress' ? 'In Progress' : 'Completed';

    if (!data.transaction_id || !data.kode_kendaraan) {
        alert('Transaction ID and vehicle code are required!');
        return;
    }

    fetch('/add_transit_point', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(result => {
        if (result.success) {
            alert(`Transit point berhasil ditambahkan!\n${result.message}`);
            closeAddTransit();
            window.location.reload();
        } else {
            alert(`Error: ${result.message}`);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Gagal menambah transit point. Silakan coba lagi.');
    });
}

function addTransitForTransaction(transactionId) {
    showAddTransit();
    const transitModal = document.getElementById('addTransitModal');
    const transactionInput = transitModal.querySelector('input[name="transaction_id"]');
    transactionInput.value = transactionId;
    transactionInput.style.backgroundColor = '#dbeafe';
    setTimeout(() => { transactionInput.style.backgroundColor = ''; }, 1000);
    setTimeout(() => { verifyTransactionId(); }, 500);
}

function openEditTransactionModal(transactionId, currentStatus, createdDate) {
    document.getElementById('editTransactionModal').classList.remove('hidden');
    document.getElementById('editTransactionId').value = transactionId;
    document.getElementById('editTransactionIdDisplay').value = transactionId;
    document.getElementById('editStatus').value = currentStatus;
    if (createdDate) {
        const expectedDate = new Date(createdDate);
        expectedDate.setDate(expectedDate.getDate() + 7);
        document.getElementById('editExpectedDelivery').value = expectedDate.toISOString().split('T')[0];
    }
}

function closeEditTransaction() {
    document.getElementById('editTransactionModal').classList.add('hidden');
    document.getElementById('editTransactionForm').reset();
}

function submitEditTransaction() {
    const form = document.getElementById('editTransactionForm');
    const formData = new FormData(form);
    const data = {};
    for (let [key, value] of formData.entries()) {
        data[key] = value;
    }
    if (!data.status || data.status.trim() === '') {
        alert('Status is required');
        return;
    }
    fetch('/edit_transaction', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(result => {
        if (result.success) {
            alert('Transaction updated successfully!');
            window.location.reload();
        } else {
            alert(result.message || 'Failed to update transaction. Please try again.');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Failed to update transaction. Please try again.');
    });
}

document.addEventListener('DOMContentLoaded', function() {
    initializeTransactionTable();
    initializeCharts();
    initializeMap();
});

document.getElementById('addTransitForm').addEventListener('submit', function(e) {
    e.preventDefault();
    submitTransitPoint();
});

document.querySelector('button[onclick="verifyTransactionId()"]')
    .addEventListener('click', verifyTransactionId);

function initializeCharts() {
    // Data untuk Status Pengiriman
    const statusData = {
        labels: ['Delivered', 'In Transit'],
        datasets: [{
            data: [window.deliveredTransactions, window.inTransitTransactions],
            backgroundColor: ['#4ade80', '#fbbf24']
        }]
    };
    new Chart(document.getElementById('deliveryStatusChart'), {
        type: 'doughnut',
        data: statusData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' },
                title: { display: false }
            }
        }
    });

    // Data untuk Volume Transaksi
    const volumeData = {
        labels: window.transactionLabels,
        datasets: [{
            label: 'Jumlah Transaksi',
            data: window.transactionValues,
            backgroundColor: 'rgba(59, 130, 246, 0.5)',
            borderColor: '#3b82f6',
            borderWidth: 2,
            tension: 0.4,
            fill: true
        }]
    };
    new Chart(document.getElementById('transactionVolumeChart'), {
        type: 'line',
        data: volumeData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true }
            },
            plugins: {
                legend: { display: false },
                title: { display: false }
            }
        }
    });

    const serviceData = {
        labels: window.serviceLabels,
        datasets: [{
            label: 'Jumlah Paket',
            data: window.serviceValues,
            backgroundColor: [
                '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'
            ],
            borderColor: [
                '#2563eb', '#059669', '#c2410c', '#7c3aed', '#b91c1c'
            ],
            borderWidth: 1
        }]
    };
    new Chart(document.getElementById('serviceChart'), {
        type: 'bar', // Ganti ke bar
        data: serviceData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true },
                x: { grid: { display: false } }
            },
            plugins: {
                legend: { display: false }, // Legenda tidak diperlukan di bar chart ini
                title: { display: false }
            }
        }
    });

    // Data untuk Distribusi Berat Paket
    const beratData = {
        labels: window.beratLabels,
        datasets: [{
            label: 'Jumlah Paket',
            data: window.beratValues,
            backgroundColor: '#3b82f6'
        }]
    };
    new Chart(document.getElementById('weightHistogram'), {
        type: 'bar',
        data: beratData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true },
                x: { grid: { display: false } }
            },
            plugins: {
                legend: { display: false },
                title: { display: false }
            }
        }
    });
}

function initializeMap() {
    map = L.map('mapid').setView([-2.5489, 118.0149], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    document.getElementById('btnPengirim').addEventListener('click', () => loadMapData('pengirim'));
    document.getElementById('btnPenerima').addEventListener('click', () => loadMapData('penerima'));

    loadMapData('pengirim');
}