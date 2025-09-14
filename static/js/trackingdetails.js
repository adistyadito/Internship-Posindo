// Tracking Details JavaScript Functions

document.addEventListener('DOMContentLoaded', function() {
    // Inisialisasi animasi slide-in
    const animateElements = document.querySelectorAll('.animate-slide-in');
    animateElements.forEach((element, index) => {
        element.style.animationDelay = `${index * 0.1}s`;
    });

    // Tambah animasi klik pada tombol dan link yang berfungsi seperti tombol
    const clickableElements = document.querySelectorAll('button, a.bg-blue-600');
    clickableElements.forEach(element => {
        element.addEventListener('click', function() {
            this.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.style.transform = 'scale(1)';
            }, 150);
        });
    });

    // Fungsionalitas untuk menyalin nomor resi
    const trackingElement = document.querySelector('.font-mono');
    if (trackingElement) {
        trackingElement.style.cursor = 'pointer';
        trackingElement.title = 'Klik untuk menyalin nomor resi';

        trackingElement.addEventListener('click', function() {
            navigator.clipboard.writeText(this.textContent.trim()).then(() => {
                const originalText = this.textContent;
                const feedbackElement = document.createElement('span');
                feedbackElement.textContent = ' (Disalin!)';
                feedbackElement.className = 'text-green-600 text-sm transition-opacity duration-300';
                this.appendChild(feedbackElement);
                
                setTimeout(() => {
                    feedbackElement.style.opacity = '0';
                    setTimeout(() => {
                        this.removeChild(feedbackElement);
                    }, 300);
                }, 2000);
            }).catch(err => {
                console.error('Gagal menyalin teks: ', err);
            });
        });
    }
});