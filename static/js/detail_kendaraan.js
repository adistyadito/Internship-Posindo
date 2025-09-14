// File: detail_kendaraan.js
// Deskripsi: Mengatur interaktivitas untuk halaman detail kendaraan, termasuk sistem tab.

document.addEventListener('DOMContentLoaded', function() {
    // Inisialisasi animasi saat halaman dimuat
    const animateElements = document.querySelectorAll('.animate-slide-in');
    animateElements.forEach((element, index) => {
        element.style.animationDelay = `${index * 0.1}s`;
    });

    // Inisialisasi fungsionalitas Tab
    initializeTabs();
});

/**
 * Mengatur semua logika untuk sistem tab.
 * Menambahkan event listener ke setiap tombol tab untuk menampilkan panel yang sesuai.
 */
function initializeTabs() {
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabPanels = document.querySelectorAll('.tab-panel');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetTab = button.getAttribute('data-tab');

            // Hapus kelas aktif dari semua tombol dan sembunyikan semua panel
            tabButtons.forEach(btn => btn.classList.remove('tab-active'));
            tabPanels.forEach(panel => panel.classList.add('hidden'));

            // Tambahkan kelas aktif ke tombol yang diklik
            button.classList.add('tab-active');

            // Tampilkan panel yang sesuai
            const targetPanel = document.getElementById(`${targetTab}-panel`);
            if (targetPanel) {
                targetPanel.classList.remove('hidden');
            }
        });
    });
}
