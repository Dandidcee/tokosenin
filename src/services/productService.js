import api from "../lib/axios";

// ── Nama tabel & kolom (Untuk API Backend) ───────────────────
const ENDPOINT_PRODUCTS    = "/products";
const ENDPOINT_TRANSACTIONS = "/transactions";
const ENDPOINT_CABANG = "/cabang";
const ENDPOINT_PELANGGAN = "/pelanggan";
const ENDPOINT_SETTINGS = "/settings";

export async function fetchProducts(cabangId, isAdmin = false, tipe = null) {
  try {
    const params = new URLSearchParams();
    if (cabangId) params.append("cabang_id", cabangId);
    if (tipe) params.append("tipe", tipe);
    
    const response = await api.get(`${ENDPOINT_PRODUCTS}?${params.toString()}`);
    return response.data || [];
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

export async function importBulkProducts(products) {
  try {
    const response = await api.post(`${ENDPOINT_PRODUCTS}/bulk`, { products });
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

// ── 1.5 Pengaturan (Pajak & Biaya Layanan) ───────────
export async function fetchPengaturan() {
  try {
    const response = await api.get(ENDPOINT_SETTINGS);
    return response.data || {};
  } catch (err) {
    console.error("Gagal mengambil pengaturan:", err);
    return { 
      biaya_layanan: 0, 
      pajak_persen: 0,
      pembayaran_tunai_aktif: true,
      pembayaran_midtrans_aktif: false,
      pembayaran_qris_aktif: false,
      pembayaran_transfer_aktif: false,
      qris_image_url: null,
      mode_cabang_aktif: true,
      nama_toko: 'Toko Senin',
      struk_logo: null,
      struk_footer: null,
      struk_show_cashier: true,
      struk_show_date: true,
      struk_show_customer: true,
      struk_show_address: true,
      struk_show_name: true,
      struk_show_points: true,
      struk_show_watermark: true,
      struk_show_diskon: true,
      struk_show_pajak: true
    };
  }
}

export async function updatePengaturan(payload) {
  try {
    const response = await api.put(ENDPOINT_SETTINGS, payload);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('pengaturanUpdated'));
      localStorage.setItem('pengaturan_updated', Date.now().toString());
    }
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

// ── 1.6 Pengaturan Rahasia (Midtrans Server Key) ────────
export async function updatePengaturanRahasia(serverKey, isProduction) {
  try {
    await api.put(`${ENDPOINT_SETTINGS}/secret`, {
      midtrans_server_key: serverKey,
      midtrans_is_production: isProduction
    });
    return true;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

// ── 2. Simpan transaksi ──────────────────
export async function saveTransaction(payload, retryCount = 0) {
  try {
    const response = await api.post(ENDPOINT_TRANSACTIONS, payload);
    
    // Trigger refresh notification badge
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('refreshNotifications'));
    }
    
    return response.data;
  } catch (err) {
    // Backend returns 409 for duplicate order number
    if (err.response?.status === 409 && retryCount < 5) {
      const match = payload.order_number.match(/-(\d{3})$/);
      if (match) {
        const currentSeq = parseInt(match[1], 10);
        const newSeq = String(currentSeq + 1).padStart(3, '0');
        const newOrderNumber = payload.order_number.replace(/-(\d{3})$/, `-${newSeq}`);
        
        return saveTransaction({
          ...payload,
          order_number: newOrderNumber
        }, retryCount + 1);
      }
    }
    throw new Error(err.response?.data?.message || err.message);
  }
}

// ── 3. Ambil riwayat transaksi ────────────────────────
export async function fetchTransactions({ limit = 20, cabang_id = "" } = {}) {
  try {
    const params = new URLSearchParams();
    if (limit) params.append("limit", limit);
    if (cabang_id) params.append("cabang_id", cabang_id);
    
    const response = await api.get(`${ENDPOINT_TRANSACTIONS}?${params.toString()}`);
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
}

// ==========================================
// CABANG API
// ==========================================

export async function fetchCabangList() {
  try {
    const response = await api.get(ENDPOINT_CABANG);
    return response.data;
  } catch (err) {
    console.error('Error fetching cabang:', err);
    throw err;
  }
}

export async function addCabang(cabang) {
  try {
    const response = await api.post(ENDPOINT_CABANG, cabang);
    return response.data;
  } catch (err) {
    throw err;
  }
}

export async function updateCabang(id, updates) {
  try {
    const response = await api.put(`${ENDPOINT_CABANG}/${id}`, updates);
    return response.data;
  } catch (err) {
    throw err;
  }
}

export async function deleteCabang(id) {
  try {
    await api.delete(`${ENDPOINT_CABANG}/${id}`);
    return true;
  } catch (err) {
    throw err;
  }
}


// ==========================================
// PELANGGAN API
// ==========================================

export async function fetchPelangganList() {
  try {
    const response = await api.get(ENDPOINT_PELANGGAN);
    return response.data;
  } catch (err) {
    throw err;
  }
}

export async function addPelanggan(pelanggan) {
  try {
    const response = await api.post(ENDPOINT_PELANGGAN, pelanggan);
    return response.data;
  } catch (err) {
    throw err;
  }
}

export async function updatePelanggan(id, updates) {
  try {
    const response = await api.put(`${ENDPOINT_PELANGGAN}/${id}`, updates);
    return response.data;
  } catch (err) {
    throw err;
  }
}

export async function deletePelanggan(id) {
  try {
    await api.delete(`${ENDPOINT_PELANGGAN}/${id}`);
    return true;
  } catch (err) {
    throw err;
  }
}

export async function updatePoinPelangganManual(id, pointDiff) {
  try {
    const response = await api.post(`${ENDPOINT_PELANGGAN}/${id}/point`, { pointDiff });
    return response.data;
  } catch (err) {
    throw err;
  }
}
