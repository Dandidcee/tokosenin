import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { fetchMutations, addManualMutation } from "../services/stokService";
import { fetchProducts, fetchCabangList } from "../services/productService";
import LoadingDots from "../components/LoadingDots";
import { useAuth } from "../context/AuthContext";
import CustomDropdown from "../components/CustomDropdown";

export default function MutasiStokPage() {
  const { kasir } = useAuth();
  const isAdmin = kasir?.role === "admin" || kasir?.role === "pemilik";

  const [mutations, setMutations] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [cabangList, setCabangList] = useState([]);
  const [filterCabang, setFilterCabang] = useState(isAdmin ? "" : kasir?.cabang_id);
  const [filterProduct, setFilterProduct] = useState("");
  const [products, setProducts] = useState([]);

  // Modal Manual Mutation
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ product_id: "", mutation_type: "out", qty: "", notes: "" });

  useEffect(() => {
    loadCabang();
  }, [isAdmin]);

  useEffect(() => {
    loadProducts();
    loadData();
  }, [filterCabang, kasir]);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterProduct]);

  const loadCabang = async () => {
    if (isAdmin) {
      try {
        const data = await fetchCabangList();
        setCabangList(data || []);
      } catch (err) {}
    }
  };

  const loadProducts = async () => {
    try {
      const data = await fetchProducts(isAdmin ? filterCabang || null : kasir?.cabang_id, isAdmin);
      setProducts(data || []);
    } catch (err) {}
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchMutations(isAdmin ? filterCabang || null : kasir?.cabang_id, filterProduct || null);
      setMutations(data || []);
    } catch (err) {
      alert("Gagal memuat riwayat mutasi");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = () => {
    setForm({ product_id: "", mutation_type: "out", qty: "", notes: "" });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.product_id) return alert("Pilih barang");
    
    setSaving(true);
    try {
      await addManualMutation(form);
      await loadData();
      setShowModal(false);
    } catch (err) {
      alert(err.message || "Gagal menyimpan mutasi");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-screen">
      {/* Header */}
      <section className="mb-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-primary p-6 md:p-8 rounded-2xl shadow-sm relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-display-sm text-on-primary font-bold flex items-center gap-3">
              <span className="material-symbols-outlined text-[40px]">swap_horiz</span>
              Mutasi Stok
            </h2>
            <p className="text-body-lg text-on-primary/80 mt-2 max-w-2xl leading-relaxed">
              Riwayat pergerakan stok barang dan penyesuaian (adjustment) stok manual.
            </p>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row flex-wrap gap-sm mb-md">
        {isAdmin && cabangList.length > 0 && (
          <div className="w-full sm:w-64 relative z-20">
            <CustomDropdown
              placeholder="Semua Cabang"
              options={[{ value: "", label: "Semua Cabang" }, ...cabangList.map(c => ({ value: c.id, label: c.nama }))]}
              value={filterCabang}
              onChange={setFilterCabang}
            />
          </div>
        )}
        
        <div className="w-full sm:w-64 relative z-20">
          <CustomDropdown
            placeholder="Semua Barang"
            options={[{ value: "", label: "Semua Barang" }, ...products.map(p => ({ value: p.id, label: p.nama_barang }))]}
            value={filterProduct}
            onChange={(val) => {
              setFilterProduct(val);
            }}
          />
        </div>

        <button onClick={handleOpenModal}
          className="ml-auto px-6 py-2.5 bg-primary text-on-primary rounded-xl font-bold flex items-center justify-center gap-2 hover:shadow-md transition-all">
          <span className="material-symbols-outlined">add</span> Mutasi Manual
        </button>
      </div>

      {/* Table List */}
      <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-x-auto relative z-10">
        <table className="w-full text-left">
          <thead className="bg-surface-container-lowest text-label-md uppercase text-on-surface-variant">
            <tr>
              <th className="p-4 border-b border-outline-variant/30">Waktu</th>
              <th className="p-4 border-b border-outline-variant/30">Barang</th>
              {isAdmin && <th className="p-4 border-b border-outline-variant/30">Cabang</th>}
              <th className="p-4 border-b border-outline-variant/30">Tipe Mutasi</th>
              <th className="p-4 border-b border-outline-variant/30 text-center">Stok Awal</th>
              <th className="p-4 border-b border-outline-variant/30 text-center">Qty</th>
              <th className="p-4 border-b border-outline-variant/30 text-center">Stok Akhir</th>
              <th className="p-4 border-b border-outline-variant/30">Catatan</th>
            </tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan="8" className="p-8 text-center"><LoadingDots size="md" className="text-primary"/></td></tr> : 
             mutations.map(m => (
              <tr key={m.id} className="hover:bg-surface-container-lowest text-body-sm border-b border-outline-variant/20 last:border-0">
                <td className="p-4 text-on-surface-variant whitespace-nowrap">{new Date(m.created_at).toLocaleString('id-ID')}</td>
                <td className="p-4 font-bold">{m.nama_barang}</td>
                {isAdmin && <td className="p-4">{m.cabang_name || "-"}</td>}
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider flex items-center w-fit gap-1 ${
                    m.mutation_type === 'in' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    <span className="material-symbols-outlined text-[14px]">{m.mutation_type === 'in' ? 'arrow_downward' : 'arrow_upward'}</span>
                    {m.reference_type} ({m.mutation_type})
                  </span>
                </td>
                <td className="p-4 text-center text-on-surface-variant">{m.stock_before}</td>
                <td className="p-4 text-center font-bold">
                  <span className={m.mutation_type === 'in' ? 'text-green-600' : 'text-red-600'}>
                    {m.mutation_type === 'in' ? '+' : '-'}{m.qty}
                  </span>
                </td>
                <td className="p-4 text-center font-bold text-primary">{m.stock_after}</td>
                <td className="p-4 text-xs max-w-[200px] truncate">{m.notes || "-"}</td>
              </tr>
            ))}
            {!loading && mutations.length === 0 && (
              <tr><td colSpan="8" className="p-8 text-center text-on-surface-variant">Belum ada riwayat mutasi stok.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Manual Mutation Modal */}
      {showModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-surface w-full max-w-md rounded-2xl shadow-xl flex flex-col">
            <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center bg-primary text-on-primary rounded-t-2xl">
              <h2 className="text-title-lg font-bold">Buat Mutasi Manual</h2>
              <button onClick={() => setShowModal(false)}><span className="material-symbols-outlined">close</span></button>
            </div>
            <form onSubmit={handleSave} className="p-6 flex flex-col gap-4">
              <div className="space-y-1">
                <label className="text-label-sm font-bold text-on-surface-variant">Pilih Barang *</label>
                <select required value={form.product_id} onChange={e => setForm({...form, product_id: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest">
                  <option value="">-- Pilih Barang --</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.nama_barang} (Stok: {p.stok})</option>)}
                </select>
              </div>
              
              <div className="flex gap-4">
                <div className="flex-1 space-y-1">
                  <label className="text-label-sm font-bold text-on-surface-variant">Jenis Mutasi *</label>
                  <select required value={form.mutation_type} onChange={e => setForm({...form, mutation_type: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest">
                    <option value="in">Masuk (In)</option>
                    <option value="out">Keluar (Out)</option>
                  </select>
                </div>
                <div className="flex-1 space-y-1">
                  <label className="text-label-sm font-bold text-on-surface-variant">Jumlah (Qty) *</label>
                  <input type="number" min="1" required value={form.qty} onChange={e => setForm({...form, qty: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest text-center" placeholder="1" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-label-sm font-bold text-on-surface-variant">Catatan / Alasan</label>
                <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} placeholder="Contoh: Barang kadaluarsa, rusak, atau bonus masuk" className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest" rows="2"></textarea>
              </div>

              <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-outline-variant/30">
                <button type="button" onClick={() => setShowModal(false)} className="px-6 py-2.5 bg-surface-variant text-on-surface-variant rounded-xl font-bold">Batal</button>
                <button type="submit" disabled={saving || !form.product_id || !form.qty} className="px-6 py-2.5 bg-primary text-on-primary rounded-xl font-bold">{saving ? "Menyimpan..." : "Simpan Mutasi"}</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </main>
  );
}
