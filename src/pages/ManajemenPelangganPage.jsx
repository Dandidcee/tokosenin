import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { fetchPelangganList, addPelanggan, updatePelanggan, deletePelanggan, updatePoinPelangganManual } from "../services/productService";
import LoadingDots from "../components/LoadingDots";
import CustomDropdown from "../components/CustomDropdown";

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
  const [searchQuery, setSearchQuery] = useState("");

  // Region State
  const [provinces, setProvinces] = useState([]);
  const [regencies, setRegencies] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);

  const [selectedProvinsi, setSelectedProvinsi] = useState("");
  const [selectedKota, setSelectedKota] = useState("");
  const [selectedKecamatan, setSelectedKecamatan] = useState("");
  const [selectedKelurahan, setSelectedKelurahan] = useState("");

  useEffect(() => {
    loadData();
    // Load provinces once on mount
    fetch("https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json")
      .then(res => res.json())
      .then(data => setProvinces(data))
      .catch(console.error);
  }, []);

  // Fetch Regencies when Provinsi changes
  useEffect(() => {
    if (selectedProvinsi) {
      fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${selectedProvinsi}.json`)
        .then(res => res.json())
        .then(data => setRegencies(data))
        .catch(console.error);
    } else {
      setRegencies([]);
      setSelectedKota("");
    }
  }, [selectedProvinsi]);

  // Fetch Districts when Kota changes
  useEffect(() => {
    if (selectedKota) {
      fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/districts/${selectedKota}.json`)
        .then(res => res.json())
        .then(data => setDistricts(data))
        .catch(console.error);
    } else {
      setDistricts([]);
      setSelectedKecamatan("");
    }
  }, [selectedKota]);

  // Fetch Villages when Kecamatan changes
  useEffect(() => {
    if (selectedKecamatan) {
      fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/villages/${selectedKecamatan}.json`)
        .then(res => res.json())
        .then(data => setVillages(data))
        .catch(console.error);
    } else {
      setVillages([]);
      setSelectedKelurahan("");
    }
  }, [selectedKecamatan]);

  // Append to alamat whenever region selections change
  useEffect(() => {
    // Only update if there are selections, otherwise leave formData.alamat intact
    if (selectedProvinsi || selectedKota || selectedKecamatan || selectedKelurahan) {
      const p = provinces.find(x => x.id === selectedProvinsi)?.name || "";
      const k = regencies.find(x => x.id === selectedKota)?.name || "";
      const c = districts.find(x => x.id === selectedKecamatan)?.name || "";
      const v = villages.find(x => x.id === selectedKelurahan)?.name || "";
      
      const parts = [v, c, k, p].filter(Boolean);
      const detailBase = formData.alamat.split('\n')[0] || ""; // Keep the first line/detail if any
      
      // If we just want to help users type, we could append it to the textbox, but that might overwrite their text.
      // A better way is to let the user combine them manually, or we just auto-format when selected.
    }
  }, [selectedProvinsi, selectedKota, selectedKecamatan, selectedKelurahan]);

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
      // Build full address if regions are selected
      let finalAlamat = formData.alamat;
      if (selectedProvinsi || selectedKota || selectedKecamatan || selectedKelurahan) {
        const p = provinces.find(x => x.id === selectedProvinsi)?.name || "";
        const k = regencies.find(x => x.id === selectedKota)?.name || "";
        const c = districts.find(x => x.id === selectedKecamatan)?.name || "";
        const v = villages.find(x => x.id === selectedKelurahan)?.name || "";
        
        const regionParts = [v && `Kel. ${v}`, c && `Kec. ${c}`, k, p && `Prov. ${p}`].filter(Boolean).join(", ");
        
        if (regionParts) {
           finalAlamat = formData.alamat ? `${formData.alamat}, ${regionParts}` : regionParts;
        }
      }

      const payloadToSave = { ...formData, alamat: finalAlamat };

      if (selectedItem) {
        await updatePelanggan(selectedItem.id, payloadToSave);
      } else {
        await addPelanggan({ ...payloadToSave, point: 0 });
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
      <div className="flex h-[100vh] items-center justify-center lg:ml-[var(--sidebar-width,280px)] animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex flex-col items-center gap-2">
          <LoadingDots size="lg" className="text-primary my-4 mx-auto" />
          <p className="text-body-md text-on-surface-variant">Memuat pelanggan...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-screen animate-in fade-in slide-in-from-bottom-4 duration-500">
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

      {/* Toolbar & Search */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-sm mb-md">
        <div className="relative w-full sm:w-96">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
          <input
            type="text"
            placeholder="Cari pelanggan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-surface rounded-xl border border-outline-variant/30 text-body-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
          />
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="w-full sm:w-auto h-12 px-md bg-primary text-on-primary rounded-xl text-label-md font-medium flex items-center justify-center gap-xs hover:shadow-md hover:scale-105 transition-all duration-300 shadow-sm"
        >
          <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>person_add</span>
          <span>Tambah Pelanggan</span>
        </button>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-md">
        {pelangganList
          .filter(p => !searchQuery || p.nama?.toLowerCase().includes(searchQuery.toLowerCase()) || p.no_hp?.includes(searchQuery))
          .map((item) => (
          <div key={item.id} className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 p-5 flex flex-col hover:shadow-md hover:border-primary/30 transition-all duration-300">
            {/* Card Header: Avatar & Info */}
            <div className="flex items-start gap-4 mb-4">
              <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center text-on-primary text-title-lg font-bold shrink-0 shadow-sm">
                {item.nama ? item.nama.charAt(0).toUpperCase() : '?'}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-title-md font-bold text-on-surface truncate">{item.nama}</h3>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold shadow-sm border uppercase tracking-wider ${
                      Number(item.point) >= 1000 ? 'bg-gradient-to-r from-amber-400 to-yellow-600 text-white border-amber-500' :
                      Number(item.point) >= 500 ? 'bg-amber-100 text-amber-800 border-amber-200' :
                      Number(item.point) >= 100 ? 'bg-slate-100 text-slate-700 border-slate-200' :
                      'bg-orange-50 text-orange-800 border-orange-100'
                    }`}>
                    {Number(item.point) >= 1000 ? 'VIP' :
                      Number(item.point) >= 500 ? 'Gold' :
                      Number(item.point) >= 100 ? 'Silver' :
                      'Bronze'
                    }
                  </span>
                  <span className="text-label-sm text-on-surface-variant font-medium bg-surface-container-highest px-2 py-0.5 rounded-md cursor-pointer hover:bg-primary-container hover:text-on-primary-container transition-colors"
                        onClick={() => {
                          setSelectedItem(item);
                          setPoinData({ diff: 0, catatan: "" });
                          setShowPoinModal(true);
                        }}
                        title="Atur Poin">
                    {Number(item.point).toLocaleString('id-ID')} poin
                  </span>
                </div>
              </div>
            </div>

            {/* Card Body: Contact Info */}
            <div className="space-y-2 mb-6 flex-1">
              <div className="flex items-center gap-3 text-body-md text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px]">call</span>
                <span className="truncate">{item.no_hp || "-"}</span>
              </div>
              <div className="flex items-start gap-3 text-body-md text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">location_on</span>
                <span className="line-clamp-2">{item.alamat || "-"}</span>
              </div>
            </div>

            {/* Card Footer: Actions */}
            <div className="flex items-center gap-2 pt-4 border-t border-outline-variant/20 mt-auto">
              <button
                onClick={() => handleOpenModal(item)}
                className="flex-1 h-10 flex items-center justify-center gap-1.5 bg-secondary-container/50 text-on-secondary-container rounded-lg hover:bg-secondary-container transition-colors text-label-md font-medium"
              >
                <span className="material-symbols-outlined text-[16px]">edit</span>
                Edit
              </button>
              <button
                onClick={() => {
                  setSelectedItem(item);
                  setShowDeleteModal(true);
                }}
                className="flex-1 h-10 flex items-center justify-center gap-1.5 bg-surface-container-highest text-on-surface-variant rounded-lg hover:bg-outline-variant/30 transition-colors text-label-md font-medium"
              >
                <span className="material-symbols-outlined text-[16px]">delete</span>
                Hapus
              </button>
            </div>
          </div>
        ))}

        {pelangganList.length === 0 && (
          <div className="col-span-full py-12 flex flex-col items-center justify-center text-on-surface-variant bg-surface rounded-2xl border border-outline-variant/30 border-dashed">
            <span className="material-symbols-outlined text-[48px] mb-2 opacity-50">group_off</span>
            <p className="text-body-lg font-medium">Belum ada pelanggan.</p>
            <p className="text-body-md opacity-80">Tambahkan pelanggan pertama Anda!</p>
          </div>
        )}
      </div>

      {/* Modal Tambah/Edit */}
      {showModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-2xl rounded-xl bg-surface shadow-xl animate-in zoom-in-95 duration-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-primary px-6 py-4 flex items-center justify-between shrink-0">
              <h2 className="text-title-lg font-bold text-on-primary flex items-center gap-2">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>person_add</span>
                {selectedItem ? "Edit Pelanggan" : "Tambah Pelanggan Baru"}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-on-primary/80 hover:text-white transition-colors flex items-center justify-center">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleSave} className="flex flex-col min-h-0">
              <div className="p-6 overflow-y-auto space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-label-sm font-medium text-on-surface-variant">Nama Pelanggan</label>
                    <input
                      type="text"
                      required
                      value={formData.nama}
                      onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                      className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-2.5 text-body-md text-on-surface outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                      placeholder="Masukkan nama lengkap"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-label-sm font-medium text-on-surface-variant">No. Handphone</label>
                    <input
                      type="text"
                      value={formData.no_hp}
                      onChange={(e) => setFormData({ ...formData, no_hp: e.target.value })}
                      className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-2.5 text-body-md text-on-surface outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                      placeholder="08xxxxxxxxxx"
                    />
                  </div>
                </div>

                {/* Aktivasi Loyalty Member */}
                <div className="flex items-center justify-between p-4 bg-primary/5 rounded-xl border border-primary/20">
                  <div>
                    <h4 className="text-label-md font-bold text-on-surface">Aktivasi Loyalty Member</h4>
                    <p className="text-label-sm text-on-surface-variant">Member mendapat poin, voucher, dan harga khusus.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="is_member" className="w-4 h-4 rounded text-primary" defaultChecked />
                    <label htmlFor="is_member" className="text-label-sm font-medium text-on-surface">Member</label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-label-sm font-medium text-on-surface-variant">Provinsi</label>
                    <CustomDropdown
                      options={provinces.map(p => ({ label: p.name, value: p.id }))}
                      value={selectedProvinsi}
                      onChange={(val) => setSelectedProvinsi(val)}
                      placeholder="Pilih Provinsi"
                      className="h-11 rounded-lg border-outline-variant/50 bg-surface-container-lowest text-body-md"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-label-sm font-medium text-on-surface-variant">Kota/Kabupaten</label>
                    <CustomDropdown
                      options={regencies.map(r => ({ label: r.name, value: r.id }))}
                      value={selectedKota}
                      onChange={(val) => setSelectedKota(val)}
                      placeholder="Pilih Kota/Kabupaten"
                      disabled={!selectedProvinsi}
                      className="h-11 rounded-lg border-outline-variant/50 bg-surface-container-lowest text-body-md"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-label-sm font-medium text-on-surface-variant">Kecamatan</label>
                    <CustomDropdown
                      options={districts.map(d => ({ label: d.name, value: d.id }))}
                      value={selectedKecamatan}
                      onChange={(val) => setSelectedKecamatan(val)}
                      placeholder="Pilih Kecamatan"
                      disabled={!selectedKota}
                      className="h-11 rounded-lg border-outline-variant/50 bg-surface-container-lowest text-body-md"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-label-sm font-medium text-on-surface-variant">Kelurahan</label>
                    <CustomDropdown
                      options={villages.map(v => ({ label: v.name, value: v.id }))}
                      value={selectedKelurahan}
                      onChange={(val) => setSelectedKelurahan(val)}
                      placeholder="Pilih Kelurahan"
                      disabled={!selectedKecamatan}
                      className="h-11 rounded-lg border-outline-variant/50 bg-surface-container-lowest text-body-md"
                    />
                  </div>
                </div>

              <div className="space-y-1">
                <label className="text-label-sm font-medium text-on-surface-variant">Alamat Detail</label>
                <textarea
                  value={formData.alamat}
                  onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                  className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-2.5 text-body-md text-on-surface outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  rows="3"
                  placeholder="Alamat lengkap pelanggan"
                ></textarea>
              </div>
              </div>
              
              <div className="p-4 border-t border-outline-variant/20 bg-surface flex justify-end gap-3 shrink-0 rounded-b-xl">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl px-6 py-2.5 text-label-lg font-bold text-on-surface-variant bg-surface border border-outline-variant/30 hover:bg-surface-container-lowest transition-colors shadow-sm"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-primary px-6 py-2.5 text-label-lg font-bold text-on-primary shadow-sm hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2 transition-colors"
                >
                  {saving ? (
                    <LoadingDots size="sm" />
                  ) : null}
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Modal Poin */}
      {showPoinModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-xl bg-surface shadow-xl animate-in zoom-in-95 duration-200 overflow-hidden flex flex-col">
            <div className="bg-primary px-6 py-4 flex items-center justify-between shrink-0">
              <h2 className="text-title-lg font-bold text-on-primary flex items-center gap-2">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
                Atur Poin Loyalitas
              </h2>
              <button onClick={() => setShowPoinModal(false)} className="text-on-primary/80 hover:text-white transition-colors flex items-center justify-center">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
            <p className="mb-4 text-body-sm text-on-surface-variant bg-surface-container-lowest p-3 rounded-lg border border-outline-variant/30">
              Pelanggan: <b className="text-on-surface">{selectedItem?.nama}</b><br/>
              Poin Saat Ini: <b className="text-primary">{Number(selectedItem?.point).toLocaleString('id-ID')}</b>
            </p>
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
                <p className="text-[11px] text-on-surface-variant mt-1">Gunakan angka minus untuk memotong poin saat pelanggan klaim hadiah fisik.</p>
              </div>
              <div className="mt-8 flex justify-end gap-3 border-t border-outline-variant/20 pt-4">
                <button
                  type="button"
                  onClick={() => setShowPoinModal(false)}
                  className="rounded-xl px-6 py-2.5 text-label-lg font-bold text-on-surface-variant bg-surface border border-outline-variant/30 hover:bg-surface-container-lowest transition-colors shadow-sm"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-primary px-6 py-2.5 text-label-lg font-bold text-on-primary shadow-sm hover:bg-primary/90 disabled:opacity-50 transition-colors"
                >
                  {saving ? 'Menyimpan...' : 'Update Poin'}
                </button>
              </div>
            </form>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal Hapus */}
      {showDeleteModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-xl bg-surface shadow-xl animate-in zoom-in-95 duration-200 overflow-hidden flex flex-col">
            <div className="bg-surface-container-highest px-6 py-4 flex items-center justify-between shrink-0 border-b border-outline-variant/30">
              <h2 className="text-title-lg font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-on-surface-variant" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
                Hapus Pelanggan?
              </h2>
              <button onClick={() => setShowDeleteModal(false)} className="text-on-surface-variant hover:text-on-surface transition-colors flex items-center justify-center">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
            <p className="mb-6 text-body-md text-on-surface-variant">
              Apakah Anda yakin ingin menghapus pelanggan <span className="font-bold text-on-surface">{selectedItem?.nama}</span>? Data tidak dapat dikembalikan.
            </p>
            <div className="mt-8 flex justify-end gap-3 border-t border-outline-variant/20 pt-4">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="rounded-xl px-6 py-2.5 text-label-lg font-bold text-on-surface-variant bg-surface border border-outline-variant/30 hover:bg-surface-container-lowest transition-colors shadow-sm"
              >
                Batal
              </button>
              <button
                onClick={handleDelete}
                disabled={saving}
                className="rounded-xl bg-surface-container-highest px-6 py-2.5 text-label-lg font-bold text-on-surface-variant shadow-sm hover:bg-outline-variant/30 disabled:opacity-50 flex items-center gap-2 border border-outline-variant/30 transition-colors"
              >
                {saving ? (
                  <LoadingDots size="sm" />
                ) : null}
                Hapus
              </button>
            </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </main>
  );
}
