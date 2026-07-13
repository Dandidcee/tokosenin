import { useState, useEffect } from "react";
import api from "../lib/axios";
import { useAuth } from "../context/AuthContext";
import { fetchCabangList } from "../services/productService";
import { rupiah } from "../config";
import { useNavigate } from "react-router-dom";
import { BarChart, Bar, AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from "recharts";

const toDateInput = (d) => d.toISOString().split("T")[0];
const today = toDateInput(new Date());

export default function AdvancedInsightsPage() {
  const { kasir } = useAuth();
  const navigate = useNavigate();
  const isAdmin = kasir?.role === "admin" || kasir?.role === "pemilik";

  useEffect(() => {
    if (!isAdmin) navigate("/");
  }, [isAdmin, navigate]);

  const [cabangList, setCabangList] = useState([]);
  const [filterCabang, setFilterCabang] = useState("");
  const [rentang, setRentang] = useState("30");
  const [customFrom, setCustomFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30);
    return toDateInput(d);
  });
  const [customTo, setCustomTo] = useState(today);
  const [filterKasir, setFilterKasir] = useState("");
  const [filterPelanggan, setFilterPelanggan] = useState("");
  const [filterKategori, setFilterKategori] = useState("");
  const [filterOptions, setFilterOptions] = useState({ kasir: [], pelanggan: [], kategori: [] });
  const [showFilter, setShowFilter] = useState(false);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAdmin) {
      fetchCabangList().then(res => setCabangList(res || []));
      api.get('/insights/filters').then(res => setFilterOptions(res.data)).catch(console.error);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) loadInsights();
  }, [filterCabang, isAdmin]);

  const loadInsights = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterCabang) params.append("cabang_id", filterCabang);
      if (filterKasir) params.append("kasir_name", filterKasir);
      if (filterPelanggan) params.append("pelanggan_id", filterPelanggan);
      if (filterKategori) params.append("kategori", filterKategori);

      const from = new Date(customFrom);
      const to = new Date(customTo); to.setHours(23, 59, 59, 999);
      params.append("from", from.toISOString());
      params.append("to", to.toISOString());

      const res = await api.get(`/insights/advanced?${params.toString()}`);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin) return null;

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-8 min-h-screen bg-surface-container-lowest text-on-surface">
      
      {/* Header */}
      <section className="mb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[32px]">monitoring</span>
            Advanced Sales Insights
          </h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            Insight operasional penjualan, margin, produk, dan performa kasir dalam satu dashboard.
          </p>
        </div>
        <button 
          onClick={() => setShowFilter(!showFilter)}
          className={`px-4 py-2 flex items-center gap-2 rounded-lg font-bold transition-colors border shadow-sm ${
            showFilter ? 'bg-primary text-on-primary border-primary' : 'bg-surface text-on-surface border-outline hover:bg-surface-container'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]">filter_alt</span>
          Filter
        </button>
      </section>

      {/* Inline Filter Bar */}
      {showFilter && (
        <div className="bg-surface border border-outline-variant/30 rounded-2xl p-4 shadow-sm mb-6 animate-in slide-in-from-top-2">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            
            <div className="w-full">
              <label className="text-label-sm text-on-surface-variant mb-1 block">Tanggal Mulai</label>
              <input type="date" value={customFrom} max={customTo} onChange={e => setCustomFrom(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-outline-variant/50 bg-surface" />
            </div>
            
            <div className="w-full">
              <label className="text-label-sm text-on-surface-variant mb-1 block">Tanggal Akhir</label>
              <input type="date" value={customTo} min={customFrom} max={today} onChange={e => setCustomTo(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-outline-variant/50 bg-surface" />
            </div>

            <div className="w-full">
              <label className="text-label-sm text-on-surface-variant mb-1 block">Kasir</label>
              <select value={filterKasir} onChange={e => setFilterKasir(e.target.value)} className="w-full p-2.5 rounded-xl border border-outline-variant/50 bg-surface">
                <option value="">Semua kasir</option>
                {filterOptions.kasir.map(k => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>

            <div className="w-full">
              <label className="text-label-sm text-on-surface-variant mb-1 block">Pelanggan</label>
              <select value={filterPelanggan} onChange={e => setFilterPelanggan(e.target.value)} className="w-full p-2.5 rounded-xl border border-outline-variant/50 bg-surface">
                <option value="">Semua pelanggan</option>
                {filterOptions.pelanggan.map(p => <option key={p.id} value={p.id}>{p.nama}</option>)}
              </select>
            </div>

            <div className="w-full">
              <label className="text-label-sm text-on-surface-variant mb-1 block">Kategori</label>
              <div className="flex gap-2">
                <select value={filterKategori} onChange={e => setFilterKategori(e.target.value)} className="w-full p-2.5 rounded-xl border border-outline-variant/50 bg-surface flex-1">
                  <option value="">Semua kategori</option>
                  {filterOptions.kategori.map(k => <option key={k} value={k}>{k}</option>)}
                </select>
              </div>
            </div>
          </div>
          
          <div className="mt-4 flex justify-end">
            <button 
              onClick={() => { setShowFilter(false); loadInsights(); }}
              className="px-6 py-2.5 bg-[#6366f1] text-white rounded-xl font-bold flex items-center gap-2 hover:opacity-90 transition-all shadow-sm"
            >
              <span className="material-symbols-outlined text-[18px]">search</span>
              Terapkan
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 opacity-50">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
          <p>Memproses Data Analitik...</p>
        </div>
      ) : !data ? (
        <div className="text-center py-20 text-on-surface-variant">Gagal memuat data.</div>
      ) : (
        <div className="space-y-6">
          
          {/* Top 4 Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#6366f1] text-white p-5 rounded-2xl shadow-sm">
              <div className="flex items-center gap-3 mb-3 opacity-100">
                <div className="bg-white/20 p-2 rounded-xl flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]" style={{fontVariationSettings: "'FILL' 1"}}>receipt_long</span>
                </div>
                <span className="text-sm font-bold opacity-90">Pendapatan</span>
              </div>
              <p className="text-display-sm font-bold">{rupiah(data.summary?.total_revenue || 0)}</p>
              <p className="text-label-sm opacity-80 mt-1">{data.summary?.total_orders || 0} transaksi</p>
            </div>

            <div className="bg-[#10b981] text-white p-5 rounded-2xl shadow-sm">
              <div className="flex items-center gap-3 mb-3 opacity-100">
                <div className="bg-white/20 p-2 rounded-xl flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]" style={{fontVariationSettings: "'FILL' 1"}}>monetization_on</span>
                </div>
                <span className="text-sm font-bold opacity-90">Profit</span>
              </div>
              <p className="text-display-sm font-bold">{rupiah(data.summary?.total_profit || 0)}</p>
              <p className="text-label-sm opacity-80 mt-1">
                Rata-rata {rupiah((data.summary?.total_profit || 0) / (data.summary?.total_orders || 1))}
              </p>
            </div>

            <div className="bg-[#d97706] text-white p-5 rounded-2xl shadow-sm">
              <div className="flex items-center gap-3 mb-3 opacity-100">
                <div className="bg-white/20 p-2 rounded-xl flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]" style={{fontVariationSettings: "'FILL' 1"}}>inventory_2</span>
                </div>
                <span className="text-sm font-bold opacity-90">Item Terjual</span>
              </div>
              <p className="text-display-sm font-bold">{data.summary?.total_items_sold || 0}</p>
              <p className="text-label-sm opacity-80 mt-1">Total produk keluar</p>
            </div>

            <div className="bg-[#c026d3] text-white p-5 rounded-2xl shadow-sm">
              <div className="flex items-center gap-3 mb-3 opacity-100">
                <div className="bg-white/20 p-2 rounded-xl flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]" style={{fontVariationSettings: "'FILL' 1"}}>groups</span>
                </div>
                <span className="text-sm font-bold opacity-90">Kasir Aktif di Filter</span>
              </div>
              <p className="text-display-sm font-bold">{data.cashier_performance?.length || 0}</p>
              <p className="text-label-sm opacity-80 mt-1">Leaderboard performa kasir</p>
            </div>
          </div>

          {/* 2 Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-surface p-5 rounded-2xl shadow-sm border border-outline-variant/30">
              <h3 className="font-bold text-title-md mb-1">Sales by Hour</h3>
              <p className="text-label-sm text-on-surface-variant mb-6">Pola omzet per jam dari transaksi yang lolos filter.</p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.sales_by_hour} margin={{ left: -10 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="hour" tickFormatter={h => `${h.toString().padStart(2,'0')}:00`} tick={{fontSize: 12}} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={v => (v/1000)} tick={{fontSize: 12}} axisLine={false} tickLine={false} />
                    <RechartsTooltip formatter={(val) => rupiah(val)} labelFormatter={l => `Jam: ${l}:00`} cursor={{fill: '#f1f5f9'}} />
                    <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-surface p-5 rounded-2xl shadow-sm border border-outline-variant/30">
              <h3 className="font-bold text-title-md mb-1">Sales by Day</h3>
              <p className="text-label-sm text-on-surface-variant mb-6">Tren omzet harian pada periode aktif.</p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.sales_by_day} margin={{ left: -10 }}>
                    <defs>
                      <linearGradient id="colorSalesDay" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" tickFormatter={d => new Date(d).toLocaleDateString('id-ID', {day:'numeric', month:'short'})} tick={{fontSize: 12}} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={v => (v/1000)} tick={{fontSize: 12}} axisLine={false} tickLine={false} />
                    <RechartsTooltip formatter={(val) => rupiah(val)} labelFormatter={l => new Date(l).toLocaleDateString('id-ID')} />
                    <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorSalesDay)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Bottom 4 Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#0284c7] text-white p-5 rounded-2xl shadow-sm">
              <div className="flex items-center gap-3 mb-3 opacity-100">
                <div className="bg-white/20 p-2 rounded-xl flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]" style={{fontVariationSettings: "'FILL' 1"}}>group</span>
                </div>
                <span className="text-sm font-bold opacity-90">Customer Aktif</span>
              </div>
              <p className="text-display-sm font-bold">{data.customer_metrics?.active_customers || 0}</p>
              <p className="text-label-sm opacity-80 mt-1">{data.customer_metrics?.new_customers || 0} pelanggan baru</p>
            </div>

            <div className="bg-[#8b5cf6] text-white p-5 rounded-2xl shadow-sm">
              <div className="flex items-center gap-3 mb-3 opacity-100">
                <div className="bg-white/20 p-2 rounded-xl flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]" style={{fontVariationSettings: "'FILL' 1"}}>trending_up</span>
                </div>
                <span className="text-sm font-bold opacity-90">Repeat Rate</span>
              </div>
              <p className="text-display-sm font-bold">{data.customer_metrics?.repeat_rate || 0}%</p>
              <p className="text-label-sm opacity-80 mt-1">{data.customer_metrics?.repeat_customers || 0} pelanggan repeat</p>
            </div>

            <div className="bg-[#0f766e] text-white p-5 rounded-2xl shadow-sm">
              <div className="flex items-center gap-3 mb-3 opacity-100">
                <div className="bg-white/20 p-2 rounded-xl flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]" style={{fontVariationSettings: "'FILL' 1"}}>workspace_premium</span>
                </div>
                <span className="text-sm font-bold opacity-90">Member Rev Share</span>
              </div>
              <p className="text-display-sm font-bold">
                {data.summary?.total_revenue > 0 ? ((data.customer_metrics?.total_known_revenue / data.summary.total_revenue) * 100).toFixed(2) : 0}%
              </p>
              <p className="text-label-sm opacity-80 mt-1">{rupiah(data.customer_metrics?.total_known_revenue || 0)}</p>
            </div>

            <div className="bg-[#e11d48] text-white p-5 rounded-2xl shadow-sm">
              <div className="flex items-center gap-3 mb-3 opacity-100">
                <div className="bg-white/20 p-2 rounded-xl flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]" style={{fontVariationSettings: "'FILL' 1"}}>error</span>
                </div>
                <span className="text-sm font-bold opacity-90">Stok Perhatian</span>
              </div>
              <p className="text-display-sm font-bold">{data.stock_coverage?.filter(s => s.status === 'critical' || s.status === 'no_movement').length || 0}</p>
              <p className="text-label-sm opacity-80 mt-1">{Math.max(1, Math.round((new Date(customTo) - new Date(customFrom)) / 86400000) + 1)} hari analisa</p>
            </div>
          </div>

          {/* TABLES SECTION */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
            
            {/* Top Selling Products */}
            <div className="bg-surface p-5 rounded-2xl shadow-sm border border-outline-variant/30">
              <h3 className="font-bold text-title-md mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-green-600">trending_up</span>
                Top Selling Products
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-surface-container text-label-sm uppercase text-on-surface-variant">
                    <tr>
                      <th className="p-3 rounded-l-lg">Produk</th>
                      <th className="p-3 text-right">Terjual</th>
                      <th className="p-3 text-right">Omset</th>
                      <th className="p-3 rounded-r-lg">Margin %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.margin_by_product?.length > 0 ? data.margin_by_product.map((p, i) => (
                      <tr key={i} className="border-b border-outline-variant/10 last:border-0 hover:bg-surface-container-lowest">
                        <td className="p-3 font-medium flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-xs font-bold">{i+1}</div>
                          <span className="truncate max-w-[120px] sm:max-w-full">{p.name}</span>
                        </td>
                        <td className="p-3 text-right">{p.qty}</td>
                        <td className="p-3 text-right">{rupiah(p.revenue)}</td>
                        <td className="p-3"><span className="text-xs font-bold bg-green-50 text-green-700 px-2 py-1 rounded">{p.margin}%</span></td>
                      </tr>
                    )) : <tr><td colSpan="4" className="p-4 text-center opacity-50">Data kosong</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Low Performing Products */}
            <div className="bg-surface p-5 rounded-2xl shadow-sm border border-outline-variant/30">
              <h3 className="font-bold text-title-md mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-red-500">trending_down</span>
                Low Performing Products
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-surface-container text-label-sm uppercase text-on-surface-variant">
                    <tr>
                      <th className="p-3 rounded-l-lg">Produk</th>
                      <th className="p-3 text-right">Terjual</th>
                      <th className="p-3 text-right">Omset</th>
                      <th className="p-3 rounded-r-lg">Margin %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.low_performing_products?.length > 0 ? data.low_performing_products.map((p, i) => (
                      <tr key={i} className="border-b border-outline-variant/10 last:border-0 hover:bg-surface-container-lowest">
                        <td className="p-3 font-medium flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-xs font-bold">{i+1}</div>
                          <span className="truncate max-w-[120px] sm:max-w-full">{p.name}</span>
                        </td>
                        <td className="p-3 text-right">{p.qty}</td>
                        <td className="p-3 text-right">{rupiah(p.revenue)}</td>
                        <td className="p-3"><span className="text-xs font-bold bg-red-50 text-red-700 px-2 py-1 rounded">{p.margin}%</span></td>
                      </tr>
                    )) : <tr><td colSpan="4" className="p-4 text-center opacity-50">Data kosong</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Profit per Kategori */}
            <div className="bg-surface p-5 rounded-2xl shadow-sm border border-outline-variant/30">
              <h3 className="font-bold text-title-md mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-indigo-500">category</span>
                Margin per Kategori
              </h3>
              {data.margin_by_category?.length > 0 ? (
                <div className="flex flex-col sm:flex-row items-center h-full">
                  <div className="h-48 w-full sm:w-1/2">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.margin_by_category}
                          cx="50%" cy="50%" innerRadius={40} outerRadius={70}
                          paddingAngle={2} dataKey="profit" nameKey="category"
                        >
                          {data.margin_by_category.map((entry, index) => {
                            const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6'];
                            return <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />;
                          })}
                        </Pie>
                        <RechartsTooltip formatter={v => rupiah(v)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="w-full sm:w-1/2 p-4 space-y-3 max-h-56 overflow-y-auto">
                    {data.margin_by_category.map((c, i) => {
                      const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6'];
                      return (
                        <div key={i} className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full" style={{backgroundColor: COLORS[i % COLORS.length]}}></span>
                            <span className="text-label-sm font-medium">{c.category}</span>
                          </div>
                          <span className="text-label-sm font-bold text-on-surface-variant">{rupiah(c.profit)}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ) : <p className="text-center opacity-50">Data kosong</p>}
            </div>

            {/* Cashier Performance */}
            <div className="bg-surface p-5 rounded-2xl shadow-sm border border-outline-variant/30">
              <h3 className="font-bold text-title-md mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-purple-600">badge</span>
                Cashier Performance
              </h3>
              <div className="space-y-4 max-h-56 overflow-y-auto pr-2">
                {data.cashier_performance?.length > 0 ? data.cashier_performance.map((c, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-surface-container-low rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                        {c.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-bold text-body-md">{c.name}</p>
                        <p className="text-label-sm text-on-surface-variant">{c.orders} Transaksi</p>
                      </div>
                    </div>
                    <span className="font-bold text-title-sm text-purple-600">{rupiah(c.revenue)}</span>
                  </div>
                )) : <p className="text-center opacity-50">Data kosong</p>}
              </div>
            </div>

            {/* Repeat Customer Metrics */}
            <div className="bg-surface p-5 rounded-2xl shadow-sm border border-outline-variant/30">
              <h3 className="font-bold text-title-md mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-500">stars</span>
                Top Repeat Customers
              </h3>
              <div className="space-y-4 max-h-56 overflow-y-auto pr-2">
                {data.customer_metrics?.top_customers?.length > 0 ? data.customer_metrics.top_customers.map((c, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-surface-container-low rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm">
                        {i+1}
                      </div>
                      <div>
                        <p className="font-bold text-body-md">{c.name}</p>
                        <p className="text-label-sm text-on-surface-variant">{c.orders} Orders</p>
                      </div>
                    </div>
                    <span className="font-bold text-title-sm text-blue-600">{rupiah(c.revenue)}</span>
                  </div>
                )) : <p className="text-center opacity-50">Data kosong</p>}
              </div>
            </div>

            {/* Stock Coverage Analysis */}
            <div className="bg-surface p-5 rounded-2xl shadow-sm border border-outline-variant/30">
              <h3 className="font-bold text-title-md mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-rose-500">health_and_safety</span>
                Stock Coverage Analysis
              </h3>
              <div className="overflow-x-auto max-h-56 overflow-y-auto">
                <table className="w-full text-left">
                  <thead className="bg-surface-container text-label-sm uppercase text-on-surface-variant sticky top-0">
                    <tr>
                      <th className="p-3">Produk</th>
                      <th className="p-3 text-center">Stok</th>
                      <th className="p-3 text-center">Umur</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.stock_coverage?.length > 0 ? data.stock_coverage.map((s, i) => (
                      <tr key={i} className="border-b border-outline-variant/10 last:border-0 hover:bg-surface-container-lowest">
                        <td className="p-3 font-medium"><span className="truncate max-w-[120px] inline-block">{s.name}</span></td>
                        <td className="p-3 text-center">{s.current_stock}</td>
                        <td className="p-3 text-center">{s.coverage_days === 9999 ? '∞' : `${s.coverage_days}h`}</td>
                        <td className="p-3">
                          <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                            s.status === 'critical' ? 'bg-red-100 text-red-700' :
                            s.status === 'low' ? 'bg-orange-100 text-orange-700' :
                            s.status === 'no_movement' ? 'bg-slate-200 text-slate-700' :
                            'bg-green-100 text-green-700'
                          }`}>
                            {s.status === 'no_movement' ? 'Dead' : s.status}
                          </span>
                        </td>
                      </tr>
                    )) : <tr><td colSpan="4" className="p-4 text-center opacity-50">Data kosong</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>
      )}
    </main>
  );
}
