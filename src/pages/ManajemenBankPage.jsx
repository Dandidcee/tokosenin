import { useState, useEffect } from "react";
import api from "../lib/axios";
import { useAuth } from "../context/AuthContext";
import AlertModal from "../components/AlertModal";
import ConfirmModal from "../components/ConfirmModal";
import LoadingDots from "../components/LoadingDots";

export default function ManajemenBankPage() {
  const { kasir } = useAuth();
  const isAdmin = kasir?.role === "admin";

  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formMsg, setFormMsg] = useState(null);
  
  // Modal states
  const [alertModal, setAlertModal] = useState({ isOpen: false, title: "", message: "", type: "info" });
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: "", message: "", onConfirm: null });

  const [form, setForm] = useState({
    nama_bank: "",
    nomor_rekening: "",
    atas_nama: "",
    aktif: true
  });

  useEffect(() => {
    loadBanks();
  }, []);

  const loadBanks = async () => {
    setLoading(true);
    try {
      const response = await api.get("/bank");
      setBanks(response.data.data || response.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormMsg(null);

    try {
      if (editingId) {
        // Update
        await api.put(`/bank/${editingId}`, {
          nama_bank: form.nama_bank.trim(),
          nomor_rekening: form.nomor_rekening.trim(),
          atas_nama: form.atas_nama.trim(),
          aktif: form.aktif
        });
        setFormMsg({ type: "success", msg: "Bank berhasil diupdate!" });
      } else {
        // Insert
        await api.post("/bank", {
          nama_bank: form.nama_bank.trim(),
          nomor_rekening: form.nomor_rekening.trim(),
          atas_nama: form.atas_nama.trim(),
          aktif: form.aktif
        });
        setFormMsg({ type: "success", msg: "Bank berhasil ditambahkan!" });
      }

      setForm({ nama_bank: "", nomor_rekening: "", atas_nama: "", aktif: true });
      setEditingId(null);
      await loadBanks();
    } catch (err) {
      setFormMsg({ type: "error", msg: err.response?.data?.message || err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (bank) => {
    setEditingId(bank.id);
    setForm({
      nama_bank: bank.nama_bank || "",
      nomor_rekening: bank.nomor_rekening || "",
      atas_nama: bank.atas_nama || "",
      aktif: bank.aktif ?? true
    });
    setShowForm(true);
    setFormMsg(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm({ nama_bank: "", nomor_rekening: "", atas_nama: "", aktif: true });
    setShowForm(false);
    setFormMsg(null);
  };

  const handleDelete = async (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Hapus Bank Account",
      message: "Yakin ingin menghapus bank ini? Tindakan ini tidak dapat dibatalkan.",
      type: "danger",
      onConfirm: async () => {
        try {
          await api.delete(`/bank/${id}`);
          await loadBanks();
          setAlertModal({
            isOpen: true,
            title: "Berhasil",
            message: "Bank berhasil dihapus.",
            type: "success"
          });
        } catch (err) {
          setAlertModal({
            isOpen: true,
            title: "Gagal Menghapus",
            message: `Gagal menghapus: ${err.response?.data?.message || err.message}`,
            type: "error"
          });
        }
      }
    });
  };

  const handleToggleAktif = async (bank) => {
    try {
      await api.put(`/bank/${bank.id}`, { aktif: !bank.aktif });
      await loadBanks();
    } catch (err) {
      setAlertModal({
        isOpen: true,
        title: "Gagal Mengubah Status",
        message: `Gagal mengubah status: ${err.response?.data?.message || err.message}`,
        type: "error"
      });
    }
  };

  const inputCls = "h-12 w-full rounded-lg border border-[#bfc9c1] bg-surface-container-low text-body-md px-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface";

  if (!isAdmin) {
    return (
      <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-gutter md:px-margin-page min-h-[100dvh] flex items-center justify-center animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="text-center">
          <span className="material-symbols-outlined text-6xl text-error mb-4 block">lock</span>
          <h2 className="text-headline-lg text-on-surface mb-2">Akses Ditolak</h2>
          <p className="text-body-md text-on-surface-variant">Halaman ini hanya dapat diakses oleh Admin.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-gutter md:px-margin-page min-h-[100dvh] animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <section className="mb-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-primary p-6 md:p-8 rounded-2xl shadow-sm relative overflow-hidden">
          {/* Aksen background dekoratif */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
          
          <div className="relative z-10">
            <h2 className="text-display-sm text-on-primary font-bold flex items-center gap-3 tracking-tight">
              <span className="material-symbols-outlined text-on-primary text-[40px]" style={{ fontVariationSettings: "'FILL' 1" }}>account_balance</span>
              Manajemen Bank
            </h2>
            <p className="text-body-lg text-on-primary/80 mt-2 max-w-2xl leading-relaxed">
              Kelola daftar rekening bank yang digunakan.
            </p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-gutter mb-lg">
        <div className="bg-surface p-gutter rounded-2xl shadow-sm border border-outline-variant/30 hover:shadow-md hover:-translate-y-1 hover:border-primary/30 transition-all duration-300">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-surface-container-high mb-sm text-primary">
            <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>account_balance</span>
          </div>
          <p className="text-headline-md text-on-surface font-bold">{banks.length}</p>
          <p className="text-label-md text-on-surface-variant">Total Bank</p>
        </div>
        <div className="bg-surface p-gutter rounded-2xl shadow-sm border border-outline-variant/30 hover:shadow-md hover:-translate-y-1 hover:border-primary/30 transition-all duration-300">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-surface-container-high mb-sm text-secondary">
            <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
          </div>
          <p className="text-headline-md text-on-surface font-bold">{banks.filter(b => b.aktif).length}</p>
          <p className="text-label-md text-on-surface-variant">Bank Aktif</p>
        </div>
        <div className="bg-surface p-gutter rounded-2xl shadow-sm border border-outline-variant/30 hover:shadow-md hover:-translate-y-1 hover:border-primary/30 transition-all duration-300">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-surface-container-high mb-sm text-on-surface-variant">
            <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>cancel</span>
          </div>
          <p className="text-headline-md text-on-surface font-bold">{banks.filter(b => !b.aktif).length}</p>
          <p className="text-label-md text-on-surface-variant">Bank Nonaktif</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row justify-end gap-sm mb-md">
        <button
          onClick={loadBanks}
          className="h-14 px-md border border-outline-variant/30 bg-surface text-primary rounded-xl text-label-md font-medium flex items-center justify-center gap-xs hover:bg-surface-container-highest transition-all duration-300 shadow-sm"
        >
          <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>refresh</span>
          <span className="hidden sm:inline">Refresh</span>
        </button>
        <button
          onClick={() => setShowForm(!showForm)}
          className={`h-14 px-md rounded-xl text-label-md font-medium flex items-center justify-center gap-xs transition-all duration-300 shadow-sm ${
            showForm
              ? "bg-surface text-on-surface border border-outline-variant/30 hover:bg-surface-container-high"
              : "bg-primary text-on-primary hover:shadow-md hover:scale-105"
          }`}
        >
          <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>{showForm ? "close" : "add"}</span>
          <span className="hidden sm:inline">{showForm ? "Tutup Form" : editingId ? "Edit Bank" : "Tambah Bank"}</span>
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="mb-md bg-surface border border-outline-variant/30 rounded-2xl p-md md:p-lg shadow-sm field-enter">
          <div className="flex items-center justify-between mb-md">
            <h3 className="text-title-lg text-on-surface font-bold flex items-center gap-xs">
              <span className="material-symbols-outlined">{editingId ? "edit" : "add_circle"}</span>
              {editingId ? "Edit Bank Account" : "Tambah Bank Account Baru"}
            </h3>
            {editingId && (
              <button
                onClick={handleCancelEdit}
                className="text-label-md text-on-surface-variant hover:text-on-surface flex items-center gap-xs p-2 rounded-full hover:bg-surface-container-highest"
              >
                <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>close</span>
                Batal Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-md">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
              {/* Nama Bank */}
              <div className="space-y-xs">
                <label className="text-label-md text-on-surface-variant block">Nama Bank *</label>
                <input
                  type="text"
                  required
                  value={form.nama_bank}
                  onChange={(e) => setForm({ ...form, nama_bank: e.target.value })}
                  placeholder="Contoh: BCA"
                  className={inputCls}
                />
              </div>

              {/* Nomor Rekening */}
              <div className="space-y-xs">
                <label className="text-label-md text-on-surface-variant block">Nomor Rekening *</label>
                <input
                  type="text"
                  required
                  value={form.nomor_rekening}
                  onChange={(e) => setForm({ ...form, nomor_rekening: e.target.value })}
                  placeholder="1234567890"
                  className={inputCls}
                />
              </div>

              {/* Atas Nama */}
              <div className="space-y-xs md:col-span-2">
                <label className="text-label-md text-on-surface-variant block">Atas Nama *</label>
                <input
                  type="text"
                  required
                  value={form.atas_nama}
                  onChange={(e) => setForm({ ...form, atas_nama: e.target.value })}
                  placeholder="Toko Senin"
                  className={inputCls}
                />
              </div>

              {/* Status Aktif */}
              <div className="space-y-xs md:col-span-2">
                <label className="flex items-center gap-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.aktif}
                    onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
                    className="w-5 h-5 rounded border-[#bfc9c1] text-primary focus:ring-2 focus:ring-primary cursor-pointer"
                  />
                  <span className="text-label-md text-on-surface">Bank Aktif</span>
                </label>
              </div>
            </div>

            {formMsg && (
              <div className={`p-sm rounded-lg text-label-md text-center ${
                formMsg.type === "error" ? "bg-error-container text-on-error-container" : "bg-secondary-container text-on-secondary-container"
              }`}>
                {formMsg.msg}
              </div>
            )}

            <div className="pt-md border-t border-outline-variant/20">
              <button
                type="submit"
                disabled={saving || !form.nama_bank.trim() || !form.nomor_rekening.trim() || !form.atas_nama.trim()}
                className="w-full h-14 bg-primary text-on-primary rounded-xl text-label-md font-bold flex items-center justify-center gap-sm shadow-sm hover:shadow-md hover:opacity-90 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
              >
                {saving ? (
                  <>
                    <LoadingDots size="sm" />
                    {editingId ? "Mengupdate..." : "Menyimpan..."}
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined" style={{ fontSize: "20px", fontVariationSettings: "'FILL' 1" }}>
                      {editingId ? "check_circle" : "save"}
                    </span>
                    {editingId ? "Update Bank" : "Simpan Bank"}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden">
        <div className="p-gutter bg-surface-container-lowest border-b border-outline-variant/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-title-lg text-on-surface font-bold">Daftar Bank Account</h3>
            <p className="text-body-md text-on-surface-variant mt-1">{banks.length} akun terdaftar</p>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant opacity-50">
            <LoadingDots size="lg" className="text-primary my-4 mx-auto" />
            <p className="text-body-md">Memuat data bank...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-16 text-error">
            <span className="material-symbols-outlined text-5xl mb-2">error</span>
            <p className="text-body-md">{error}</p>
          </div>
        ) : banks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant opacity-50">
            <span className="material-symbols-outlined text-5xl mb-2">account_balance</span>
            <p className="text-body-md">Belum ada bank account</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-surface-container-lowest border-b border-outline-variant/30 text-label-sm uppercase tracking-wider text-on-surface-variant">
                  <th className="px-md py-sm">Nama Bank</th>
                  <th className="px-md py-sm">Nomor Rekening</th>
                  <th className="px-md py-sm">Atas Nama</th>
                  <th className="text-center px-md py-sm">Status</th>
                  <th className="text-center px-md py-sm w-[150px]">Aksi</th>
                </tr>
              </thead>
              <tbody className="text-body-md text-on-surface-variant">
                {banks.map((bank) => (
                  <tr key={bank.id} className="border-b border-outline-variant/10 hover:bg-surface-container-lowest transition-colors">
                    <td className="px-md py-sm">
                      <div className="flex items-center gap-sm">
                        <span className="material-symbols-outlined text-primary" style={{ fontSize: "20px" }}>account_balance</span>
                        <span className="text-label-md text-on-surface font-semibold">{bank.nama_bank}</span>
                      </div>
                    </td>
                    <td className="px-md py-sm">
                      <span className="text-label-md text-on-surface font-mono">{bank.nomor_rekening}</span>
                    </td>
                    <td className="px-md py-sm">
                      <span className="text-label-md text-on-surface-variant">{bank.atas_nama}</span>
                    </td>
                    <td className="px-md py-sm text-center">
                      <button
                        onClick={() => handleToggleAktif(bank)}
                        className={`inline-flex items-center gap-xs px-sm py-xs rounded-full text-label-sm transition-all ${
                          bank.aktif
                            ? "bg-secondary-container text-on-secondary-container hover:opacity-80"
                            : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                        }`}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: "16px" }}>
                          {bank.aktif ? "check_circle" : "cancel"}
                        </span>
                        {bank.aktif ? "Aktif" : "Nonaktif"}
                      </button>
                    </td>
                    <td className="px-md py-sm">
                      <div className="flex items-center justify-center gap-xs">
                        <button
                          onClick={() => handleEdit(bank)}
                          className="w-10 h-10 flex items-center justify-center text-primary bg-primary/10 hover:bg-primary hover:text-white rounded-full transition-all group-hover:scale-110 shadow-sm"
                          title="Edit"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(bank.id)}
                          className="w-10 h-10 flex items-center justify-center text-error bg-error/10 hover:bg-error hover:text-white rounded-full transition-all group-hover:scale-110 shadow-sm"
                          title="Hapus"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
      />
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        type={confirmModal.type || "warning"}
      />
    </main>
  );
}
