import { useState, useEffect } from "react";
import { fetchCabangList, addCabang, updateCabang, deleteCabang, fetchPengaturan } from "../services/productService";
import LoadingDots from "../components/LoadingDots";
import FeatureGate from "../components/FeatureGate";

export default function ManajemenCabangPage() {
  const [cabangList, setCabangList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCabang, setEditingCabang] = useState(null);
  const [multiCabangUnlocked, setMultiCabangUnlocked] = useState(false);
  
  // Form State
  const [nama, setNama] = useState("");
  const [alamat, setAlamat] = useState("");
  const [telepon, setTelepon] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    loadCabang();
  }, []);

  async function loadCabang() {
    setLoading(true);
    try {
      const [data, pengaturan] = await Promise.all([
        fetchCabangList(),
        fetchPengaturan()
      ]);
      setCabangList(data || []);
      setMultiCabangUnlocked(pengaturan?.limits?.multi_cabang ?? false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleOpenModal = (cabang = null) => {
    setErrorMsg("");
    setEditingCabang(cabang);
    if (cabang) {
      setNama(cabang.nama);
      setAlamat(cabang.alamat || "");
      setTelepon(cabang.telepon || "");
    } else {
      setNama("");
      setAlamat("");
      setTelepon("");
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingCabang(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nama.trim()) {
      setErrorMsg("Nama cabang wajib diisi");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const payload = { nama, alamat, telepon };

      if (editingCabang) {
        await updateCabang(editingCabang.id, payload);
      } else {
        await addCabang(payload);
      }
      
      handleCloseModal();
      loadCabang();
    } catch (err) {
      setErrorMsg(err.message || "Gagal menyimpan cabang");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id, namaCabang) => {
    if (window.confirm(`Yakin ingin menghapus cabang "${namaCabang}"? Semua data stok yang terhubung mungkin akan terdampak.`)) {
      try {
        await deleteCabang(id);
        loadCabang();
      } catch (err) {
        alert("Gagal menghapus cabang: " + err.message);
      }
    }
  };

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-screen animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <section className="mb-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-primary p-6 md:p-8 rounded-2xl shadow-sm relative overflow-hidden">
          {/* Aksen background dekoratif */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
          
          <div className="relative z-10">
            <h2 className="text-display-sm text-on-primary font-bold flex items-center gap-3 tracking-tight">
              <span className="material-symbols-outlined text-on-primary text-[40px]" style={{ fontVariationSettings: "'FILL' 1" }}>storefront</span>
              Manajemen Cabang
            </h2>
            <p className="text-body-lg text-on-primary/80 mt-2 max-w-2xl leading-relaxed">
              Kelola daftar cabang atau lokasi toko Anda secara komprehensif.
            </p>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="flex justify-end gap-sm mb-md">
        <FeatureGate isLocked={!multiCabangUnlocked && cabangList.length > 0} featureName="Multi-Cabang" requiredTier="Pro">
          <button
            onClick={() => handleOpenModal()}
            className="h-14 px-md bg-primary text-on-primary rounded-xl text-label-md font-medium flex items-center gap-xs hover:shadow-md hover:scale-105 transition-all duration-300 shadow-sm"
          >
            <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>add_business</span>
            <span className="hidden sm:inline">Tambah Cabang</span>
          </button>
        </FeatureGate>
      </div>

      {/* Table */}
      <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden">
        <div className="p-gutter bg-surface-container-lowest border-b border-outline-variant/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-title-lg text-on-surface font-bold">Daftar Cabang</h3>
            <p className="text-body-md text-on-surface-variant mt-1">{cabangList.length} cabang terdaftar</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-surface-container-lowest border-b border-outline-variant/30 text-label-sm uppercase tracking-wider text-on-surface-variant">
                <th className="px-md py-sm">Nama Cabang</th>
                <th className="px-md py-sm">Alamat</th>
                <th className="px-md py-sm">Telepon</th>
                <th className="text-center px-md py-sm w-[150px]">Aksi</th>
              </tr>
            </thead>
            <tbody className="text-body-md text-on-surface-variant">
              {loading ? (
                <tr>
                  <td colSpan={4} className="p-xl text-center">
                    <div className="flex flex-col items-center gap-2">
                      <LoadingDots size="lg" className="text-primary my-4 mx-auto" />
                      <p>Memuat cabang...</p>
                    </div>
                  </td>
                </tr>
              ) : cabangList.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-xl text-center">
                    <div className="flex flex-col items-center gap-2 text-on-surface-variant/50">
                      <span className="material-symbols-outlined text-[48px]">store_off</span>
                      <p>Belum ada data cabang</p>
                    </div>
                  </td>
                </tr>
              ) : (
                cabangList.map((c) => (
                  <tr key={c.id} className="border-b border-outline-variant/10 hover:bg-surface-container-lowest transition-colors">
                    <td className="p-md font-medium text-on-surface">{c.nama}</td>
                    <td className="p-md">{c.alamat || "-"}</td>
                    <td className="p-md">{c.telepon || "-"}</td>
                    <td className="p-md">
                      <div className="flex items-center justify-center gap-xs">
                        <button
                          onClick={() => handleOpenModal(c)}
                          className="w-10 h-10 flex items-center justify-center text-primary bg-primary/10 hover:bg-primary hover:text-white rounded-full transition-all group-hover:scale-110 shadow-sm"
                          title="Edit Cabang"
                        >
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(c.id, c.nama)}
                          className="w-10 h-10 flex items-center justify-center text-error bg-error/10 hover:bg-error hover:text-white rounded-full transition-all group-hover:scale-110 shadow-sm"
                          title="Hapus Cabang"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah/Edit Cabang */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface-container-lowest rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
            <div className="bg-primary text-on-primary p-md flex items-center justify-between shrink-0">
              <div className="flex items-center gap-sm">
                <span className="material-symbols-outlined text-3xl">{editingCabang ? "edit" : "add_business"}</span>
                <div>
                  <h3 className="text-headline-md font-bold">
                    {editingCabang ? "Edit Cabang" : "Tambah Cabang"}
                  </h3>
                  <p className="text-label-sm opacity-90">Manajemen Cabang</p>
                </div>
              </div>
              <button onClick={handleCloseModal} disabled={isSubmitting} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-on-primary/10 transition-colors disabled:opacity-50">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-md space-y-md">
              {errorMsg && (
                <div className="p-sm bg-error-container/20 border border-error/30 rounded-lg flex items-start gap-2">
                  <span className="material-symbols-outlined text-error text-[18px]">error</span>
                  <p className="text-label-sm text-error">{errorMsg}</p>
                </div>
              )}

              <div className="space-y-xs">
                <label className="text-label-sm font-medium text-on-surface-variant">Nama Cabang *</label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Cabang Jakarta Pusat"
                  className="w-full h-12 px-sm rounded-lg border border-[#bfc9c1] bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface transition-all"
                />
              </div>

              <div className="space-y-xs">
                <label className="text-label-sm font-medium text-on-surface-variant">Alamat</label>
                <textarea
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  placeholder="Contoh: Jl. Sudirman No. 1"
                  rows={3}
                  className="w-full p-sm rounded-lg border border-[#bfc9c1] bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface transition-all resize-none"
                />
              </div>

              <div className="space-y-xs">
                <label className="text-label-sm font-medium text-on-surface-variant">Nomor Telepon</label>
                <input
                  type="text"
                  value={telepon}
                  onChange={(e) => setTelepon(e.target.value)}
                  placeholder="Contoh: 08123456789"
                  className="w-full h-12 px-sm rounded-lg border border-[#bfc9c1] bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface transition-all"
                />
              </div>

              <div className="pt-sm flex gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 h-12 rounded-lg text-label-md font-bold text-on-surface border border-outline-variant/30 hover:bg-surface-container-low transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-12 bg-primary text-on-primary rounded-lg text-label-md font-bold flex items-center justify-center gap-2 hover:opacity-90 shadow-md transition-all disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <LoadingDots size="sm" />
                  ) : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
