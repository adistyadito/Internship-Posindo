# POS Indonesia Tracking System

Aplikasi web Flask untuk melacak paket dan visualisasi rute pengiriman menggunakan peta interaktif.

## Fitur Utama

- ✅ **Dashboard Interaktif** - Statistik real-time dan overview shipments
- ✅ **Tracking Map** - Visualisasi rute dengan Folium maps
- ✅ **Real-time Updates** - Lokasi paket yang bergerak secara real-time
- ✅ **Print & Download** - Cetak receipt dan download dokumen
- ✅ **Search & Filter** - Pencarian dan filter berdasarkan status
- ✅ **Modern UI** - Desain modern dengan animasi dan hover effects
- ✅ **Responsive Design** - Optimized untuk semua ukuran layar

## Tombol dan Fungsi

### Halaman Utama (index.html)
- **Track Package** - Form pencarian untuk melacak paket
- **View** - Melihat detail paket
- **Details** - Informasi lengkap tracking
- **Filter tabs** - Filter berdasarkan status (All, Active, Completed)
- **Search** - Pencarian real-time

### Halaman Package (package.html)
- **Print** - Cetak receipt paket
- **Download** - Download dokumen
- **View Full Route** - Lihat rute lengkap

### Halaman Tracking Details (trackingdetails.html)
- **Print** - Cetak detail tracking
- **Download** - Download receipt
- **View Full Route** - Peta rute lengkap
- **Download Receipt** - Download receipt PDF

## Instalasi dan Menjalankan

### Metode 1: Menggunakan Batch File (Windows)
1. Double-click `run_app.bat`
2. Tunggu hingga instalasi selesai
3. Buka browser ke `http://localhost:5000`

### Metode 2: Manual Installation
1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

2. Jalankan aplikasi:
   ```bash
   python app.py
   ```

3. Buka browser ke `http://localhost:5000`

## Struktur Folder


## Teknologi yang Digunakan

- **Backend**: Flask (Python)
- **Frontend**: HTML, CSS, JavaScript, Tailwind CSS
- **Maps**: Folium, OpenRouteService
- **Icons**: FontAwesome
- **Animations**: Custom CSS animations


