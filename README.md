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
- **Map** - Menampilkan peta rute paket
- **Details** - Informasi lengkap tracking
- **Filter tabs** - Filter berdasarkan status (All, Active, Completed)
- **Search** - Pencarian real-time
- **Refresh Map** - Refresh peta untuk update terbaru
- **Fullscreen** - Mode fullscreen untuk peta

### Halaman Package (package.html)
- **Print** - Cetak receipt paket
- **Download** - Download dokumen
- **View Full Route** - Lihat rute lengkap
- **Contact Support** - Hubungi customer service

### Halaman Tracking Details (trackingdetails.html)
- **Print** - Cetak detail tracking
- **Download** - Download receipt
- **View Full Route** - Peta rute lengkap
- **Download Receipt** - Download receipt PDF
- **Contact Support** - Hubungi support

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

```
Prediksi Route/
├── app.py                 # Flask application utama
├── requirements.txt       # Dependencies
├── run_app.bat           # Script untuk menjalankan aplikasi
├── Template/             # HTML templates
│   ├── index.html        # Halaman utama
│   ├── package.html      # Detail paket
│   ├── trackingdetails.html # Detail tracking
│   └── print_package.html   # Template print
├── static/               # Static files (maps, CSS, JS)
└── README.md            # Dokumentasi ini
```

## API Endpoints

- `GET /` - Halaman utama
- `POST /search` - Pencarian paket
- `GET /track/<tracking_number>` - Detail paket
- `GET /tracking/<tracking_number>` - Tracking details
- `GET /map/<tracking_number>` - Generate map
- `GET /api/shipments` - List semua shipments
- `GET /api/location/<tracking_number>` - Real-time location
- `GET /print/<tracking_number>` - Print receipt
- `GET /download/<tracking_number>` - Download receipt

## Sample Tracking Numbers

Untuk testing, gunakan tracking numbers berikut:
- `POS1Z999AA1234567890` - Status: Delivered
- `POS1Z999BB9876543210` - Status: In Transit
- `POS1Z999CC1122334455` - Status: Out for Delivery

## Teknologi yang Digunakan

- **Backend**: Flask (Python)
- **Frontend**: HTML, CSS, JavaScript, Tailwind CSS
- **Maps**: Folium, OpenRouteService
- **Icons**: FontAwesome
- **Animations**: Custom CSS animations

## Fitur Maps

- **Interactive Route Visualization** - Rute dari origin ke destination
- **Real-time Tracking** - Lokasi paket yang bergerak
- **Multiple Markers** - Origin, destination, dan current location
- **Fullscreen Mode** - Mode fullscreen untuk peta
- **Auto-refresh** - Update otomatis setiap 30 detik

## Troubleshooting

1. **Port sudah digunakan**: Ganti port di `app.py` line terakhir
2. **Module tidak ditemukan**: Jalankan `pip install -r requirements.txt`
3. **Map tidak muncul**: Pastikan koneksi internet untuk OpenRouteService
4. **Static files tidak load**: Periksa folder `static/` ada dan memiliki permission

## Kontribusi

Untuk menambahkan fitur baru atau memperbaiki bug:
1. Fork repository ini
2. Buat branch baru
3. Commit perubahan
4. Submit pull request

## Lisensi

© 2025 POS Indonesia Tracking System. All rights reserved.
