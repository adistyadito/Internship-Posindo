# app.py (Full Code)
import os
import re
import traceback
from datetime import datetime, timedelta
from bson import ObjectId
from flask import Flask, render_template, request, jsonify, redirect, url_for, flash
from pymongo import MongoClient
from dotenv import load_dotenv
import locale
import json

# Perbaiki import
from db_config import COLLECTIONS, VEHICLE_FIELDS, TRANSACTION_FIELDS

load_dotenv()
app = Flask(__name__, template_folder='Template', static_folder='static')
app.secret_key = os.urandom(24)

MONGO_URI = os.getenv("MONGO_URI")
DB_NAME = "pos_indonesia"

if not MONGO_URI:
    raise ValueError("MONGO_URI tidak ditemukan! Pastikan ada file .env dan variabelnya sudah di-set.")

try:
    mongo_client = MongoClient(MONGO_URI)
    db = mongo_client[DB_NAME]
    transactions_collection = db[COLLECTIONS["transactions"]]
    vehicles_collection = db[COLLECTIONS["vehicles"]]
    geojson_collection = db[COLLECTIONS["geojson"]]

    mongo_client.server_info()
    print("Koneksi MongoDB berhasil!")
except Exception as e:
    print(f"Gagal koneksi ke MongoDB: {e}")
    exit()

try:
    locale.setlocale(locale.LC_TIME, 'id_ID.UTF-8')
except locale.Error:
    locale.setlocale(locale.LC_TIME, 'Indonesian_Indonesia.1252')

def convert_objectid(obj):
    if isinstance(obj, ObjectId):
        return str(obj)
    if isinstance(obj, list):
        return [convert_objectid(i) for i in obj]
    if isinstance(obj, dict):
        return {k: convert_objectid(v) for k, v in obj.items()}
    return obj

@app.template_filter('format_datetime')
def format_datetime_filter(value):
    if not value:
        return "N/A"
    dt_object = None
    if isinstance(value, datetime):
        dt_object = value
    elif isinstance(value, str):
        try:
            if '.' in value:
                value = value.split('.')[0]
            dt_object = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return value
    if dt_object:
        return dt_object.strftime('%d %B %Y, %H:%M')
    return value

@app.route('/add_vehicle', methods=['POST'])
def add_vehicle():
    try:
        data = request.get_json()
        VF = VEHICLE_FIELDS
        kode_kendaraan = data.get(VF['kode'], '').strip()
        kode_nopol = data.get(VF['nopol'], '').strip()
        jenis_kendaraan = data.get(VF['jenis'], '').strip()
        max_berat = int(data.get(VF['max_berat'], 0))
        nama_rute = data.get(VF['nama_rute_utama'], '').strip()
        rute = data.get(VF['rute']['base'], {})
        jadwal = data.get(VF['jadwal']['base'], {})
        if not all([kode_kendaraan, kode_nopol, jenis_kendaraan, max_berat, nama_rute]):
            return jsonify({'success': False, 'message': 'Semua field dasar wajib diisi!'}), 400
        new_vehicle = {
            VF['kode']: kode_kendaraan,
            VF['nopol']: kode_nopol,
            VF['jenis']: jenis_kendaraan,
            VF['max_berat']: max_berat,
            VF['berat_sekarang']: 0,
            VF['sisa_berat']: max_berat,
            VF['riwayat_perjalanan']: [],
            VF['nama_rute_utama']: nama_rute,
            VF['rute']['base']: {
                VF['rute']['dari_nama']: rute.get(VF['rute']['dari_nama']),
                VF['rute']['dari_hub']: rute.get(VF['rute']['dari_hub']),
                VF['rute']['ke_nama']: rute.get(VF['rute']['ke_nama']),
                VF['rute']['ke_tujuan']: rute.get(VF['rute']['ke_tujuan'])
            },
            VF['jadwal']['base']: {
                VF['jadwal']['berangkat']: jadwal.get(VF['jadwal']['berangkat']),
                VF['jadwal']['estimasi_tiba']: jadwal.get(VF['jadwal']['estimasi_tiba'])
            },
            VF['status']['base']: {
                VF['status']['jenis']: 'Tersedia',
                VF['status']['jenis_rute']: 'Tersedia',
                VF['status']['status_kend']: 'available'
            }
        }
        if vehicles_collection.find_one({VF['kode']: kode_kendaraan}):
            return jsonify({'success': False, 'message': 'Kode kendaraan sudah ada!'}), 400
        vehicles_collection.insert_one(new_vehicle)
        return jsonify({'success': True, 'message': 'Kendaraan berhasil ditambahkan!'})
    except Exception as e:
        print(f"Error di add_vehicle: {e}")
        return jsonify({'success': False, 'message': f'Error: {str(e)}'}), 500

@app.route('/tracking/<transaction_id>')
def tracking_details_page(transaction_id):
    TF = TRANSACTION_FIELDS
    transaction = transactions_collection.find_one({TF['order_id']: transaction_id})
    if not transaction:
        flash('ID Transaksi tidak ditemukan', 'error')
        return redirect(url_for('index'))
    package_details = {
        'orderId': transaction.get(TF['order_id'], 'N/A'),
        'status': transaction.get(TF['status'], 'N/A'),
        'expected_delivery': transaction.get(TF['expected_delivery'], 'N/A'),
        'barang': transaction.get(TF['barang']['base'], {}),
        'pengirim': {
            'nama': transaction.get(TF['pengirim']['base'], {}).get(TF['pengirim']['nama'], 'N/A'),
            'alamat': transaction.get(TF['pengirim']['base'], {}).get(TF['pengirim']['alamat']['base'], {})
        },
        'penerima': {
            'nama': transaction.get(TF['penerima']['base'], {}).get(TF['penerima']['nama'], 'N/A'),
            'alamat': transaction.get(TF['penerima']['base'], {}).get(TF['penerima']['alamat']['base'], {})
        },
        'riwayat_transit': transaction.get(TF['riwayat_transit'], [])
    }
    return render_template('trackingdetails.html', package=convert_objectid(package_details))

@app.route('/edit_vehicle', methods=['POST'])
def edit_vehicle():
    try:
        data = request.get_json()
        VF = VEHICLE_FIELDS
        original_kode = data.get('original_kode', '').strip()
        kode_kendaraan = data.get(VF['kode'], '').strip()
        if not vehicles_collection.find_one({VF['kode']: original_kode}):
            return jsonify({'success': False, 'message': 'Kendaraan tidak ditemukan!'}), 404
        if kode_kendaraan != original_kode and vehicles_collection.find_one({VF['kode']: kode_kendaraan}):
            return jsonify({'success': False, 'message': 'Kode kendaraan baru sudah digunakan!'}), 400
        update_data = {
            '$set': {
                VF['kode']: kode_kendaraan,
                VF['nopol']: data.get(VF['nopol'], '').strip(),
                VF['jenis']: data.get(VF['jenis'], '').strip(),
                VF['max_berat']: int(data.get(VF['max_berat'], 0)),
                VF['nama_rute_utama']: data.get(VF['nama_rute_utama'], '').strip(),
                f"{VF['rute']['base']}.{VF['rute']['dari_nama']}": data.get(VF['rute']['base'], {}).get(VF['rute']['dari_nama']),
                f"{VF['rute']['base']}.{VF['rute']['dari_hub']}": data.get(VF['rute']['base'], {}).get(VF['rute']['dari_hub']),
                f"{VF['rute']['base']}.{VF['rute']['ke_nama']}": data.get(VF['rute']['base'], {}).get(VF['rute']['ke_nama']),
                f"{VF['rute']['base']}.{VF['rute']['ke_tujuan']}": data.get(VF['rute']['base'], {}).get(VF['rute']['ke_tujuan']),
                f"{VF['jadwal']['base']}.{VF['jadwal']['berangkat']}": data.get(VF['jadwal']['base'], {}).get(VF['jadwal']['berangkat']),
                f"{VF['jadwal']['base']}.{VF['jadwal']['estimasi_tiba']}": data.get(VF['jadwal']['base'], {}).get(VF['jadwal']['estimasi_tiba']),
                f"{VF['status']['base']}.{VF['status']['status_kend']}": data.get('status', '').strip().lower()
            }
        }
        result = vehicles_collection.update_one({VF['kode']: original_kode}, update_data)
        if result.modified_count > 0:
            return jsonify({'success': True, 'message': 'Data kendaraan berhasil diperbarui.'})
        else:
            return jsonify({'success': False, 'message': 'Tidak ada perubahan pada data.'}), 400
    except Exception as e:
        print(f"Error di edit_vehicle: {e}")
        return jsonify({'success': False, 'message': f'Error: {str(e)}'}), 500

@app.route('/api/vehicles', methods=['GET'])
def api_vehicles():
    try:
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 20))
        VF = VEHICLE_FIELDS
        query = {}
        if jenis_filter := request.args.get('jenis'):
            if jenis_filter != 'all':
                query[VF['jenis']] = {'$regex': f'^{jenis_filter}$', '$options': 'i'}
        if status_filter := request.args.get('status'):
            if status_filter != 'all':
                query[f"{VF['status']['base']}.{VF['status']['status_kend']}"] = {'$regex': f'^{status_filter}$', '$options': 'i'}
        if search_term := request.args.get('search', '').strip():
            query['$or'] = [
                {VF['kode']: {'$regex': search_term, '$options': 'i'}},
                {VF['nopol']: {'$regex': search_term, '$options': 'i'}},
                {VF['jenis']: {'$regex': search_term, '$options': 'i'}}
            ]
        total_count = vehicles_collection.count_documents(query)
        vehicles = list(vehicles_collection.find(query).skip((page - 1) * per_page).limit(per_page))
        processed_vehicles = []
        for vehicle in vehicles:
            vehicle = convert_objectid(vehicle)
            max_weight = vehicle.get(VF['max_berat'], 0)
            current_weight = vehicle.get(VF['berat_sekarang'], 0)
            usage_percent = round((current_weight / max_weight * 100), 1) if max_weight > 0 else 0
            vehicle['usage_percent'] = usage_percent
            vehicle['bar_color'] = 'bg-red-600' if usage_percent > 80 else 'bg-yellow-600' if usage_percent > 50 else 'bg-green-600'
            processed_vehicles.append(vehicle)
        return jsonify({
            "success": True,
            "vehicles": processed_vehicles,
            "total_count": total_count,
            "page": page,
            "total_pages": (total_count + per_page - 1) // per_page
        })
    except Exception as e:
        print(f"Error di api_vehicles: {e}")
        return jsonify({"success": False, "message": str(e)}), 500

@app.route('/api/transactions', methods=['GET'])
def api_transactions():
    try:
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 5))
        TF = TRANSACTION_FIELDS

        print(f"DEBUG: Menerima request ke /api/transactions. Page: {page}, Per_page: {per_page}")

        status_filter = request.args.get('status', 'all').strip().lower()
        query = {}
        if status_filter == 'active':
            query[TF['status']] = {'$in': ['pending', 'processing', 'in transit', 'out for delivery', 'delivery', 'in location', 'on progress']}
        elif status_filter == 'completed':
            query[TF['status']] = {'$in': ['delivered', 'received', 'return']}
        elif status_filter != 'all':
            query[TF['status']] = {'$regex': f'^{status_filter}$', '$options': 'i'}

        if search_term := request.args.get('search', '').strip():
            search_query = {'$or': [
                {TF['order_id']: {'$regex': search_term, '$options': 'i'}},
                {f"{TF['pengirim']['base']}.{TF['pengirim']['nama']}": {'$regex': search_term, '$options': 'i'}},
                {f"{TF['penerima']['base']}.{TF['penerima']['nama']}": {'$regex': search_term, '$options': 'i'}},
                {f"{TF['pengirim']['base']}.{TF['pengirim']['alamat']['base']}.{TF['pengirim']['alamat']['provinsi']}": {'$regex': search_term, '$options': 'i'}},
                {f"{TF['penerima']['base']}.{TF['penerima']['alamat']['base']}.{TF['penerima']['alamat']['provinsi']}": {'$regex': search_term, '$options': 'i'}}
            ]}
            query = {'$and': [query, search_query]} if query else search_query

        print(f"DEBUG: Query yang digunakan: {query}")

        total_count = transactions_collection.count_documents(query)
        transactions = list(transactions_collection.find(query).sort([(f"{TF['timestamps']['base']}.{TF['timestamps']['created_at']}", -1)]).skip((page - 1) * per_page).limit(per_page))
        transactions = [convert_objectid(t) for t in transactions]

        print(f"DEBUG: Ditemukan {total_count} transaksi. Mengirim {len(transactions)} transaksi untuk halaman ini.")

        return jsonify({
            "success": True,
            "transactions": transactions,
            "total_count": total_count,
            "page": page,
            "total_pages": (total_count + per_page - 1) // per_page
        })

    except Exception as e:
        print(f"Error di api_transactions: {e}")
        return jsonify({"success": False, "message": "Gagal memuat data transaksi."}), 500

@app.route('/')
def index():
    TF = TRANSACTION_FIELDS
    VF = VEHICLE_FIELDS

    print("DEBUG: Menjalankan fungsi index(). Mencari data statistik.")

    stats = {'total': 0, 'delivered': 0, 'in_transit': 0, 'success_rate': 0}
    try:
        trans_pipeline = [
            {'$group': {
                '_id': None,
                'total': {'$sum': 1},
                'delivered': {'$sum': {'$cond': [{'$in': [{'$toLower': f'${TF["status"]}'}, ['delivered', 'received']]}, 1, 0]}},
                'in_transit': {'$sum': {'$cond': [{'$in': [{'$toLower': f'${TF["status"]}'}, ['in transit', 'delivery', 'out for delivery', 'processing', 'on progress']]}, 1, 0]}}
            }}
        ]
        trans_stats = list(transactions_collection.aggregate(trans_pipeline))
        stats = trans_stats[0] if trans_stats else {'total': 0, 'delivered': 0, 'in_transit': 0}
        stats['success_rate'] = round((stats['delivered'] / stats['total'] * 100), 1) if stats['total'] > 0 else 0
        print(f"DEBUG: Statistik transaksi berhasil: {stats}")
    except Exception as e:
        print(f"ERROR: Gagal mengambil statistik transaksi: {e}")

    vehicle_stats = {'total_vehicles': 0, 'active_routes': 0, 'available_vehicles': 0, 'maintenance_due': 0, 'avg_capacity': 0}

    labels_volume = []
    values_volume = []
    print("DEBUG: Mencari data volume transaksi.")
    try:
        end_date = datetime.now()
        start_date = end_date - timedelta(days=6)
        volume_pipeline = [
            {
                '$match': {
                    f"{TF['timestamps']['base']}.{TF['timestamps']['created_at']}": {
                        '$gte': start_date,
                        '$lte': end_date
                    }
                }
            },
            {
                '$group': {
                    '_id': {
                        '$dateToString': {
                            'format': "%Y-%m-%d",
                            'date': f"${TF['timestamps']['base']}.{TF['timestamps']['created_at']}"
                        }
                    },
                    'count': {'$sum': 1}
                }
            },
            {
                '$sort': {'_id': 1}
            }
        ]
        raw_volume_data = list(transactions_collection.aggregate(volume_pipeline))
        date_format = "%Y-%m-%d"
        daily_volumes = { (start_date + timedelta(days=i)).strftime(date_format): 0 for i in range(7) }
        for data in raw_volume_data:
            daily_volumes[data['_id']] = data['count']
        labels_volume = [datetime.strptime(date, date_format).strftime('%A') for date in daily_volumes.keys()]
        values_volume = list(daily_volumes.values())
        print(f"DEBUG: Data volume transaksi berhasil: {labels_volume}, {values_volume}")
    except Exception as e:
        print(f"ERROR: Gagal mengambil data volume: {e}")

    labels_service = []
    values_service = []
    print("DEBUG: Mencari data perbandingan layanan.")
    try:
        service_pipeline = [
            {
                '$match': {
                    f"{TF['hasilApi']['base']}.{TF['hasilApi']['tarif']['base']}.{TF['hasilApi']['tarif']['serviceName']}": {'$exists': True}
                }
            },
            {
                '$group': {
                    '_id': f"${TF['hasilApi']['base']}.{TF['hasilApi']['tarif']['base']}.{TF['hasilApi']['tarif']['serviceName']}",
                    'count': {'$sum': 1}
                }
            },
            {
                '$sort': {'count': -1}
            }
        ]
        raw_service_data = list(transactions_collection.aggregate(service_pipeline))
        labels_service = [item['_id'] for item in raw_service_data if item['_id']]
        values_service = [item['count'] for item in raw_service_data if item['_id']]
        print(f"DEBUG: Data layanan berhasil: {labels_service}, {values_service}")
    except Exception as e:
        print(f"ERROR: Gagal mengambil data layanan: {e}")

    berat_labels_fix = ["0-1kg", "1-2kg", "2-5kg", "5-10kg", "10-20kg", "20-50kg", "Lainnya"]
    values_berat = [0] * len(berat_labels_fix)
    print("DEBUG: Mencari data distribusi berat paket.")
    try:
        berat_bins = [0, 1000, 2000, 5000, 10000, 20000, 50000]
        berat_pipeline = [
            {
                '$match': {
                    f"{TF['barang']['base']}.{TF['barang']['berat']}": {'$exists': True}
                }
            },
            {
                '$bucket': {
                    'groupBy': f"${TF['barang']['base']}.{TF['barang']['berat']}",
                    'boundaries': berat_bins,
                    'default': 'Lainnya',
                    'output': {
                        'count': {'$sum': 1}
                    }
                }
            },
            {
                '$sort': {'_id': 1}
            }
        ]
        raw_berat_data = list(transactions_collection.aggregate(berat_pipeline))
        berat_map = {
            '0': 0, 1000: 1, 2000: 2, 5000: 3, 10000: 4, 20000: 5, 'Lainnya': 6
        }
        for item in raw_berat_data:
            if item['_id'] in berat_map:
                values_berat[berat_map[item['_id']]] = item['count']
            else:
                values_berat[berat_map['Lainnya']] += item['count']
        print(f"DEBUG: Data berat berhasil: {berat_labels_fix}, {values_berat}")
    except Exception as e:
        print(f"ERROR: Gagal mengambil data berat: {e}")

    return render_template('index.html',
                           stats=stats,
                           vehicle_stats=vehicle_stats,
                           transaction_labels=labels_volume,
                           transaction_values=values_volume,
                           service_labels=labels_service,
                           service_values=values_service,
                           berat_labels=berat_labels_fix,
                           berat_values=values_berat)

@app.route('/transaction/<transaction_id>')
def transaction_details(transaction_id):
    TF = TRANSACTION_FIELDS
    transaction = transactions_collection.find_one({TF['order_id']: transaction_id})
    if not transaction:
        flash('Transaksi tidak ditemukan', 'error')
        return redirect(url_for('index'))
    package_data = convert_objectid(transaction)
    package_data['service_type'] = transaction.get('hasilApi', {}).get('tarif', {}).get('serviceName', 'N/A')
    package_data['date_shipped'] = transaction.get(TF['timestamps']['base'], {}).get(TF['timestamps']['created_at'], 'N/A')
    pengirim_alamat_db = package_data.get('pengirim', {}).get('alamat', {})
    package_data['pengirim']['alamat_lengkap'] = f"{pengirim_alamat_db.get('desa_kelurahan', '')}, {pengirim_alamat_db.get('kecamatan', '')}, {pengirim_alamat_db.get('kota_kabupaten', '')}"
    package_data['pengirim']['kodepos'] = pengirim_alamat_db.get('kodepos', 'N/A')
    penerima_alamat_db = package_data.get('penerima', {}).get('alamat', {})
    package_data['penerima']['alamat_lengkap'] = f"{penerima_alamat_db.get('desa_kelurahan', '')}, {penerima_alamat_db.get('kecamatan', '')}, {penerima_alamat_db.get('kota_kabupaten', '')}"
    package_data['penerima']['kodepos'] = penerima_alamat_db.get('kodepos', 'N/A')
    formatted_transit = []
    for transit in package_data.get('riwayat_transit', []):
        formatted_transit.append({
            'status': transit.get('status_transit', 'N/A'),
            'timestamp': transit.get('waktu_berangkat', 'N/A'),
            'lokasi': f"Tiba di {transit.get('ke_lokasi_nama', 'Lokasi Tidak Dikenal')}"
        })
    package_data['riwayat_transit'] = formatted_transit
    return render_template('package.html', package=package_data)

@app.route('/print/<transaction_id>')
def print_transaction(transaction_id):
    TF = TRANSACTION_FIELDS
    transaction = transactions_collection.find_one({TF['order_id']: transaction_id})
    if not transaction:
        flash('Transaksi tidak ditemukan', 'error')
        return redirect(url_for('index'))
    package_for_print = {
        'orderId': transaction.get(TF['order_id'], 'N/A'),
        'status': transaction.get(TF['status'], 'N/A'),
        'serviceName': transaction.get('hasilApi', {}).get('tarif', {}).get('serviceName', 'N/A'),
        'createdAt': transaction.get(TF['timestamps']['base'], {}).get(TF['timestamps']['created_at'], 'N/A'),
        'pengirim': transaction.get(TF['pengirim']['base'], {}),
        'penerima': transaction.get(TF['penerima']['base'], {}),
        'barang': transaction.get(TF['barang']['base'], {})
    }
    current_date = datetime.now().strftime("%d %B %Y")
    return render_template('print_package.html', package=package_for_print, current_date=current_date)

@app.route('/vehicles')
def vehicles_page():
    VF = VEHICLE_FIELDS
    vehicle_pipeline = [
        {'$group': {
            '_id': None,
            'total_vehicles': {'$sum': 1},
            'active_routes': {'$sum': {'$cond': [{'$eq': [{'$toLower': f'${VF["status"]["base"]}.{VF["status"]["status_kend"]}'}, 'active']}, 1, 0]}},
            'available_vehicles': {'$sum': {'$cond': [{'$eq': [{'$toLower': f'${VF["status"]["base"]}.{VF["status"]["status_kend"]}'}, 'available']}, 1, 0]}},
            'maintenance_due': {'$sum': {'$cond': [{'$eq': [{'$toLower': f'${VF["status"]["base"]}.{VF["status"]["status_kend"]}'}, 'maintenance']}, 1, 0]}},
        }}
    ]
    vehicle_stats_res = list(vehicles_collection.aggregate(vehicle_pipeline))
    vehicle_stats = vehicle_stats_res[0] if vehicle_stats_res else {
        'total_vehicles': 0, 'active_routes': 0, 'available_vehicles': 0, 'maintenance_due': 0
    }
    return render_template('kendaraan.html', vehicle_stats=vehicle_stats)

@app.route('/vehicle/<vehicle_id>')
def vehicle_details_page(vehicle_id):
    VF = VEHICLE_FIELDS
    TF = TRANSACTION_FIELDS
    vehicle = vehicles_collection.find_one({VF['kode']: vehicle_id})
    if not vehicle:
        flash('Kendaraan tidak ditemukan', 'error')
        return redirect(url_for('vehicles_page'))
    package_ids = [p.get(TF['order_id']) for p in vehicle.get(VF['list_barang'], [])]
    packages_details = list(transactions_collection.find({TF['order_id']: {'$in': package_ids}}))
    packages_map = {p[TF['order_id']]: p for p in packages_details}
    formatted_packages = []
    for pkg_info in vehicle.get(VF['list_barang'], []):
        order_id = pkg_info.get(TF['order_id'])
        if order_id in packages_map:
            detail = packages_map[order_id]
            formatted_packages.append({
                'tracking_number': order_id,
                'sender_name': detail.get(TF['pengirim']['base'], {}).get(TF['pengirim']['nama'], 'N/A'),
                'recipient_name': detail.get(TF['penerima']['base'], {}).get(TF['penerima']['nama'], 'N/A'),
                'destination': detail.get(TF['penerima']['base'], {}).get(TF['penerima']['alamat']['base'], {}).get(TF['penerima']['alamat']['kota'], 'N/A'),
                'weight': pkg_info.get('berat_dimensi_kg', 0),
                'status': detail.get(TF['status'], 'N/A')
            })
    return render_template('detail_kendaraan.html', vehicle=convert_objectid(vehicle), packages=formatted_packages)

@app.route('/search', methods=['POST'])
def search_tracking():
    TF = TRANSACTION_FIELDS
    transaction_id = request.form.get('transaction_id', '').strip()
    if not transaction_id:
        flash('Silakan masukkan ID transaksi', 'warning')
        return redirect(url_for('index'))
    if transactions_collection.find_one({TF['order_id']: transaction_id}):
        return redirect(url_for('transaction_details', transaction_id=transaction_id))
    else:
        flash('ID Transaksi tidak ditemukan', 'error')
        return redirect(url_for('index'))

@app.route('/api/mapdata', methods=['GET'])
def api_mapdata():
    try:
        TF = TRANSACTION_FIELDS
        tipe = request.args.get('tipe', 'pengirim')
        
        field = f"${TF[tipe]['base']}.{TF[tipe]['alamat']['base']}.{TF[tipe]['alamat']['provinsi']}"

        pipeline = [
            {
                '$group': {
                    '_id': { '$toUpper': field },
                    'count': {'$sum': 1}
                }
            },
            {
                '$sort': {'count': -1}
            }
        ]
        
        results = list(transactions_collection.aggregate(pipeline))
        
        return jsonify(convert_objectid(results))
    
    except Exception as e:
        print(f"Error di api_mapdata: {e}")
        return jsonify({"success": False, "message": "Gagal memuat data peta."}), 500

@app.route('/api/geojson_provinsi', methods=['GET'])
def get_geojson_provinsi():
    try:
        features = list(geojson_collection.find({}, {'_id': 0}))

        geojson_data = {
            "type": "FeatureCollection",
            "features": features
        }
        return jsonify(geojson_data)

    except Exception as e:
        print(f"Error loading GeoJSON from DB: {e}")
        return jsonify({"success": False, "message": "Gagal memuat data GeoJSON."}), 500


if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5005))
    app.run(debug=True, port=port)