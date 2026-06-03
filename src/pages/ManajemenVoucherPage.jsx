import { useState, useEffect } from "react";
import api from "../lib/axios";
import { useAuth } from "../context/AuthContext";
import AlertModal from "../components/AlertModal";
import ConfirmModal from "../components/ConfirmModal";
import LoadingDots from "../components/LoadingDots";
import CustomDropdown from "../components/CustomDropdown";

export default function ManajemenVoucherPage() {
  const { kasir: currentUser } = useAuth();
  const isAdmin = currentUser?.role === "admin";

  const [vouchers, setVouchers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [alertModal, setAlertModal] = useState({ isOpen: false, title: "", message: "", type: "info" });
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: "", message: "", onConfirm: null });

  const [form, setForm] = useState({
    kode_voucher: "",
    nama_voucher: "",
    tipe_diskon: "nominal",
    nilai_diskon: "",
    min_pembelian: "",
    maks_diskon: "",
    kuota: "",
    tanggal_mulai: "",
    tanggal_berakhir: "",
    status: "aktif",
    pelanggan_id: ""
  });

  useEffect(() => {
    if (isAdmin) {
      loadData();
      loadCustomers();
    }
  }, [isAdmin]);

  async function loadCustomers() {
    try {
      const response = await api.get("/pelanggan");
      setCustomers(response.data);
    } catch (err) {
      console.error(err);
    }
  }

  async function loadData() {
    setLoading(true);
    try {
      const response = await api.get("/vouchers");
      setVouchers(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleAdd() {
    setForm({
      kode_voucher: "",
      nama_voucher: "",
      tipe_diskon: "nominal",
      nilai_diskon: "",
      min_pembelian: "",
      maks_diskon: "",
      kuota: "",
      tanggal_mulai: "",
      tanggal_berakhir: "",
      status: "aktif",
      pelanggan_id: ""
    });
    setEditingId(null);
    setShowForm(true);
  }

  function handleEdit(v) {
    setForm({
      kode_voucher: v.kode_voucher,
      nama_voucher: v.nama_voucher,
      tipe_diskon: v.tipe_diskon,
      nilai_diskon: v.nilai_diskon || "",
      min_pembelian: v.min_pembelian || "",
      maks_diskon: v.maks_diskon || "",
      kuota: v.kuota || "",
      tanggal_mulai: v.tanggal_mulai ? new Date(v.tanggal_mulai).toISOString().split('T')[0] : "",
      tanggal_berakhir: v.tanggal_berakhir ? new Date(v.tanggal_berakhir).toISOString().split('T')[0] : "",
      status: v.status || "aktif",
      pelanggan_id: v.pelanggan_id || ""
    });
    setEditingId(v.id);
    setShowForm(true);
  }

  async function handleDelete(id, kode) {
    setConfirmModal({
      isOpen: true,
      title: "Hapus Voucher",
      message: `Yakin ingin menghapus voucher ${kode}?`,
      type: "danger",
      onConfirm: async () => {
        try {
          await api.delete(`/vouchers/${id}`);
          await loadData();
          setAlertModal({ isOpen: true, title: "Berhasil", message: "Voucher berhasil dihapus", type: "success" });
        } catch (error) {
          setAlertModal({ isOpen: true, title: "Gagal", message: error.response?.data?.message || "Terjadi kesalahan", type: "error" });
        }
      }
    });
  }

  const openWhatsApp = (v) => {
    if (!v.pelanggan_hp) {
       setAlertModal({ isOpen: true, title: "Info", message: "Pelanggan ini tidak memiliki nomor HP yang tersimpan.", type: "error" });
       return;
    }
    const voucherLink = `${window.location.origin}/voucher/${v.kode_voucher}`;
    const diskonText = v.tipe_diskon === 'persen' ? `${v.nilai_diskon}%` : `Rp ${Number(v.nilai_diskon).toLocaleString('id-ID')}`;
    const message = `Halo ${v.pelanggan_nama},\n\nKami punya hadiah spesial untuk Anda! 🎁\nGunakan kode promo *${v.kode_voucher}* (${v.nama_voucher}) untuk mendapatkan diskon sebesar ${diskonText}.\n\nLihat detail dan gunakan voucher Anda di sini:\n${voucherLink}\n\nYuk belanja sekarang!`;
    const url = `https://wa.me/${v.pelanggan_hp.replace(/^0/, '62')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      if (editingId) {
        await api.put(`/vouchers/${editingId}`, payload);
        setAlertModal({ isOpen: true, title: "Sukses", message: "Voucher berhasil diupdate", type: "success" });
      } else {
        await api.post("/vouchers", payload);
        setAlertModal({ isOpen: true, title: "Sukses", message: "Voucher berhasil dibuat", type: "success" });
      }
      setShowForm(false);
      await loadData();
    } catch (err) {
      setAlertModal({ isOpen: true, title: "Error", message: err.response?.data?.message || err.message, type: "error" });
    } finally {
      setSaving(false);
    }
  }

  if (!isAdmin) {
    return (
      <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-[100dvh]">
        <div className="flex flex-col items-center justify-center py-24 text-error">
          <span className="material-symbols-outlined text-5xl mb-2">block</span>
          <p className="text-body-md">Akses ditolak. Halaman ini hanya untuk Admin.</p>
        </div>
      </main>
    );
  }

  const inputCls = "h-11 w-full rounded-lg border border-[#bfc9c1] bg-surface-container-low text-body-md px-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface";

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-[100dvh] animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-primary text-on-primary rounded-2xl p-6 mb-6">
        <h2 className="text-title-lg font-bold flex items-center gap-2">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>local_offer</span>
          Manajemen Voucher & Promo
        </h2>
        <p className="text-body-md text-on-primary/80 mt-1">Kelola kode voucher diskon untuk pelanggan.</p>
      </div>

      {!showForm ? (
        <>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-title-md font-bold text-on-surface">Daftar Voucher</h3>
            <button onClick={handleAdd} className="h-10 px-4 bg-primary text-on-primary rounded-lg text-label-md font-bold hover:shadow-md transition-all flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">add</span>
              Tambah Voucher
            </button>
          </div>

          {loading ? (
             <div className="flex justify-center py-10"><LoadingDots size="lg" className="text-primary"/></div>
          ) : vouchers.length === 0 ? (
             <div className="text-center py-10 text-on-surface-variant bg-surface rounded-xl border border-outline-variant/20">Belum ada voucher</div>
          ) : (
            <div className="bg-surface rounded-xl border border-outline-variant/30 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline-variant/30">
                      <th className="p-4 text-label-md font-bold text-on-surface">Kode</th>
                      <th className="p-4 text-label-md font-bold text-on-surface">Nama Promo</th>
                      <th className="p-4 text-label-md font-bold text-on-surface">Nilai Diskon</th>
                      <th className="p-4 text-label-md font-bold text-on-surface">Target Customer</th>
                      <th className="p-4 text-label-md font-bold text-on-surface">Kuota</th>
                      <th className="p-4 text-label-md font-bold text-on-surface">Status</th>
                      <th className="p-4 text-label-md font-bold text-on-surface text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vouchers.map(v => (
                      <tr key={v.id} className="border-b border-outline-variant/20 hover:bg-surface-container-lowest transition-colors">
                        <td className="p-4 font-bold text-primary">{v.kode_voucher}</td>
                        <td className="p-4 text-body-md text-on-surface">{v.nama_voucher}</td>
                        <td className="p-4 text-body-md text-on-surface">
                          {v.tipe_diskon === 'persen' ? `${v.nilai_diskon}%` : `Rp ${Number(v.nilai_diskon).toLocaleString('id-ID')}`}
                        </td>
                        <td className="p-4 text-body-md text-on-surface">
                          {v.pelanggan_nama ? (
                            <span className="flex items-center gap-1 text-primary font-medium">
                              <span className="material-symbols-outlined text-[16px]">person</span>
                              {v.pelanggan_nama}
                            </span>
                          ) : 'Semua Pelanggan'}
                        </td>
                        <td className="p-4 text-body-md text-on-surface">
                          {v.kuota ? `${v.terpakai}/${v.kuota}` : 'Tanpa batas'}
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded-md text-[11px] font-bold uppercase ${v.status === 'aktif' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container text-on-surface-variant'}`}>
                            {v.status}
                          </span>
                        </td>
                        <td className="p-4 text-center flex items-center justify-center gap-1">
                          {v.pelanggan_id && (
                             <button onClick={() => openWhatsApp(v)} className="text-green-600 hover:text-green-800 p-1" title="Kirim Promo via WA"><span className="material-symbols-outlined text-[20px]">chat</span></button>
                          )}
                          <button onClick={() => handleEdit(v)} className="text-secondary hover:text-secondary-container p-1" title="Edit"><span className="material-symbols-outlined text-[20px]">edit</span></button>
                          <button onClick={() => handleDelete(v.id, v.kode_voucher)} className="text-error hover:text-error-container p-1" title="Hapus"><span className="material-symbols-outlined text-[20px]">delete</span></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-surface rounded-xl shadow-sm border border-outline-variant/30 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-title-md font-bold text-on-surface">{editingId ? "Edit Voucher" : "Buat Voucher Baru"}</h3>
            <button onClick={() => setShowForm(false)} className="text-on-surface-variant hover:text-on-surface"><span className="material-symbols-outlined">close</span></button>
          </div>
          
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-label-sm font-semibold text-on-surface-variant">Kode Voucher *</label>
              <input type="text" required value={form.kode_voucher} disabled={!!editingId} onChange={e => setForm({...form, kode_voucher: e.target.value.toUpperCase()})} placeholder="Contoh: MERDEKA50" className={inputCls} />
            </div>
            <div className="space-y-1">
              <label className="text-label-sm font-semibold text-on-surface-variant">Nama Promo *</label>
              <input type="text" required value={form.nama_voucher} onChange={e => setForm({...form, nama_voucher: e.target.value})} placeholder="Contoh: Diskon Kemerdekaan" className={inputCls} />
            </div>
            
            <div className="space-y-1">
              <label className="text-label-sm font-semibold text-on-surface-variant">Target Pelanggan (Opsional)</label>
              <CustomDropdown 
                value={form.pelanggan_id} 
                onChange={val => setForm({...form, pelanggan_id: val})}
                placeholder="-- Semua Pelanggan --"
                className="h-11 rounded-lg bg-surface-container-low border border-[#bfc9c1] text-on-surface"
                options={[
                  { label: "-- Semua Pelanggan --", value: "" },
                  ...customers.map(c => ({ label: c.nama, value: c.id }))
                ]}
              />
            </div>
            
            <div className="space-y-1">
              <label className="text-label-sm font-semibold text-on-surface-variant">Tipe Diskon *</label>
              <CustomDropdown 
                value={form.tipe_diskon} 
                onChange={val => setForm({...form, tipe_diskon: val})}
                searchable={false}
                className="h-11 rounded-lg bg-surface-container-low border border-[#bfc9c1] text-on-surface"
                options={[
                  { label: "Nominal (Rp)", value: "nominal" },
                  { label: "Persentase (%)", value: "persen" }
                ]}
              />
            </div>
            <div className="space-y-1">
              <label className="text-label-sm font-semibold text-on-surface-variant">Nilai Diskon *</label>
              <input type="number" required value={form.nilai_diskon} onChange={e => setForm({...form, nilai_diskon: e.target.value})} placeholder={form.tipe_diskon === 'persen' ? "Contoh: 10" : "Contoh: 15000"} className={inputCls} />
            </div>

            {form.tipe_diskon === 'persen' && (
              <div className="space-y-1">
                <label className="text-label-sm font-semibold text-on-surface-variant">Maksimal Diskon (Opsional)</label>
                <input type="number" value={form.maks_diskon} onChange={e => setForm({...form, maks_diskon: e.target.value})} placeholder="Contoh: 50000" className={inputCls} />
              </div>
            )}
            
            <div className="space-y-1">
              <label className="text-label-sm font-semibold text-on-surface-variant">Minimum Pembelian (Opsional)</label>
              <input type="number" value={form.min_pembelian} onChange={e => setForm({...form, min_pembelian: e.target.value})} placeholder="Contoh: 100000" className={inputCls} />
            </div>

            <div className="space-y-1">
              <label className="text-label-sm font-semibold text-on-surface-variant">Batas Kuota Penggunaan (Opsional)</label>
              <input type="number" value={form.kuota} onChange={e => setForm({...form, kuota: e.target.value})} placeholder="Contoh: 100" className={inputCls} />
            </div>

            <div className="space-y-1">
              <label className="text-label-sm font-semibold text-on-surface-variant">Status</label>
              <CustomDropdown 
                value={form.status} 
                onChange={val => setForm({...form, status: val})}
                searchable={false}
                className="h-11 rounded-lg bg-surface-container-low border border-[#bfc9c1] text-on-surface"
                options={[
                  { label: "Aktif", value: "aktif" },
                  { label: "Nonaktif", value: "nonaktif" }
                ]}
              />
            </div>

            <div className="space-y-1">
              <label className="text-label-sm font-semibold text-on-surface-variant">Tanggal Mulai (Opsional)</label>
              <input type="date" value={form.tanggal_mulai} onChange={e => setForm({...form, tanggal_mulai: e.target.value})} className={inputCls} />
            </div>
            
            <div className="space-y-1">
              <label className="text-label-sm font-semibold text-on-surface-variant">Tanggal Berakhir (Opsional)</label>
              <input type="date" value={form.tanggal_berakhir} onChange={e => setForm({...form, tanggal_berakhir: e.target.value})} className={inputCls} />
            </div>

            <div className="col-span-1 md:col-span-2 pt-4 flex gap-4">
              <button type="button" onClick={() => setShowForm(false)} className="flex-1 h-12 border-2 border-outline-variant text-on-surface font-bold rounded-lg hover:bg-surface-container">Batal</button>
              <button type="submit" disabled={saving} className="flex-1 h-12 bg-primary text-on-primary font-bold rounded-lg hover:bg-primary/90 flex items-center justify-center gap-2">
                {saving ? "Menyimpan..." : "Simpan Voucher"}
              </button>
            </div>
          </form>
        </div>
      )}

      <AlertModal isOpen={alertModal.isOpen} onClose={() => setAlertModal({...alertModal, isOpen: false})} title={alertModal.title} message={alertModal.message} type={alertModal.type} />
      <ConfirmModal isOpen={confirmModal.isOpen} onClose={() => setConfirmModal({...confirmModal, isOpen: false})} onConfirm={confirmModal.onConfirm} title={confirmModal.title} message={confirmModal.message} type={confirmModal.type} />
    </main>
  );
}
