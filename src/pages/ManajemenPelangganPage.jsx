import { useState, useEffect } from "react";
import { fetchPelangganList, addPelanggan, updatePelanggan, deletePelanggan, updatePoinPelangganManual } from "../services/productService";
import LoadingDots from "../components/LoadingDots";

export default function ManajemenPelangganPage() {
  const [pelangganList, setPelangganList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPoinModal, setShowPoinModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [formData, setFormData] = useState({ nama: "", no_hp: "", alamat: "", nik: "" });
  const [poinData, setPoinData] = useState({ diff: 0, catatan: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await fetchPelangganList();
      setPelangganList(data);
    } catch (err) {
      console.error(err);
      alert("Gagal memuat data pelanggan");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (item = null) => {
    if (item) {
      setSelectedItem(item);
      setFormData({
        nama: item.nama || "",
        no_hp: item.no_hp || "",
        alamat: item.alamat || "",
        nik: item.nik || ""
      });
    } else {
      setSelectedItem(null);
      setFormData({ nama: "", no_hp: "", alamat: "", nik: "" });
    }
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.nama) return alert("Nama wajib diisi");

    setSaving(true);
    try {
      if (selectedItem) {
        await updatePelanggan(selectedItem.id, formData);
      } else {
        await addPelanggan({ ...formData, point: 0 });
      }
      await loadData();
      setShowModal(false);
    } catch (err) {
      console.error(err);
      alert("Gagal menyimpan data: " + (err.message || "Kesalahan tidak diketahui"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedItem) return;
    setSaving(true);
    try {
      await deletePelanggan(selectedItem.id);
      await loadData();
      setShowDeleteModal(false);
    } catch (err) {
      console.error(err);
      alert("Gagal menghapus data");
    } finally {
      setSaving(false);
    }
  };

  const handleSavePoin = async (e) => {
    e.preventDefault();
    if (!poinData.diff || poinData.diff === 0) return alert("Nominal poin tidak valid");
    setSaving(true);
    try {
      await updatePoinPelangganManual(selectedItem.id, poinData.diff);
      await loadData();
      setShowPoinModal(false);
    } catch (err) {
      console.error(err);
      alert("Gagal memperbarui poin");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[100vh] items-center justify-center lg:ml-[280px]">
        <div className="flex flex-col items-center gap-2">
          <LoadingDots size="lg" className="text-primary my-4 mx-auto" />
          <p className="text-body-md text-on-surface-variant">Memuat pelanggan...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="pt-20 pb-8 lg:ml-[280px] px-4 md:px-margin-page min-h-screen animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <section className="mb-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-primary p-6 md:p-8 rounded-2xl shadow-sm relative overflow-hidden">
          {/* Aksen background dekoratif */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
          
          <div className="relative z-10">
            <h2 className="text-display-sm text-on-primary font-bold flex items-center gap-3 tracking-tight">
              <span className="material-symbols-outlined text-on-primary text-[40px]" style={{ fontVariationSettings: "'FILL' 1" }}>groups</span>
              Data Pelanggan
            </h2>
            <p className="text-body-lg text-on-primary/80 mt-2 max-w-2xl leading-relaxed">
              Kelola database member dan poin loyalitas pelanggan Anda.
            </p>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="flex justify-end gap-sm mb-md">
        <button
          onClick={() => handleOpenModal()}
          className="h-14 px-md bg-primary text-on-primary rounded-xl text-label-md font-medium flex items-center gap-xs hover:shadow-md hover:scale-105 transition-all duration-300 shadow-sm"
        >
          <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>person_add</span>
          <span className="hidden sm:inline">Tambah Pelanggan</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden">
        <div className="p-gutter bg-surface-container-lowest border-b border-outline-variant/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-title-lg text-on-surface font-bold">Daftar Pelanggan</h3>
            <p className="text-body-md text-on-surface-variant mt-1">{pelangganList.length} pelanggan terdaftar</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-surface-container-lowest border-b border-outline-variant/30 text-label-sm uppercase tracking-wider text-on-surface-variant">
                <th className="px-md py-sm">Nama Pelanggan</th>
                <th className="px-md py-sm">No. HP</th>
                <th className="text-center px-md py-sm">Poin Loyalitas</th>
                <th className="px-md py-sm">Alamat</th>
                <th className="text-center px-md py-sm w-[150px]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {pelangganList.map((item) => (
                <tr key={item.id} className="transition-colors hover:bg-surface-container-lowest/50">
                  <td className="p-4 font-medium">{item.nama}</td>
                  <td className="p-4">{item.no_hp || "-"}</td>
                  <td className="p-4 text-center">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-container text-on-primary-container">
                      {Number(item.point).toLocaleString('id-ID')} Poin
                    </span>
                  </td>
                  <td className="p-4">{item.alamat || "-"}</td>
                  <td className="p-4">
                    <div className="flex items-center justify-center gap-xs">
                      <button
                        onClick={() => {
                          setSelectedItem(item);
                          setPoinData({ diff: 0, catatan: "" });
                          setShowPoinModal(true);
                        }}
                        className="w-10 h-10 flex items-center justify-center text-tertiary bg-tertiary/10 hover:bg-tertiary hover:text-white rounded-full transition-all group-hover:scale-110 shadow-sm"
                        title="Atur Poin"
                      >
                        <span className="material-symbols-outlined text-[18px]">stars</span>
                      </button>
                      <button
                        onClick={() => handleOpenModal(item)}
                        className="w-10 h-10 flex items-center justify-center text-primary bg-primary/10 hover:bg-primary hover:text-white rounded-full transition-all group-hover:scale-110 shadow-sm"
                        title="Edit"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      <button
                        onClick={() => {
                          setSelectedItem(item);
                          setShowDeleteModal(true);
                        }}
                        className="w-10 h-10 flex items-center justify-center text-error bg-error/10 hover:bg-error hover:text-white rounded-full transition-all group-hover:scale-110 shadow-sm"
                        title="Hapus"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {pelangganList.length === 0 && (
                <tr>
                  <td colSpan="5" className="p-8 text-center text-on-surface-variant">
                    Belum ada data pelanggan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah/Edit */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-xl bg-surface p-6 shadow-xl animate-in zoom-in-95 duration-200">
            <h2 className="mb-4 text-title-lg font-bold text-on-surface">
              {selectedItem ? "Edit Pelanggan" : "Tambah Pelanggan"}
            </h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1">
                <label className="text-label-sm font-medium text-on-surface-variant">Nama Pelanggan *</label>
                <input
                  type="text"
                  required
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-2.5 text-body-md text-on-surface outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="Nama Lengkap"
                />
              </div>
              <div className="space-y-1">
                <label className="text-label-sm font-medium text-on-surface-variant">No. WhatsApp / HP</label>
                <input
                  type="text"
                  value={formData.no_hp}
                  onChange={(e) => setFormData({ ...formData, no_hp: e.target.value })}
                  className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-2.5 text-body-md text-on-surface outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="08123456789"
                />
              </div>
              <div className="space-y-1">
                <label className="text-label-sm font-medium text-on-surface-variant">Alamat (Opsional)</label>
                <textarea
                  value={formData.alamat}
                  onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                  className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-2.5 text-body-md text-on-surface outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  rows="2"
                ></textarea>
              </div>
              
              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-full px-4 py-2 text-label-lg font-medium text-on-surface-variant hover:bg-surface-container-highest"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-primary px-6 py-2 text-label-lg font-medium text-on-primary shadow hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
                >
                  {saving ? (
                    <LoadingDots size="sm" />
                  ) : null}
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Poin */}
      {showPoinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-xl bg-surface p-6 shadow-xl animate-in zoom-in-95 duration-200">
            <h2 className="mb-2 text-title-lg font-bold text-on-surface">
              Atur Poin Loyalitas
            </h2>
            <p className="mb-4 text-body-sm text-on-surface-variant">Pelanggan: <b>{selectedItem?.nama}</b><br/>Poin Saat Ini: <b>{selectedItem?.point}</b></p>
            <form onSubmit={handleSavePoin} className="space-y-4">
              <div className="space-y-1">
                <label className="text-label-sm font-medium text-on-surface-variant">Tukar / Tambah Poin</label>
                <input
                  type="number"
                  required
                  value={poinData.diff}
                  onChange={(e) => setPoinData({ ...poinData, diff: e.target.value })}
                  className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-2.5 text-body-md text-on-surface outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="Gunakan minus (-) untuk mengurangi"
                />
                <p className="text-[11px] text-on-surface-variant mt-1">Gunakan angka minus (misal: -50) untuk memotong poin saat pelanggan klaim hadiah fisik.</p>
              </div>
              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPoinModal(false)}
                  className="rounded-full px-4 py-2 text-label-lg font-medium text-on-surface-variant hover:bg-surface-container-highest"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-primary px-6 py-2 text-label-lg font-medium text-on-primary shadow hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Update Poin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Hapus */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-xl bg-surface p-6 shadow-xl animate-in zoom-in-95 duration-200">
            <h2 className="mb-2 text-title-lg font-bold text-on-surface">Hapus Pelanggan?</h2>
            <p className="mb-6 text-body-md text-on-surface-variant">
              Apakah Anda yakin ingin menghapus pelanggan <span className="font-bold text-on-surface">{selectedItem?.nama}</span>? Data tidak dapat dikembalikan.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="rounded-full px-4 py-2 text-label-lg font-medium text-on-surface-variant hover:bg-surface-container-highest"
              >
                Batal
              </button>
              <button
                onClick={handleDelete}
                disabled={saving}
                className="rounded-full bg-error px-6 py-2 text-label-lg font-medium text-on-error shadow hover:bg-error/90 disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? (
                  <LoadingDots size="sm" />
                ) : null}
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
