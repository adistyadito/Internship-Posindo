// Package Details JavaScript Functions

function handlePrintPackage(trackingNumber) {
    // Buka halaman cetak di tab baru
    window.open(`/print/${trackingNumber}`, '_blank');
}

function handleDownloadReceipt(trackingNumber) {
    // Contoh fungsi jika ada endpoint download
    fetch(`/download/${trackingNumber}`)
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return response.blob();
        })
        .then(blob => {
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `receipt-${trackingNumber}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
        })
        .catch(error => {
            console.error('Download failed:', error);
            alert('Gagal mengunduh resi.');
        });
}

function handleMoreDetails(trackingNumber) {
    // Arahkan ke halaman detail yang lebih lengkap jika ada
    window.location.href = `/tracking/${trackingNumber}`;
}

// Inisialisasi halaman saat semua konten sudah dimuat
document.addEventListener('DOMContentLoaded', function() {
    // Inisialisasi animasi slide-in
    const animateElements = document.querySelectorAll('.animate-slide-in');
    animateElements.forEach((element, index) => {
        element.style.animationDelay = `${index * 0.1}s`;
    });

    // Tambah animasi klik pada semua tombol
    const buttons = document.querySelectorAll('button');
    buttons.forEach(button => {
        button.addEventListener('click', function() {
            this.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.style.transform = 'scale(1)';
            }, 150);
        });
    });
});