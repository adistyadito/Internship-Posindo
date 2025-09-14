# db_config.py

COLLECTIONS = {
    "transactions": "dito_tes",
    "vehicles": "kendaraan",
    "vehicle_list": "daftar_kendaraan",
    "geojson": "geojsonProvinsi"
}

VEHICLE_FIELDS = {
    "id": "_id",
    "kode": "kode_kendaraan",
    "nopol": "kode_nopol",
    "jenis": "jenis_kendaraan",
    "max_berat": "max_berat_muatan_kg",
    "berat_sekarang": "berat_paket_sekarang_kg",
    "sisa_berat": "sisa_berat_muatan_kg",
    "riwayat_perjalanan": "riwayat_perjalanan",
    "nama_rute_utama": "nama_rute_utama_kendaraan",
    "list_barang": "list_barang",
    "rute": {
        "base": "rute",
        "dari_nama": "dari_lokasi_nama",
        "dari_hub": "dari_lokasi_hub_code",
        "ke_nama": "ke_lokasi_nama",
        "ke_tujuan": "ke_lokasi_tujuan_code"
    },
    "jadwal": {
        "base": "jadwal",
        "berangkat": "jam_berangkat",
        "estimasi_tiba": "estimasi_tiba"
    },
    "status": {
        "base": "status",
        "jenis": "jenis_status",
        "jenis_rute": "jenis_rute",
        "status_kend": "status_kend"
    }
}

TRANSACTION_FIELDS = {
    "id": "_id",
    "order_id": "orderId",
    "status": "status",
    "expected_delivery": "expected_delivery",
    "riwayat_transit": "riwayat_transit",
    "pengirim": {
        "base": "pengirim",
        "nama": "nama",
        "alamat": {
            "base": "alamat",
            "kodepos": "kodepos",
            "kota": "kota_kabupaten",
            "provinsi": "provinsi"
        }
    },
    "penerima": {
        "base": "penerima",
        "nama": "nama",
        "alamat": {
            "base": "alamat",
            "kodepos": "kodepos",
            "kota": "kota_kabupaten",
            "provinsi": "provinsi"
        }
    },
    "barang": {
        "base": "barang",
        "berat": "berat",
        "deskripsi": "deskripsi",
        "dimensi": "dimensi"
    },
    "timestamps": {
        "base": "timestamps",
        "created_at": "createdAt"
    },
    "hasilApi": {
        "base": "hasilApi",
        "tarif": {
            "base": "tarif",
            "serviceName": "serviceName"
        }
    }
}