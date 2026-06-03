import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { fetchOpnames, addOpname, getOpnameDetail, finalizeOpname, deleteOpname } from "../services/stokService";
import { fetchProducts, fetchCabangList } from "../services/productService";
import LoadingDots from "../components/LoadingDots";
import { useAuth } from "../context/AuthContext";
import CustomDropdown from "../components/CustomDropdown";

export default function StokOpnamePage() {
  const { kasir } = useAuth();
  const isAdmin = kasir?.role === "admin" || kasir?.role === "pemilik";

  const [opnames, setOpnames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cabangList, setCabangList] = useState([]);
  const [filterCabang, setFilterCabang] = useState(isAdmin ? "" : kasir?.cabang_id);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [detailModal, setDetailModal] = useState({ isOpen: false, data: null });

  // Form State
  const [form, setForm] = useState({ code: `SO-${Date.now()}`, notes: "", cabang_id: isAdmin ? "" : kasir?.cabang_id });
  const [products, setProducts] = useState([]);
  const [opnameItems, setOpnameItems] = useState({}); // { product_id: physical_stock }

  useEffect(() => {
    loadCabang();
  }, [isAdmin]);

  useEffect(() => {
    loadData();
  }, [filterCabang, kasir]);

  const loadCabang = async () => {
    if (isAdmin) {
      try {
        const data = await fetchCabangList();
        setCabangList(data || []);
      } catch (err) {
        console.error("Failed to load cabang");
      }
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchOpnames(isAdmin ? filterCabang || null : kasir?.cabang_id);
      setOpnames(data || []);
    } catch (err) {
      alert("Gagal memuat data stock opname");
    } finally {
      setLoading(false);
    }
  };

  const loadProductsForOpname = async (cabangId) => {
    try {
      const prods = await fetchProducts(cabangId, isAdmin);
      setProducts(prods || []);
      
      const initialItems = {};
      (prods || []).forEach(p => {
        initialItems[p.id] = {
          system_stock: p.stok || 0,
          physical_stock: p.stok || 0,
          difference: 0,
          adjustment_reason: ""
        };
      });
      setOpnameItems(initialItems);
    } catch (err) {
      alert("Gagal memuat produk");
    }
  };

  const handleOpenNewOpname = () => {
    setForm({ code: `SO-${Date.now()}`, notes: "", cabang_id: filterCabang || kasir?.cabang_id });
    if (filterCabang || kasir?.cabang_id) {
      loadProductsForOpname(filterCabang || kasir?.cabang_id);
    } else {
      setProducts([]);
      setOpnameItems({});
    }
    setShowModal(true);
  };

  const handleCabangChange = (val) => {
    setForm({ ...form, cabang_id: val });
    if (val) loadProductsForOpname(val);
    else { setProducts([]); setOpnameItems({}); }
  };

  const handlePhysicalStockChange = (productId, val) => {
    const physical = val === "" ? "" : Number(val);
    const system = opnameItems[productId].system_stock;
    const diff = physical === "" ? 0 : physical - system;
    
    setOpnameItems(prev => ({
      ...prev,
      [productId]: { ...prev[productId], physical_stock: physical, difference: diff }
    }));
  };

  const handleReasonChange = (productId, val) => {
    setOpnameItems(prev => ({
      ...prev,
      [productId]: { ...prev[productId], adjustment_reason: val }
    }));
  };

  const handleSaveOpname = async (e) => {
    e.preventDefault();
    if (isAdmin && !form.cabang_id) return alert("Pilih cabang terlebih dahulu");
    
    // Format items
    const items = Object.entries(opnameItems).map(([product_id, data]) => ({
      product_id,
      system_stock: data.system_stock,
      physical_stock: data.physical_stock === "" ? data.system_stock : data.physical_stock,
      difference: data.difference,
      adjustment_reason: data.adjustment_reason
    }));

    setSaving(true);
    try {
      await addOpname({ ...form, items });
      await loadData();
      setShowModal(false);
    } catch (err) {
      alert("Gagal menyimpan stock opname");
    } finally {
      setSaving(false);
    }
  };

  const handleOpenDetail = async (id) => {
    setLoading(true);
    try {
      const data = await getOpnameDetail(id);
      setDetailModal({ isOpen: true, data });
    } catch(err) {
      alert("Gagal memuat detail");
    } finally {
      setLoading(false);
    }
  };

  const handleFinalize = async (id) => {
    if(!confirm("Yakin ingin melakukan finalisasi? Ini akan mengubah stok utama barang secara permanen.")) return;
    try {
      await finalizeOpname(id);
      await loadData();
      setDetailModal({ isOpen: false, data: null });
      alert("Stock Opname berhasil difinalisasi!");
    } catch(err) {
      alert("Gagal memfinalisasi: " + err.message);
    }
  };

  const handleDelete = async (id) => {
    if(!confirm("Hapus draft opname ini?")) return;
    try {
      await deleteOpname(id);
      await loadData();
    } catch(err) {
      alert("Gagal menghapus");
    }
  };

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-screen">
      {/* Header */}
      <section className="mb-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-primary p-6 md:p-8 rounded-2xl shadow-sm relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-display-sm text-on-primary font-bold flex items-center gap-3">
              <span className="material-symbols-outlined text-[40px]">inventory</span>
              Stock Opname
            </h2>
            <p className="text-body-lg text-on-primary/80 mt-2 max-w-2xl leading-relaxed">
              Lakukan audit fisik stok gudang dan sinkronisasi dengan stok sistem.
            </p>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-sm mb-md">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">search</span>
          <input type="text" placeholder="Cari kode opname..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-surface rounded-xl border border-outline-variant/30 focus:ring-2 focus:ring-primary outline-none" />
        </div>
        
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

        <button onClick={handleOpenNewOpname}
          className="px-6 py-2.5 bg-primary text-on-primary rounded-xl font-bold flex items-center justify-center gap-2 hover:shadow-md transition-all">
          <span className="material-symbols-outlined">add</span> Buat Opname
        </button>
      </div>

      {/* Table List */}
      <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-x-auto relative z-10">
        <table className="w-full text-left">
          <thead className="bg-surface-container-lowest text-label-md uppercase text-on-surface-variant">
            <tr>
              <th className="p-4 border-b border-outline-variant/30">Kode</th>
              <th className="p-4 border-b border-outline-variant/30">Tanggal</th>
              {isAdmin && <th className="p-4 border-b border-outline-variant/30">Cabang</th>}
              <th className="p-4 border-b border-outline-variant/30">Petugas</th>
              <th className="p-4 border-b border-outline-variant/30 text-center">Status</th>
              <th className="p-4 border-b border-outline-variant/30 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan="6" className="p-8 text-center"><LoadingDots size="md" className="text-primary"/></td></tr> : 
             opnames.filter(o => !searchQuery || o.code.toLowerCase().includes(searchQuery.toLowerCase())).map(o => (
              <tr key={o.id} className="hover:bg-surface-container-lowest text-body-md border-b border-outline-variant/20 last:border-0">
                <td className="p-4 font-bold">{o.code}</td>
                <td className="p-4">{new Date(o.created_at).toLocaleDateString('id-ID')}</td>
                {isAdmin && <td className="p-4">{o.cabang_name || "-"}</td>}
                <td className="p-4">{o.created_by_name || "-"}</td>
                <td className="p-4 text-center">
                  <span className={`px-2 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider ${o.status === 'finalized' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                    {o.status}
                  </span>
                </td>
                <td className="p-4 text-center flex justify-center gap-2">
                  <button onClick={() => handleOpenDetail(o.id)} className="p-2 bg-primary-container text-on-primary-container rounded-lg" title="Lihat Detail">
                    <span className="material-symbols-outlined text-[18px]">visibility</span>
                  </button>
                  {o.status === 'draft' && (
                    <button onClick={() => handleDelete(o.id)} className="p-2 bg-error-container text-on-error-container rounded-lg" title="Hapus Draft">
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {!loading && opnames.length === 0 && (
              <tr><td colSpan="6" className="p-8 text-center text-on-surface-variant">Belum ada riwayat stock opname.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* New Opname Modal */}
      {showModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-surface w-full max-w-5xl rounded-2xl shadow-xl flex flex-col max-h-[95vh]">
            <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center bg-primary text-on-primary rounded-t-2xl shrink-0">
              <h2 className="text-title-lg font-bold">Buat Stock Opname</h2>
              <button onClick={() => setShowModal(false)}><span className="material-symbols-outlined">close</span></button>
            </div>
            <form onSubmit={handleSaveOpname} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-6 space-y-4 shrink-0 bg-surface-container-lowest border-b border-outline-variant/30">
                <div className="flex flex-wrap gap-4">
                  <div className="flex-1 min-w-[200px]">
                    <label className="text-label-sm font-bold text-on-surface-variant">Kode Opname</label>
                    <input type="text" value={form.code} readOnly className="w-full p-2.5 rounded-lg border border-outline-variant/50 bg-surface text-body-md" />
                  </div>
                  {isAdmin && (
                    <div className="flex-1 min-w-[200px]">
                      <label className="text-label-sm font-bold text-on-surface-variant">Cabang *</label>
                      <select required value={form.cabang_id} onChange={e => handleCabangChange(e.target.value)} className="w-full p-2.5 rounded-lg border border-outline-variant/50 bg-surface text-body-md">
                        <option value="">Pilih Cabang</option>
                        {cabangList.map(c => <option key={c.id} value={c.id}>{c.nama}</option>)}
                      </select>
                    </div>
                  )}
                  <div className="w-full">
                    <label className="text-label-sm font-bold text-on-surface-variant">Catatan (Opsional)</label>
                    <input type="text" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} className="w-full p-2.5 rounded-lg border border-outline-variant/50 bg-surface text-body-md" placeholder="Contoh: Audit akhir bulan Maret" />
                  </div>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6">
                {!form.cabang_id ? (
                  <p className="text-center text-on-surface-variant italic">Pilih cabang terlebih dahulu untuk memuat daftar barang.</p>
                ) : products.length === 0 ? (
                  <p className="text-center text-on-surface-variant italic">Tidak ada barang di cabang ini.</p>
                ) : (
                  <div className="border border-outline-variant/30 rounded-xl overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-surface-container-low text-label-sm uppercase">
                        <tr>
                          <th className="p-3 border-b">Nama Barang</th>
                          <th className="p-3 border-b text-center">Stok Sistem</th>
                          <th className="p-3 border-b text-center">Stok Fisik</th>
                          <th className="p-3 border-b text-center">Selisih</th>
                          <th className="p-3 border-b">Catatan Penyesuaian</th>
                        </tr>
                      </thead>
                      <tbody>
                        {products.map(p => {
                          const item = opnameItems[p.id] || {};
                          return (
                            <tr key={p.id} className="border-b last:border-0 text-body-sm hover:bg-surface-container-lowest">
                              <td className="p-3 font-medium">{p.nama_barang} <span className="text-[10px] text-on-surface-variant block">{p.sku_id || "-"}</span></td>
                              <td className="p-3 text-center bg-surface-container-lowest font-bold text-on-surface-variant">{item.system_stock}</td>
                              <td className="p-3 text-center">
                                <input type="number" value={item.physical_stock} onChange={e => handlePhysicalStockChange(p.id, e.target.value)} 
                                  className="w-20 p-1.5 text-center border border-primary rounded-md focus:ring-1 focus:ring-primary outline-none" />
                              </td>
                              <td className="p-3 text-center font-bold">
                                <span className={item.difference > 0 ? "text-green-600" : item.difference < 0 ? "text-red-600" : "text-on-surface-variant"}>
                                  {item.difference > 0 ? `+${item.difference}` : item.difference}
                                </span>
                              </td>
                              <td className="p-3">
                                <input type="text" placeholder="Alasan selisih..." value={item.adjustment_reason} onChange={e => handleReasonChange(p.id, e.target.value)} 
                                  className="w-full p-1.5 border border-outline-variant/30 rounded-md focus:ring-1 focus:ring-primary outline-none text-xs" />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              
              <div className="p-4 border-t border-outline-variant/30 bg-surface flex justify-end gap-3 shrink-0 rounded-b-2xl">
                <button type="button" onClick={() => setShowModal(false)} className="px-6 py-2.5 rounded-xl text-label-lg font-bold text-on-surface-variant border border-outline-variant/30 hover:bg-surface-container-lowest transition-colors">Batal</button>
                <button type="submit" disabled={saving || !form.cabang_id || products.length === 0} className="px-6 py-2.5 bg-primary text-on-primary rounded-xl font-bold hover:bg-primary/90 disabled:opacity-50 transition-colors">
                  {saving ? "Menyimpan..." : "Simpan Sebagai Draft"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Detail Modal */}
      {detailModal.isOpen && detailModal.data && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-surface w-full max-w-4xl rounded-2xl shadow-xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center bg-surface-container-lowest rounded-t-2xl">
              <div>
                <h2 className="text-title-lg font-bold">Detail Opname: {detailModal.data.code}</h2>
                <p className="text-label-sm text-on-surface-variant mt-1">Status: <strong className={detailModal.data.status === 'finalized' ? 'text-green-600 uppercase' : 'text-amber-600 uppercase'}>{detailModal.data.status}</strong></p>
              </div>
              <button onClick={() => setDetailModal({ isOpen: false, data: null })}><span className="material-symbols-outlined">close</span></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6">
              <div className="border border-outline-variant/30 rounded-xl overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-surface-container-low text-label-sm uppercase">
                    <tr>
                      <th className="p-3 border-b">Barang</th>
                      <th className="p-3 border-b text-center">Sistem</th>
                      <th className="p-3 border-b text-center">Fisik</th>
                      <th className="p-3 border-b text-center">Selisih</th>
                      <th className="p-3 border-b">Catatan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailModal.data.items.map(item => (
                      <tr key={item.id} className="border-b last:border-0 text-body-sm hover:bg-surface-container-lowest">
                        <td className="p-3">{item.nama_barang}</td>
                        <td className="p-3 text-center">{item.system_stock}</td>
                        <td className="p-3 text-center font-bold">{item.physical_stock}</td>
                        <td className="p-3 text-center font-bold">
                          <span className={item.difference > 0 ? "text-green-600" : item.difference < 0 ? "text-red-600" : "text-on-surface-variant"}>
                            {item.difference > 0 ? `+${item.difference}` : item.difference}
                          </span>
                        </td>
                        <td className="p-3 text-xs text-on-surface-variant">{item.adjustment_reason || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {detailModal.data.status === 'draft' && (
              <div className="p-6 border-t border-outline-variant/30 bg-surface-container-lowest rounded-b-2xl flex justify-between items-center">
                <p className="text-label-sm text-on-surface-variant max-w-sm">Pastikan perhitungan stok fisik sudah benar. Finalisasi akan mengupdate stok utama dan tidak dapat dibatalkan.</p>
                <button onClick={() => handleFinalize(detailModal.data.id)} className="px-6 py-3 bg-secondary text-on-secondary rounded-xl font-bold flex items-center gap-2 hover:opacity-90">
                  <span className="material-symbols-outlined">fact_check</span> Finalisasi Opname
                </button>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </main>
  );
}
