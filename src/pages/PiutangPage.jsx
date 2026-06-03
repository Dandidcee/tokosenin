import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { fetchPiutang, fetchAgingSummary, payPiutang } from "../services/piutangService";
import { fetchCabangList } from "../services/productService";
import LoadingDots from "../components/LoadingDots";
import { useAuth } from "../context/AuthContext";
import CustomDropdown from "../components/CustomDropdown";

export default function PiutangPage() {
  const { kasir } = useAuth();
  const isAdmin = kasir?.role === "admin" || kasir?.role === "pemilik";

  const [activeTab, setActiveTab] = useState("daftar"); // 'daftar' or 'aging'
  const [piutangList, setPiutangList] = useState([]);
  const [agingSummary, setAgingSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [cabangList, setCabangList] = useState([]);
  const [filterCabang, setFilterCabang] = useState(isAdmin ? "" : kasir?.cabang_id);
  const [searchQuery, setSearchQuery] = useState("");

  // Payment Modal
  const [paymentModal, setPaymentModal] = useState({ isOpen: false, piutang: null });
  const [paymentForm, setPaymentForm] = useState({ amount: "", method: "tunai", notes: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      fetchCabangList().then(setCabangList).catch(() => {});
    }
  }, [isAdmin]);

  useEffect(() => {
    loadData();
  }, [filterCabang, activeTab, kasir]);

  const loadData = async () => {
    setLoading(true);
    try {
      const cabangId = isAdmin ? filterCabang || "" : kasir?.cabang_id || "";
      const [listData, agingData] = await Promise.all([
        fetchPiutang(cabangId),
        fetchAgingSummary(cabangId)
      ]);
      setPiutangList(listData);
      setAgingSummary(agingData);
    } catch (err) {
      alert("Gagal memuat data piutang");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPayment = (piutang) => {
    setPaymentModal({ isOpen: true, piutang });
    setPaymentForm({ 
      amount: Number(piutang.total_amount) - Number(piutang.paid_amount), 
      method: "tunai", 
      notes: "" 
    });
  };

  const handleProcessPayment = async (e) => {
    e.preventDefault();
    if (!paymentForm.amount || paymentForm.amount <= 0) return alert("Jumlah bayar tidak valid");
    
    setIsSubmitting(true);
    try {
      await payPiutang(paymentModal.piutang.id, {
        amount_paid: paymentForm.amount,
        payment_method: paymentForm.method,
        notes: paymentForm.notes
      });
      alert("Pembayaran berhasil dicatat!");
      setPaymentModal({ isOpen: false, piutang: null });
      loadData();
    } catch (err) {
      alert(err.message || "Gagal mencatat pembayaran");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openWhatsApp = (phone, name, remaining, dueDate, orderNumber) => {
    const formatRp = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(remaining);
    const dateFormatted = new Date(dueDate).toLocaleDateString('id-ID');
    const invoiceLink = `${window.location.origin}/invoice/${orderNumber}`;
    const message = `Halo ${name},\n\nKami dari toko ingin mengingatkan bahwa ada tagihan piutang (kasbon) yang belum lunas sebesar ${formatRp}. Jatuh tempo pada tanggal ${dateFormatted}.\n\nAnda dapat melihat rincian tagihan dan melakukan pembayaran secara online melalui link berikut:\n${invoiceLink}\n\nTerima kasih!`;
    const url = `https://wa.me/${phone.replace(/^0/, '62')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const formatRp = (num) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(num);

  const filteredList = piutangList.filter(p => 
    p.nama_pelanggan?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.order_number?.toLowerCase().includes(searchQuery.toLowerCase())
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
              <span className="material-symbols-outlined text-on-primary text-[40px]" style={{ fontVariationSettings: "'FILL' 1" }}>history</span>
              Nota Barang (Piutang)
            </h2>
            <p className="text-body-lg text-on-primary/80 mt-2 max-w-2xl leading-relaxed">
              Pantau piutang pelanggan dan pembayaran parsialnya secara langsung.
            </p>
          </div>
          
          <div className="relative z-10 flex flex-col sm:flex-row items-center gap-4">
            <div className="flex bg-black/20 p-1 rounded-xl backdrop-blur-sm">
              <button onClick={() => setActiveTab("daftar")} className={`px-5 py-2 rounded-lg font-bold text-sm transition-all ${activeTab === 'daftar' ? 'bg-white text-primary shadow-sm' : 'text-white/80 hover:text-white'}`}>
                Daftar
              </button>
              <button onClick={() => setActiveTab("aging")} className={`px-5 py-2 rounded-lg font-bold text-sm transition-all ${activeTab === 'aging' ? 'bg-white text-primary shadow-sm' : 'text-white/80 hover:text-white'}`}>
                Aging
              </button>
            </div>
            <button onClick={() => window.location.href = '/kasir'} className="bg-white hover:bg-surface text-primary px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 shadow-md transition-all text-sm">
              Buat Dari POS
            </button>
          </div>
        </div>
      </section>

      {/* Content */}
      {loading ? (
        <div className="py-20 flex justify-center"><LoadingDots size="lg" className="text-primary" /></div>
      ) : activeTab === "daftar" ? (
        <>
          {/* Search & Filter */}
          <div className="flex flex-col md:flex-row gap-sm items-stretch mb-md">
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-outline pointer-events-none z-10">search</span>
              <input
                type="text" placeholder="Cari Invoice / nomor nota" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} 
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

          <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden">
            <div className="p-gutter bg-surface-container-lowest border-b border-outline-variant/30 flex justify-between items-center">
              <div>
                <h3 className="text-title-lg text-on-surface font-bold">Daftar Piutang</h3>
                <p className="text-label-md text-on-surface-variant">{filteredList.length} transaksi ditemukan</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-outline-variant/30 bg-surface-container-lowest">
                    <th className="text-label-sm font-bold text-on-surface-variant text-left px-gutter py-md uppercase tracking-wider">INVOICE</th>
                    <th className="text-label-sm font-bold text-on-surface-variant text-left px-md py-md uppercase tracking-wider">PELANGGAN</th>
                    <th className="text-label-sm font-bold text-on-surface-variant text-right px-md py-md uppercase tracking-wider">TOTAL</th>
                    <th className="text-label-sm font-bold text-on-surface-variant text-right px-md py-md uppercase tracking-wider">SISA</th>
                    <th className="text-label-sm font-bold text-on-surface-variant text-center px-md py-md uppercase tracking-wider">JATUH TEMPO</th>
                    <th className="text-label-sm font-bold text-on-surface-variant text-center px-md py-md uppercase tracking-wider">STATUS</th>
                    <th className="text-label-sm font-bold text-on-surface-variant text-center px-gutter py-md uppercase tracking-wider">AKSI</th>
                  </tr>
                </thead>
            <tbody>
              {filteredList.map(p => {
                const remaining = Number(p.total_amount) - Number(p.paid_amount);
                const isLate = new Date(p.due_date) < new Date() && p.status !== 'paid';
                return (
                  <tr key={p.id} className="hover:bg-surface-container-lowest text-body-sm border-b border-outline-variant/10 last:border-0 transition-colors">
                    <td className="px-gutter py-md">
                      <span className="text-label-md bg-surface-container-high px-2 py-1 rounded-md text-on-surface font-bold">#{p.order_number}</span>
                    </td>
                    <td className="px-md py-md">
                      <div className="text-label-md text-on-surface font-medium">{p.nama_pelanggan || 'Umum'}</div>
                    </td>
                    <td className="px-md py-md text-right text-label-md font-bold text-on-surface">{formatRp(p.total_amount)}</td>
                    <td className="px-md py-md text-right text-label-md font-bold text-primary">{formatRp(remaining)}</td>
                    <td className="px-md py-md text-center text-label-sm text-on-surface-variant">
                      {new Date(p.due_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-md py-md text-center">
                      <span className={`inline-flex items-center gap-xs text-label-sm px-3 py-1.5 rounded-full font-medium ${
                        p.status === 'paid' ? 'bg-green-100 text-green-700' : p.status === 'partial' ? 'bg-blue-100 text-blue-700' : isLate ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
                      }`}>
                        {p.status === 'paid' ? 'Lunas' : p.status === 'partial' ? 'Parsial' : isLate ? 'Jatuh Tempo' : 'Belum Lunas'}
                      </span>
                    </td>
                    <td className="px-gutter py-md text-center">
                      <div className="flex gap-2 justify-center">
                        {p.status !== 'paid' && (
                          <>
                            <button onClick={() => handleOpenPayment(p)} className="w-10 h-10 flex items-center justify-center text-primary bg-primary/10 hover:bg-primary hover:text-white rounded-full transition-all group-hover:scale-110 shadow-sm" title="Bayar">
                              <span className="material-symbols-outlined text-[18px]">payments</span>
                            </button>
                            {p.no_hp_pelanggan && (
                              <button onClick={() => openWhatsApp(p.no_hp_pelanggan, p.nama_pelanggan, remaining, p.due_date, p.order_number)} className="w-10 h-10 flex items-center justify-center text-green-700 bg-green-100 hover:bg-green-600 hover:text-white rounded-full transition-all group-hover:scale-110 shadow-sm" title="Tagih via WA">
                                <span className="material-symbols-outlined text-[18px]">chat</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredList.length === 0 && (
                <tr>
                  <td colSpan="7" className="py-16 text-center text-on-surface-variant opacity-50">
                    <span className="material-symbols-outlined text-5xl mb-2">history</span>
                    <p className="text-body-md">Belum ada data piutang ditemukan</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      </>
      ) : (
        <div className="space-y-6">
          {/* Top Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter mb-lg">
            {[
              { label: "Total Piutang", value: formatRp(piutangList.reduce((acc, p) => acc + Number(p.total_amount), 0)), icon: "account_balance_wallet", color: "text-orange-500" },
              { label: "Sudah Dibayar", value: formatRp(piutangList.reduce((acc, p) => acc + Number(p.paid_amount), 0)), icon: "payments", color: "text-green-600" },
              { label: "Collection Rate", value: (piutangList.reduce((acc, p) => acc + Number(p.total_amount), 0) > 0 ? Math.round((piutangList.reduce((acc, p) => acc + Number(p.paid_amount), 0) / piutangList.reduce((acc, p) => acc + Number(p.total_amount), 0)) * 100) : 0) + '%', icon: "trending_up", color: "text-blue-500" },
              { label: "Lunas / Total", value: `${piutangList.filter(p => p.status === 'paid').length} / ${piutangList.length}`, icon: "check_circle", color: "text-primary" },
            ].map((s, i) => (
              <div key={i} className="bg-surface p-gutter rounded-2xl shadow-sm border border-outline-variant/30 hover:shadow-md hover:-translate-y-1 hover:border-primary/30 transition-all duration-300">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-surface-container-high mb-sm ${s.color}`}>
                  <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                </div>
                <p className="text-headline-md text-on-surface font-bold">{s.value}</p>
                <p className="text-label-md text-on-surface-variant">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Aging Piutang & Pelanggan Terbesar */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
            {/* Aging Piutang */}
            <div className="bg-surface border border-outline-variant/30 p-gutter rounded-2xl shadow-sm">
              <h3 className="text-title-lg font-bold mb-md text-on-surface">Aging Piutang</h3>
              <div className="space-y-2">
                {agingSummary && Object.entries(agingSummary).map(([key, data]) => {
                  const labels = { 'current': 'Belum Jatuh Tempo', '0_30': '1-30 Hari', '31_60': '31-60 Hari', '61_90': '61-90 Hari', 'over_90': '90+ Hari' };
                  const colors = { 
                    'current': 'bg-green-100 text-green-800', 
                    '0_30': 'bg-teal-100 text-teal-800', 
                    '31_60': 'bg-yellow-100 text-yellow-800', 
                    '61_90': 'bg-orange-100 text-orange-800', 
                    'over_90': 'bg-red-100 text-red-800' 
                  };
                  
                  return (
                    <div key={key} className="flex justify-between items-center py-3 border-b border-outline-variant/10 last:border-0 hover:bg-surface-container-high transition-colors px-2 rounded-lg -mx-2">
                      <div>
                        <span className={`px-3 py-1 rounded-md text-label-sm font-bold ${colors[key]}`}>
                          {labels[key]}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-label-md text-on-surface">{formatRp(data.total_remaining)}</div>
                        <div className="text-label-sm text-on-surface-variant">{data.count} nota</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pelanggan Terbesar */}
            <div className="bg-surface border border-outline-variant/30 p-gutter rounded-2xl shadow-sm flex flex-col">
              <h3 className="text-title-lg font-bold mb-md text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-[24px] text-on-surface-variant">group</span> Pelanggan Terbesar
              </h3>
              <div className="space-y-4 flex-1">
                {piutangList.length > 0 ? (
                  Object.entries(
                    piutangList.reduce((acc, p) => {
                      const remaining = Number(p.total_amount) - Number(p.paid_amount);
                      if (remaining <= 0) return acc;
                      const name = p.nama_pelanggan || 'Umum';
                      if (!acc[name]) acc[name] = { sisa: 0, total: 0 };
                      acc[name].sisa += remaining;
                      acc[name].total += Number(p.total_amount);
                      return acc;
                    }, {})
                  )
                  .sort((a, b) => b[1].sisa - a[1].sisa)
                  .slice(0, 5)
                  .map(([nama, data], i) => (
                    <div key={i} className="flex justify-between items-center py-3 border-b border-outline-variant/10 last:border-0 hover:bg-surface-container-high transition-colors px-2 rounded-lg -mx-2">
                      <div>
                        <div className="font-bold text-label-md text-on-surface">{nama}</div>
                        <div className="text-label-sm text-on-surface-variant">Piutang</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-label-md text-orange-500">{formatRp(data.sisa)}</div>
                        <div className="text-label-sm text-on-surface-variant">Total: {formatRp(data.total)}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-on-surface-variant text-sm">Belum ada data pelanggan berpiutang.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {paymentModal.isOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-surface w-full max-w-md rounded-2xl shadow-xl flex flex-col overflow-hidden">
            <div className="p-6 bg-primary text-on-primary flex justify-between items-center">
              <div>
                <h2 className="text-title-lg font-bold">Terima Pembayaran</h2>
                <p className="text-label-sm opacity-80">Invoice: {paymentModal.piutang?.order_number}</p>
              </div>
              <button onClick={() => setPaymentModal({ isOpen: false, piutang: null })} className="hover:bg-black/20 p-2 rounded-full transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <form onSubmit={handleProcessPayment} className="p-6 flex flex-col gap-4">
              <div className="bg-surface-container p-4 rounded-xl mb-2 flex justify-between items-center">
                <span className="text-body-sm text-on-surface-variant font-medium">Sisa Tagihan</span>
                <span className="text-title-lg font-bold text-red-600">
                  {formatRp(Number(paymentModal.piutang?.total_amount) - Number(paymentModal.piutang?.paid_amount))}
                </span>
              </div>
              
              <div className="space-y-1">
                <label className="text-label-sm font-bold text-on-surface-variant block">Jumlah Dibayar (Rp) *</label>
                <input type="number" required max={Number(paymentModal.piutang?.total_amount) - Number(paymentModal.piutang?.paid_amount)} value={paymentForm.amount} onChange={e => setPaymentForm({...paymentForm, amount: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest font-bold text-lg" />
              </div>
              
              <div className="space-y-1">
                <label className="text-label-sm font-bold text-on-surface-variant block">Metode Pembayaran *</label>
                <select value={paymentForm.method} onChange={e => setPaymentForm({...paymentForm, method: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest">
                  <option value="tunai">Tunai</option>
                  <option value="transfer">Transfer Bank</option>
                  <option value="qris">QRIS</option>
                </select>
              </div>
              
              <div className="space-y-1">
                <label className="text-label-sm font-bold text-on-surface-variant block">Catatan Tambahan</label>
                <textarea value={paymentForm.notes} onChange={e => setPaymentForm({...paymentForm, notes: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest" rows="2" placeholder="Cth: Titip ke kasir budi"></textarea>
              </div>

              <div className="flex gap-2 mt-2">
                <button type="button" onClick={() => setPaymentModal({ isOpen: false, piutang: null })} className="flex-1 py-3 bg-surface-variant text-on-surface-variant font-bold rounded-xl">Batal</button>
                <button type="submit" disabled={isSubmitting} className="flex-1 py-3 bg-primary text-on-primary font-bold rounded-xl">{isSubmitting ? "Memproses..." : "Simpan Pembayaran"}</button>
              </div>
            </form>
          </div>
        </div>, document.body
      )}
    </main>
  );
}
