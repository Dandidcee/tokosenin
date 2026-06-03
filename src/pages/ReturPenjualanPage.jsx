import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { fetchRetur, createRetur } from "../services/returService";
import { fetchCabangList } from "../services/productService";
import api from "../lib/axios";
import LoadingDots from "../components/LoadingDots";
import { useAuth } from "../context/AuthContext";
import CustomDropdown from "../components/CustomDropdown";

export default function ReturPenjualanPage() {
  const { kasir } = useAuth();
  const isAdmin = kasir?.role === "admin" || kasir?.role === "pemilik";

  const [returList, setReturList] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [cabangList, setCabangList] = useState([]);
  const [filterCabang, setFilterCabang] = useState(isAdmin ? "" : kasir?.cabang_id);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal Buat Retur
  const [modalRetur, setModalRetur] = useState(false);
  const [searchInvoice, setSearchInvoice] = useState("");
  const [trxFound, setTrxFound] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [returItems, setReturItems] = useState([]);
  const [returNotes, setReturNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAdmin) fetchCabangList().then(setCabangList).catch(() => {});
  }, [isAdmin]);

  useEffect(() => {
    loadData();
  }, [filterCabang, kasir]);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchRetur(isAdmin ? filterCabang || "" : kasir?.cabang_id || "");
      setReturList(data);
    } catch (err) {
      alert("Gagal memuat data retur");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchInvoice = async (e) => {
    e.preventDefault();
    if (!searchInvoice) return;
    setIsSearching(true);
    try {
      // Find transaction in existing transactions API
      const res = await api.get(`/transactions?search=${searchInvoice}`);
      const transactions = res.data || [];
      const match = transactions.find(t => t.order_number === searchInvoice);
      if (match) {
        setTrxFound(match);
        // Initialize return items map
        const items = typeof match.items === 'string' ? JSON.parse(match.items) : match.items;
        setReturItems(items.map(item => ({
          ...item,
          return_qty: 0,
          kondisi: 'bagus'
        })));
      } else {
        alert("Transaksi tidak ditemukan");
        setTrxFound(null);
      }
    } catch (err) {
      alert("Gagal mencari transaksi");
    } finally {
      setIsSearching(false);
    }
  };

  const handleProcessRetur = async (e) => {
    e.preventDefault();
    const itemsToReturn = returItems.filter(item => item.return_qty > 0).map(item => ({
      product_id: item.id,
      qty: item.return_qty,
      kondisi: item.kondisi
    }));

    if (itemsToReturn.length === 0) return alert("Pilih minimal 1 barang untuk diretur");

    setIsSubmitting(true);
    try {
      await createRetur({
        transaction_id: trxFound.id,
        items: itemsToReturn,
        notes: returNotes
      });
      alert("Retur berhasil diproses. Stok dikembalikan dan kas shift berkurang.");
      setModalRetur(false);
      setTrxFound(null);
      setSearchInvoice("");
      setReturNotes("");
      loadData();
    } catch (err) {
      alert(err.message || "Gagal memproses retur");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatRp = (num) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(num);

  const filteredList = returList.filter(r => 
    r.retur_number?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    r.order_number?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-screen">
      {/* Header */}
      <section className="mb-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-primary p-6 md:p-8 rounded-2xl shadow-sm relative overflow-hidden">
          {/* Aksen background dekoratif */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>

          <div className="relative z-10">
            <h2 className="text-display-sm text-on-primary font-bold flex items-center gap-3 tracking-tight">
              <span className="material-symbols-outlined text-on-primary text-[40px]" style={{ fontVariationSettings: "'FILL' 1" }}>assignment_return</span>
              Retur Penjualan
            </h2>
            <p className="text-body-lg text-on-primary/80 mt-2 max-w-2xl leading-relaxed">
              Kelola pengembalian barang dari pelanggan. Stok akan kembali ke gudang jika kondisi barang bagus.
            </p>
          </div>
          <button onClick={() => setModalRetur(true)} className="px-6 py-3 bg-white text-primary rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-surface transition-all active:scale-95 z-10 shadow-md">
            <span className="material-symbols-outlined">add_circle</span>
            Buat Retur Baru
          </button>
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-sm items-stretch mb-md">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-outline pointer-events-none z-10">search</span>
          <input
            type="text" placeholder="Cari No Retur / Invoice..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} 
            className="h-14 w-full pl-12 pr-md rounded-xl border border-outline-variant/30 bg-surface text-body-md focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary text-on-surface shadow-sm transition-all relative z-0 hover:bg-surface-container-lowest"
          />
        </div>
        {isAdmin && cabangList.length > 0 && (
          <div className="relative z-10 flex-1 sm:flex-none sm:min-w-[200px]">
            <CustomDropdown
              placeholder="Semua Cabang"
              options={[{ value: "", label: "Semua Cabang" }, ...cabangList.map(c => ({ value: String(c.id), label: c.nama }))]}
              value={String(filterCabang)}
              onChange={setFilterCabang}
            />
          </div>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="py-20 flex justify-center"><LoadingDots size="lg" className="text-primary" /></div>
      ) : (
        <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden">
          <div className="p-gutter bg-surface-container-lowest border-b border-outline-variant/30 flex justify-between items-center">
            <div>
              <h3 className="text-title-lg text-on-surface font-bold">Daftar Retur</h3>
              <p className="text-label-md text-on-surface-variant">{filteredList.length} transaksi retur ditemukan</p>
            </div>
          </div>
          <div className="overflow-x-auto relative z-0">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-outline-variant/30 bg-surface-container-lowest">
                  <th className="text-label-sm font-bold text-on-surface-variant text-left px-gutter py-md uppercase tracking-wider">WAKTU RETUR</th>
                  <th className="text-label-sm font-bold text-on-surface-variant text-left px-md py-md uppercase tracking-wider">NO RETUR</th>
                  <th className="text-label-sm font-bold text-on-surface-variant text-left px-md py-md uppercase tracking-wider">NO INVOICE (ASLI)</th>
                  <th className="text-label-sm font-bold text-on-surface-variant text-left px-md py-md uppercase tracking-wider">BARANG DIKEMBALIKAN</th>
                  <th className="text-label-sm font-bold text-on-surface-variant text-right px-md py-md uppercase tracking-wider">TOTAL REFUND</th>
                  <th className="text-label-sm font-bold text-on-surface-variant text-left px-gutter py-md uppercase tracking-wider">CATATAN</th>
                </tr>
              </thead>
              <tbody>
                {filteredList.map(r => (
                  <tr key={r.id} className="hover:bg-surface-container-high/50 transition-colors text-body-sm border-b border-outline-variant/10 last:border-0 group">
                    <td className="px-gutter py-md">
                      <div className="flex flex-col">
                        <span className="font-medium text-on-surface">{new Date(r.created_at).toLocaleDateString('id-ID', { day: "2-digit", month: "short", year: "numeric" })}</span>
                        <span className="text-outline">{new Date(r.created_at).toLocaleTimeString('id-ID', { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                    </td>
                    <td className="px-md py-md">
                      <span className="text-label-md bg-surface-container-high px-2 py-1 rounded-md text-primary font-bold">#{r.retur_number}</span>
                    </td>
                    <td className="px-md py-md">
                      <span className="text-label-md bg-surface-container-high px-2 py-1 rounded-md text-on-surface font-bold">#{r.order_number}</span>
                    </td>
                    <td className="px-md py-md">
                      <div className="space-y-1">
                        {r.items?.map(item => (
                          <p key={item.id} className="text-label-md text-on-surface">
                            • {item.nama_barang} <span className="opacity-70">(x{item.qty})</span> - <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-md ${item.kondisi === 'bagus' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{item.kondisi}</span>
                          </p>
                        ))}
                      </div>
                    </td>
                    <td className="px-md py-md text-right">
                      <span className="text-label-md text-red-600 font-bold px-3 py-1.5 rounded-lg bg-red-50 border border-red-100">-{formatRp(r.total_refund)}</span>
                    </td>
                    <td className="px-gutter py-md">
                      <p className="text-label-sm text-on-surface-variant max-w-[200px] line-clamp-2 leading-relaxed">{r.notes || "—"}</p>
                    </td>
                  </tr>
                ))}
                {filteredList.length === 0 && (
                  <tr>
                    <td colSpan="6" className="py-16 text-center text-on-surface-variant opacity-50">
                      <span className="material-symbols-outlined text-5xl mb-2">assignment_return</span>
                      <p className="text-body-md">Belum ada riwayat retur</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalRetur && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-surface w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-xl flex flex-col overflow-hidden">
            <div className="p-6 bg-primary text-on-primary flex justify-between items-center shrink-0">
              <h2 className="text-title-lg font-bold">Proses Retur Baru</h2>
              <button onClick={() => { setModalRetur(false); setTrxFound(null); setSearchInvoice(""); }} className="hover:bg-black/20 p-2 rounded-full transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              {!trxFound ? (
                <form onSubmit={handleSearchInvoice} className="space-y-4">
                  <p className="text-body-md text-on-surface-variant">Cari nomor transaksi asli yang ingin di retur (Contoh: TS-20260602-004)</p>
                  <div className="flex gap-2">
                    <input type="text" autoFocus required placeholder="TS-..." value={searchInvoice} onChange={e => setSearchInvoice(e.target.value)} className="flex-1 p-3 rounded-xl border border-outline-variant/50 bg-surface focus:ring-2 focus:ring-primary outline-none" />
                    <button type="submit" disabled={isSearching} className="px-6 bg-primary text-on-primary rounded-xl font-bold">{isSearching ? "Mencari..." : "Cari"}</button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleProcessRetur} className="space-y-6">
                  <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/30">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-bold text-primary">{trxFound.order_number}</span>
                      <span className="text-label-sm text-on-surface-variant">{new Date(trxFound.created_at).toLocaleDateString('id-ID')}</span>
                    </div>
                    <p className="text-body-sm">Kasir: {trxFound.nama_kasir}</p>
                  </div>

                  <div>
                    <h3 className="font-bold text-title-sm mb-3">Pilih Barang yang Diretur</h3>
                    <div className="space-y-3">
                      {returItems.map((item, idx) => (
                        <div key={idx} className="flex flex-col md:flex-row gap-4 items-center p-4 border border-outline-variant/30 rounded-xl bg-surface-container-lowest shadow-sm hover:border-primary/30 transition-colors">
                          <div className="flex-1 w-full md:w-auto">
                            <div className="font-bold text-base text-on-surface mb-1">{item.nama || item.nama_barang}</div>
                            <div className="text-xs text-on-surface-variant font-medium">Harga: <span className="text-primary">{formatRp(item.harga)}</span> &bull; Dibeli: {item.qty}</div>
                          </div>
                          
                          <div className="flex w-full md:w-auto gap-4 items-center border-t md:border-t-0 md:border-l border-outline-variant/20 pt-4 md:pt-0 md:pl-4">
                            <div className="flex flex-col gap-1 w-24 shrink-0">
                              <label className="text-[11px] uppercase tracking-wider font-bold text-on-surface-variant">Qty Retur</label>
                              <div className="relative">
                                <input 
                                  type="number" min="0" max={item.qty} 
                                  value={item.return_qty}
                                  onChange={e => {
                                    const val = Number(e.target.value);
                                    const newItems = [...returItems];
                                    newItems[idx].return_qty = val > item.qty ? item.qty : val;
                                    setReturItems(newItems);
                                  }}
                                  className="w-full h-11 px-3 rounded-xl border border-outline-variant/50 focus:border-primary focus:ring-1 focus:ring-primary text-center font-bold text-body-lg outline-none transition-all bg-surface"
                                />
                              </div>
                            </div>

                            <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
                              <label className="text-[11px] uppercase tracking-wider font-bold text-on-surface-variant">Kondisi Barang</label>
                              <CustomDropdown 
                                options={[
                                  { value: 'bagus', label: 'Bagus (Masuk Stok)' },
                                  { value: 'rusak', label: 'Rusak (Buang/Rugi)' }
                                ]}
                                value={item.kondisi}
                                onChange={val => {
                                  const newItems = [...returItems];
                                  newItems[idx].kondisi = val;
                                  setReturItems(newItems);
                                }}
                                searchable={false}
                                disabled={item.return_qty === 0}
                                className="h-11 rounded-xl text-sm"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-label-sm font-bold">Catatan Retur</label>
                    <textarea required placeholder="Alasan pelanggan meretur barang..." value={returNotes} onChange={e => setReturNotes(e.target.value)} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest" rows="2"></textarea>
                  </div>

                  <div className="bg-surface-container-high p-4 rounded-xl border border-outline-variant/30">
                    <p className="text-sm font-bold mb-1 text-on-surface-variant">Total Refund (Uang yang dikembalikan ke pelanggan):</p>
                    <p className="text-2xl font-black text-primary">
                      {formatRp(returItems.reduce((acc, item) => acc + (item.return_qty * (item.harga || 0)), 0))}
                    </p>
                    <p className="text-xs mt-2 text-on-surface-variant opacity-80">*Uang ini otomatis tercatat sebagai "Kas Keluar" di rekap shift Anda.</p>
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-outline-variant/20 mt-6">
                    <button type="button" onClick={() => setTrxFound(null)} className="flex-1 py-3 bg-surface-container-highest hover:bg-surface-variant text-on-surface font-bold rounded-xl transition-all">Batal</button>
                    <button type="submit" disabled={isSubmitting || returItems.reduce((a,c) => a + c.return_qty, 0) === 0} className="flex-1 py-3 bg-primary hover:bg-primary/90 text-on-primary font-bold rounded-xl transition-all disabled:opacity-50 shadow-sm">{isSubmitting ? "Memproses..." : "Konfirmasi Retur"}</button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>, document.body
      )}
    </main>
  );
}
