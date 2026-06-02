import { useState, useEffect } from "react";
import api from "../lib/axios";
import { useAuth } from "../context/AuthContext";
import { fetchCabangList } from "../services/productService";
import AlertModal from "../components/AlertModal";
import ConfirmModal from "../components/ConfirmModal";
import KasirFormModal from "../components/KasirFormModal";
import LoadingDots from "../components/LoadingDots";
import CustomDropdown from "../components/CustomDropdown";

export default function ManajemenKasirPage() {
  const { kasir: currentUser } = useAuth();
  const isAdmin = currentUser?.role === "admin";

  const [kasirList, setKasirList] = useState([]);
  const [cabangList, setCabangList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formMsg, setFormMsg] = useState(null);
  
  // Modal states
  const [alertModal, setAlertModal] = useState({ isOpen: false, title: "", message: "", type: "info" });
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: "", message: "", onConfirm: null });

  const [form, setForm] = useState({
    nama_lengkap: "",
    username: "",
    password: "",
    cabang_id: "",
    role: "kasir"
  });

  useEffect(() => {
    if (!isAdmin) return;
    loadData();
  }, [isAdmin]);

  async function loadData() {
    setLoading(true);
    try {
      const cabangData = await fetchCabangList();
      if (cabangData) setCabangList(cabangData);

      const response = await api.get("/kasir");
      if (response.data) setKasirList(response.data);
    } catch (err) {
      console.error("Error loading data:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setFormMsg(null);

    try {
      if (editingId) {
        // Update existing kasir
        const updateData = {
          nama_lengkap: form.nama_lengkap.trim(),
          username: form.username.trim(),
          cabang_id: form.cabang_id || null,
          role: form.role
        };
        
        // Only update password if provided
        if (form.password) {
          updateData.password = form.password;
        }

        await api.put(`/kasir/${editingId}`, updateData);
        setFormMsg({ type: "success", msg: "Kasir berhasil diupdate!" });
      } else {
        // Insert new kasir
        if (!form.password) {
          setFormMsg({ type: "error", msg: "Password wajib diisi untuk kasir baru!" });
          setSaving(false);
          return;
        }

        await api.post("/kasir", {
          nama_lengkap: form.nama_lengkap.trim(),
          username: form.username.trim(),
          password: form.password,
          cabang_id: form.cabang_id || null,
          role: form.role
        });

        setFormMsg({ type: "success", msg: "Kasir berhasil ditambahkan!" });
      }

      setForm({ nama_lengkap: "", username: "", password: "", cabang_id: "", role: "kasir" });
      setEditingId(null);
      await loadData();
      // Form tetap terbuka, user bisa tutup manual atau tambah kasir lagi
    } catch (err) {
      setFormMsg({ type: "error", msg: err.message });
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(kasir) {
    setEditingId(kasir.id);
    setForm({
      nama_lengkap: kasir.nama_lengkap || "",
      username: kasir.username || "",
      password: "",
      cabang_id: kasir.cabang_id || "",
      role: kasir.role || "kasir"
    });
    setShowForm(true);
    setFormMsg(null);
  }

  function handleCancelEdit() {
    setEditingId(null);
    setForm({ nama_lengkap: "", username: "", password: "", cabang_id: "", role: "kasir" });
    setShowForm(false);
    setFormMsg(null);
  }

  async function handleDelete(id, nama) {
    setConfirmModal({
      isOpen: true,
      title: "Hapus Akun Kasir",
      message: `Yakin ingin menghapus akun kasir "${nama}"? Tindakan ini tidak dapat dibatalkan.`,
      type: "danger",
      onConfirm: async () => {
        try {
          await api.delete(`/kasir/${id}`);
          await loadData();
          setAlertModal({
            isOpen: true,
            title: "Berhasil",
            message: `Akun kasir "${nama}" berhasil dihapus.`,
            type: "success"
          });
        } catch (error) {
          setAlertModal({
            isOpen: true,
            title: "Gagal Menghapus",
            message: `Gagal menghapus: ${error.response?.data?.message || error.message}`,
            type: "error"
          });
        }
      }
    });
  }

  if (!isAdmin) {
    return (
      <main className="pt-20 pb-8 lg:ml-[280px] px-4 md:px-margin-page min-h-[100dvh]">
        <div className="flex flex-col items-center justify-center py-24 text-error">
          <span className="material-symbols-outlined text-5xl mb-2">block</span>
          <p className="text-body-md">Akses ditolak. Halaman ini hanya untuk Admin.</p>
        </div>
      </main>
    );
  }

  const inputCls = "h-12 w-full rounded-lg border border-[#bfc9c1] bg-surface-container-low text-body-md px-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface";

  return (
    <main className="pt-20 pb-8 lg:ml-[280px] px-4 md:px-margin-page min-h-[100dvh]">
      {/* Header */}
      <section className="mb-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-primary p-6 md:p-8 rounded-2xl shadow-sm relative overflow-hidden">
          {/* Aksen background dekoratif */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
          
          <div className="relative z-10">
            <h2 className="text-display-sm text-on-primary font-bold flex items-center gap-3 tracking-tight">
              <span className="material-symbols-outlined text-on-primary text-[40px]" style={{ fontVariationSettings: "'FILL' 1" }}>manage_accounts</span>
              Manajemen Akun Kasir
            </h2>
            <p className="text-body-lg text-on-primary/80 mt-2 max-w-2xl leading-relaxed">
              Kelola akun kasir dan tetapkan akses ke cabang yang sesuai.
            </p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-gutter mb-lg">
        <div className="bg-surface p-gutter rounded-2xl shadow-sm border border-outline-variant/30 hover:shadow-md hover:-translate-y-1 hover:border-primary/30 transition-all duration-300">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-surface-container-high mb-sm text-primary">
            <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>group</span>
          </div>
          <p className="text-headline-md text-on-surface font-bold">{kasirList.length}</p>
          <p className="text-label-md text-on-surface-variant">Total Akun</p>
        </div>
        <div className="bg-surface p-gutter rounded-2xl shadow-sm border border-outline-variant/30 hover:shadow-md hover:-translate-y-1 hover:border-primary/30 transition-all duration-300">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-surface-container-high mb-sm text-secondary">
            <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>badge</span>
          </div>
          <p className="text-headline-md text-on-surface font-bold">{kasirList.filter(k => k.role === "kasir").length}</p>
          <p className="text-label-md text-on-surface-variant">Kasir</p>
        </div>
        <div className="bg-surface p-gutter rounded-2xl shadow-sm border border-outline-variant/30 hover:shadow-md hover:-translate-y-1 hover:border-primary/30 transition-all duration-300">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-surface-container-high mb-sm text-tertiary">
            <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>admin_panel_settings</span>
          </div>
          <p className="text-headline-md text-on-surface font-bold">{kasirList.filter(k => k.role === "admin").length}</p>
          <p className="text-label-md text-on-surface-variant">Admin</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex justify-end gap-sm mb-md">
        <button
          onClick={() => setShowForm(!showForm)}
          className={`h-14 px-md rounded-xl text-label-md font-medium flex items-center gap-xs transition-all duration-300 shadow-sm ${
            showForm
              ? "bg-surface text-on-surface border border-outline-variant/30 hover:bg-surface-container-high"
              : "bg-primary text-on-primary hover:shadow-md hover:scale-105"
          }`}
        >
          <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>{showForm ? "close" : "add"}</span>
          <span className="hidden sm:inline">{showForm ? "Tutup Form" : "Tambah Kasir"}</span>
        </button>
      </div>

      {/* Form - Desktop Only */}
      {showForm && (
        <div className="hidden lg:block mb-md bg-surface border border-outline-variant/30 rounded-2xl p-md md:p-lg shadow-sm">
          <div className="flex items-center justify-between mb-md">
            <h3 className="text-headline-md text-primary flex items-center gap-xs">
              <span className="material-symbols-outlined">{editingId ? "edit" : "person_add"}</span>
              {editingId ? "Edit Akun Kasir" : "Tambah Akun Kasir Baru"}
            </h3>
            {editingId && (
              <button
                onClick={handleCancelEdit}
                className="text-label-md text-on-surface-variant hover:text-on-surface flex items-center gap-xs"
              >
                <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>close</span>
                Batal Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-md">
            <div className="space-y-xs">
              <label className="text-label-md text-on-surface-variant block">Nama Lengkap *</label>
              <input
                type="text"
                required
                value={form.nama_lengkap}
                onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })}
                placeholder="Contoh: Budi Santoso"
                className={inputCls}
              />
            </div>

            <div className="space-y-xs">
              <label className="text-label-md text-on-surface-variant block">Username *</label>
              <input
                type="text"
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="Contoh: budi123"
                className={inputCls}
              />
            </div>

            <div className="space-y-xs">
              <label className="text-label-md text-on-surface-variant block">
                Password {editingId ? "(Kosongkan jika tidak diubah)" : "*"}
              </label>
              <input
                type="password"
                required={!editingId}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={editingId ? "Kosongkan jika tidak diubah" : "Masukkan password"}
                className={inputCls}
              />
            </div>

            <div className="space-y-xs relative z-[15]">
              <label className="text-label-md text-on-surface-variant block">Cabang</label>
              <CustomDropdown
                placeholder="Pilih Cabang"
                options={cabangList.map(c => ({ value: String(c.id), label: c.nama }))}
                value={String(form.cabang_id || "")}
                onChange={(val) => setForm({ ...form, cabang_id: val })}
              />
            </div>

            <div className="space-y-xs relative z-10">
              <label className="text-label-md text-on-surface-variant block">Role *</label>
              <CustomDropdown
                placeholder="Pilih Role"
                options={[
                  { value: "kasir", label: "Kasir" },
                  { value: "admin", label: "Admin" }
                ]}
                value={form.role}
                onChange={(val) => setForm({ ...form, role: val })}
              />
            </div>

            {formMsg && (
              <div className={`col-span-full p-sm rounded-lg text-label-md text-center ${
                formMsg.type === "error" ? "bg-error-container text-on-error-container" : "bg-secondary-container text-on-secondary-container"
              }`}>
                {formMsg.msg}
              </div>
            )}

            <div className="col-span-full pt-md border-t border-outline-variant/20">
              <button
                type="submit"
                disabled={saving || !form.nama_lengkap.trim() || !form.username.trim() || (!editingId && !form.password.trim())}
                className="w-full h-12 bg-primary text-on-primary rounded-lg text-label-md font-bold flex items-center justify-center gap-sm shadow-sm hover:shadow-md hover:opacity-90 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <>
                    <span className="w-5 h-5 border-2 border-on-primary border-t-transparent rounded-full animate-spin"></span>
                    {editingId ? "Mengupdate..." : "Menyimpan..."}
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined" style={{ fontSize: "20px", fontVariationSettings: "'FILL' 1" }}>
                      {editingId ? "check_circle" : "save"}
                    </span>
                    {editingId ? "Update Akun" : "Simpan Akun"}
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
            <h3 className="text-title-lg text-on-surface font-bold">Daftar Akun Kasir</h3>
            <p className="text-body-md text-on-surface-variant mt-1">{kasirList.length} akun terdaftar</p>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant opacity-50">
            <LoadingDots size="lg" className="text-primary my-4 mx-auto" />
            <p className="text-body-md">Memuat data...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-surface-container-lowest border-b border-outline-variant/30 text-label-sm uppercase tracking-wider text-on-surface-variant">
                  <th className="px-md py-sm">Nama</th>
                  <th className="px-md py-sm">Username</th>
                  <th className="text-center px-md py-sm">Role</th>
                  <th className="px-md py-sm">Cabang</th>
                  <th className="text-center px-md py-sm w-[150px]">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {kasirList.map((k) => (
                  <tr key={k.id} className="border-b border-outline-variant/10 hover:bg-surface-container-low transition-colors">
                    <td className="px-md py-sm">
                      <p className="text-label-md text-on-surface font-semibold">{k.nama_lengkap}</p>
                    </td>
                    <td className="px-md py-sm">
                      <p className="text-label-md text-on-surface">{k.username}</p>
                    </td>
                    <td className="px-md py-sm text-center">
                      <span className={`text-label-sm px-sm py-xs rounded-full ${
                        k.role === "admin" 
                          ? "bg-primary-container text-on-primary-container" 
                          : "bg-surface-container text-on-surface-variant"
                      }`}>
                        {k.role === "admin" ? "Admin" : "Kasir"}
                      </span>
                    </td>
                    <td className="px-md py-sm">
                      <p className="text-label-md text-on-surface-variant">
                        {k.cabang?.nama || "—"}
                      </p>
                    </td>
                    <td className="px-md py-sm text-center">
                      <div className="flex items-center justify-center gap-xs">
                        <button
                          onClick={() => handleEdit(k)}
                          className="w-10 h-10 flex items-center justify-center text-primary bg-primary/10 hover:bg-primary hover:text-white rounded-full transition-all group-hover:scale-110 shadow-sm"
                          title="Edit"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>edit</span>
                        </button>
                        {k.id !== currentUser?.id && (
                          <button
                            onClick={() => handleDelete(k.id, k.nama_lengkap)}
                            className="w-10 h-10 flex items-center justify-center text-error bg-error/10 hover:bg-error hover:text-white rounded-full transition-all group-hover:scale-110 shadow-sm"
                            title="Hapus"
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>delete</span>
                          </button>
                        )}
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

      {/* Kasir Form Modal - Mobile Only */}
      <KasirFormModal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        form={form}
        setForm={setForm}
        editingId={editingId}
        saving={saving}
        formMsg={formMsg}
        onSave={handleSave}
        onCancelEdit={handleCancelEdit}
        isAdmin={isAdmin}
        cabangList={cabangList}
      />
    </main>
  );
}
