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
      setShowForm(false);
      await loadData();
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
      <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-[100dvh] animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex flex-col items-center justify-center py-24 text-error">
          <span className="material-symbols-outlined text-5xl mb-2">block</span>
          <p className="text-body-md">Akses ditolak. Halaman ini hanya untuk Admin.</p>
        </div>
      </main>
    );
  }

  const inputCls = "h-12 w-full rounded-lg border border-[#bfc9c1] bg-surface-container-low text-body-md px-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface";

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-[100dvh] animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="bg-primary text-on-primary rounded-2xl p-6 mb-6">
        <h2 className="text-title-lg font-bold flex items-center gap-2">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>manage_accounts</span>
          Manajemen Akun Kasir
        </h2>
        <p className="text-body-md text-on-primary/80 mt-1">Kelola akun kasir dan tetapkan akses ke cabang yang sesuai.</p>
      </div>

      {/* Toolbar & Search */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-sm mb-md">
        <div className="relative w-full sm:w-96">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
          <input
            type="text"
            placeholder="Cari kasir..."
            className="w-full pl-10 pr-4 py-2.5 bg-surface rounded-xl border border-outline-variant/30 text-body-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
            onChange={(e) => {
              // We'll implement search filtering in the map function
              const val = e.target.value.toLowerCase();
              const cards = document.querySelectorAll('.kasir-card');
              cards.forEach(card => {
                const name = card.getAttribute('data-name').toLowerCase();
                const username = card.getAttribute('data-username').toLowerCase();
                if (name.includes(val) || username.includes(val)) {
                  card.style.display = 'flex';
                } else {
                  card.style.display = 'none';
                }
              });
            }}
          />
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="w-full sm:w-auto h-12 px-md bg-primary text-on-primary rounded-xl text-label-md font-medium flex items-center justify-center gap-xs hover:shadow-md hover:scale-105 transition-all duration-300 shadow-sm"
        >
          <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>person_add</span>
          <span>Tambah Kasir</span>
        </button>
      </div>

      {/* Form modal will be rendered below */}

      {/* Daftar Kasir */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant opacity-50">
          <LoadingDots size="lg" className="text-primary my-4 mx-auto" />
          <p className="text-body-md">Memuat data...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-md">
          {kasirList.map((k) => (
            <div key={k.id} className="kasir-card bg-surface rounded-2xl shadow-sm border border-outline-variant/30 p-5 flex flex-col hover:shadow-md hover:border-primary/30 transition-all duration-300" data-name={k.nama_lengkap} data-username={k.username}>
              {/* Card Header: Avatar & Info */}
              <div className="flex items-start gap-4 mb-4">
                <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center text-on-primary text-title-lg font-bold shrink-0 shadow-sm">
                  {k.nama_lengkap.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-title-md font-bold text-on-surface truncate">{k.nama_lengkap}</h3>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold shadow-sm border uppercase tracking-wider ${k.role === 'admin' ? 'bg-primary-container text-on-primary-container border-primary/20' : 'bg-surface-container text-on-surface-variant border-outline-variant/20'}`}>
                      {k.role === "admin" ? "Admin" : "Kasir"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Body: Contact Info */}
              <div className="space-y-2 mb-6 flex-1">
                <div className="flex items-center gap-3 text-body-md text-on-surface-variant">
                  <span className="material-symbols-outlined text-[18px]">person</span>
                  <span className="truncate">@{k.username}</span>
                </div>
                <div className="flex items-start gap-3 text-body-md text-on-surface-variant">
                  <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">storefront</span>
                  <span className="line-clamp-2">
                    {k.cabang?.nama || (cabangList.find(c => c.id === k.cabang_id)?.nama) || "-"}
                  </span>
                </div>
              </div>

              {/* Card Footer: Actions */}
              <div className="flex items-center gap-2 pt-4 border-t border-outline-variant/20 mt-auto">
                <button
                  onClick={() => handleEdit(k)}
                  className="flex-1 h-10 flex items-center justify-center gap-1.5 bg-secondary-container/50 text-on-secondary-container rounded-lg hover:bg-secondary-container transition-colors text-label-md font-medium"
                >
                  <span className="material-symbols-outlined text-[16px]">edit</span>
                  Edit
                </button>
                {k.id !== currentUser?.id ? (
                  <button
                    onClick={() => handleDelete(k.id, k.nama_lengkap)}
                    className="flex-1 h-10 flex items-center justify-center gap-1.5 bg-surface-container-highest text-on-surface-variant rounded-lg hover:bg-outline-variant/30 transition-colors text-label-md font-medium"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                    Hapus
                  </button>
                ) : (
                  <div className="flex-1 h-10"></div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      <KasirFormModal
        isOpen={showForm}
        onClose={handleCancelEdit}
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
