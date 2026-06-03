import { useState, useEffect } from "react";
import api from "../lib/axios";
import { useAuth } from "../context/AuthContext";
import { rupiah } from "../config";
import { AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { useNavigate } from "react-router-dom";
import CustomDropdown from "../components/CustomDropdown";
import { fetchCabangList } from "../services/productService";

function SummaryCard({ title, value, subtext, icon, bgClass, progress }) {
  return (
    <div className={`${bgClass} text-white p-5 rounded-2xl shadow-sm relative overflow-hidden flex flex-col justify-between h-36`}>
      {/* Decorative background circles */}
      <div className="absolute right-0 top-0 -mr-6 -mt-6 w-32 h-32 rounded-full border-4 border-white/10" />
      <div className="absolute right-0 top-0 mr-4 mt-4 w-12 h-12 rounded-full border-2 border-white/20" />
      
      <div className="flex items-center gap-3 mb-3 opacity-100 relative z-10">
        <div className="bg-white/20 p-2 rounded-xl flex items-center justify-center">
          <span className="material-symbols-outlined text-[22px]" style={{fontVariationSettings: "'FILL' 1"}}>{icon}</span>
        </div>
        <span className="text-sm font-bold opacity-90">{title}</span>
      </div>
      
      <div className="relative z-10">
        <p className="text-display-sm font-bold mb-1">{value}</p>
        {progress !== undefined ? (
          <div>
            <div className="w-full bg-white/20 rounded-full h-1.5 mb-1.5 mt-2">
              <div className="bg-white h-1.5 rounded-full" style={{ width: `${Math.min(progress, 100)}%` }} />
            </div>
            <p className="text-label-sm opacity-90">{subtext}</p>
          </div>
        ) : (
          <p className="text-label-sm opacity-90">{subtext}</p>
        )}
      </div>
    </div>
  );
}

function MiniCard({ title, value, icon }) {
  return (
    <div className="bg-surface p-5 rounded-2xl shadow-sm border border-outline-variant/30 flex items-center justify-between">
      <div>
        <p className="text-label-md font-medium text-on-surface-variant mb-1">{title}</p>
        <p className="text-headline-sm font-bold text-on-surface">{value}</p>
      </div>
      <div className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center border border-outline-variant/20">
        <span className="material-symbols-outlined text-on-surface-variant text-[20px]">{icon}</span>
      </div>
    </div>
  );
}

function ListCard({ title, subtitle, icon, children }) {
  return (
    <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 flex flex-col h-full">
      <div className="p-5 border-b border-outline-variant/20 flex items-start gap-3">
        <div className="bg-primary/10 text-primary p-2 rounded-xl flex items-center justify-center">
          <span className="material-symbols-outlined text-[20px]" style={{fontVariationSettings: "'FILL' 1"}}>{icon}</span>
        </div>
        <div>
          <h3 className="font-bold text-on-surface text-title-md">{title}</h3>
          <p className="text-label-sm text-on-surface-variant mt-0.5">{subtitle}</p>
        </div>
      </div>
      <div className="p-2 flex-1">
        {children}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { kasir } = useAuth();
  const navigate = useNavigate();
  const isAdmin = kasir?.role === "admin" || kasir?.role === "pemilik";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // States
  const [cabangList, setCabangList] = useState([]);
  const [filterCabang, setFilterCabang] = useState(isAdmin ? "" : kasir?.cabang_id);
  const [filterKasir, setFilterKasir] = useState("");
  const [filterPelanggan, setFilterPelanggan] = useState("");
  const [filterKategori, setFilterKategori] = useState("");
  
  const [availableFilters, setAvailableFilters] = useState({
    kasir: [],
    pelanggan: [],
    kategori: []
  });

  useEffect(() => {
    if (isAdmin) {
      fetchCabangList().then(res => setCabangList(res || []));
    }
  }, [isAdmin]);
  
  useEffect(() => {
    loadDashboard();
    fetchFilters();
  }, [filterCabang]);

  const fetchFilters = async () => {
    try {
      const res = await api.get('/insights/filters', {
        params: { cabang_id: filterCabang || null }
      });
      setAvailableFilters(res.data);
    } catch (err) {
      console.error("Gagal memuat filter", err);
    }
  };

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get('/dashboard/summary', {
        params: { cabang_id: filterCabang || null }
      });
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-6 min-h-screen flex items-center justify-center bg-background">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </main>
    );
  }

  const progressTarget = data.monthly_target > 0 ? (data.current_month_sales / data.monthly_target) * 100 : 0;

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-6 min-h-screen bg-background animate-in fade-in duration-500">
      
      {/* Header */}
      <section className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[32px]" style={{fontVariationSettings: "'FILL' 1"}}>dashboard</span>
            Dashboard
          </h1>
          <p className="text-body-md text-on-surface-variant mt-1">Ringkasan aktivitas bisnis Anda</p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {isAdmin && cabangList.length > 0 && (
            <div className="flex-1 sm:w-56">
              <CustomDropdown
                placeholder="Semua Cabang"
                options={[{ value: "", label: "Semua Cabang" }, ...cabangList.map(c => ({ value: c.id, label: c.nama }))]}
                value={filterCabang}
                onChange={setFilterCabang}
                className="h-[42px] rounded-xl"
              />
            </div>
          )}
          <button 
            onClick={() => navigate('/kasir')}
            className="bg-primary hover:bg-primary/90 text-on-primary px-4 py-2.5 rounded-xl font-medium flex items-center justify-center gap-2 shadow-sm transition-all text-label-md shrink-0 h-[42px] flex-1 sm:flex-none"
          >
            <span className="material-symbols-outlined text-[18px]">add_shopping_cart</span>
            Transaksi Baru
          </button>
        </div>
      </section>

      {/* Top 4 Colored Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <SummaryCard 
          title="Penjualan Hari Ini" 
          value={rupiah(data.today_sales)} 
          subtext="Total penjualan hari ini" 
          icon="attach_money" 
          bgClass="bg-[#6366f1]" 
        />
        <SummaryCard 
          title="Profit Hari Ini" 
          value={rupiah(data.today_profit)} 
          subtext="Profit bersih hari ini" 
          icon="trending_up" 
          bgClass="bg-[#10b981]" 
        />
        <SummaryCard 
          title="Target Bulan Ini" 
          value={`${progressTarget.toFixed(0)}%`} 
          subtext={`${rupiah(data.current_month_sales)} / ${rupiah(data.monthly_target)}`} 
          icon="track_changes" 
          bgClass="bg-[#4f46e5]" 
          progress={progressTarget}
        />
        <SummaryCard 
          title="Transaksi Hari Ini" 
          value={data.today_transactions} 
          subtext="Transaksi" 
          icon="schedule" 
          bgClass="bg-[#d97706]" 
        />
      </div>

      {/* 4 Mini White Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <MiniCard title="Total Kategori" value={data.totals?.categories || 0} icon="grid_view" />
        <MiniCard title="Total Produk" value={data.totals?.products || 0} icon="package_2" />
        <MiniCard title="Total Transaksi" value={data.totals?.transactions || 0} icon="shopping_bag" />
        <MiniCard title="Total Pelanggan" value={data.totals?.customers || 0} icon="group" />
      </div>

      {/* Chart Tren Pendapatan */}
      <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 p-6 mb-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-primary/10 text-primary p-2 rounded-xl flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]" style={{fontVariationSettings: "'FILL' 1"}}>bar_chart</span>
          </div>
          <div>
            <h3 className="font-bold text-on-surface text-title-md">Tren Pendapatan</h3>
            <p className="text-label-sm text-on-surface-variant mt-0.5">12 data terakhir</p>
          </div>
        </div>
        <div className="h-[280px] w-full">
          {data.revenue_trend?.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenue_trend} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--md-sys-color-primary, #6366f1)" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="var(--md-sys-color-primary, #6366f1)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--md-sys-color-outline-variant, #f1f5f9)" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={val => new Date(val).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}
                  tick={{fontSize: 11, fill: 'var(--md-sys-color-on-surface-variant, #94a3b8)'}} 
                  tickLine={false} 
                  axisLine={{stroke: 'var(--md-sys-color-outline-variant, #e2e8f0)'}} 
                  dy={10}
                />
                <YAxis 
                  tickFormatter={val => `Rp ${(val/1000).toFixed(0)}k`} 
                  tick={{fontSize: 11, fill: 'var(--md-sys-color-on-surface-variant, #94a3b8)'}} 
                  tickLine={false} 
                  axisLine={false} 
                  width={60}
                />
                <RechartsTooltip 
                  formatter={(value) => [rupiah(value), 'Pendapatan']}
                  labelFormatter={l => new Date(l).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}
                  contentStyle={{ borderRadius: '12px', border: '1px solid var(--md-sys-color-outline-variant)', backgroundColor: 'var(--md-sys-color-surface)' }}
                />
                <Area type="monotone" dataKey="total" stroke="var(--md-sys-color-primary, #6366f1)" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-on-surface-variant text-body-md">Belum ada data</div>
          )}
        </div>
      </div>

      {/* Filter Row */}
      <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 p-4 mb-6">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[150px]">
            <label className="text-label-sm font-medium text-on-surface-variant mb-1.5 block">Tanggal Mulai</label>
            <input type="date" className="w-full px-3 py-2 h-[42px] rounded-xl border border-outline-variant bg-surface text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary" />
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="text-label-sm font-medium text-on-surface-variant mb-1.5 block">Tanggal Akhir</label>
            <input type="date" className="w-full px-3 py-2 h-[42px] rounded-xl border border-outline-variant bg-surface text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary" />
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="text-label-sm font-medium text-on-surface-variant mb-1.5 block">Kasir</label>
            <CustomDropdown
              placeholder="Semua kasir"
              options={[{ value: "", label: "Semua kasir" }, ...(availableFilters.kasir || []).map(k => ({ value: k.nama_kasir, label: k.nama_kasir }))]}
              value={filterKasir}
              onChange={setFilterKasir}
              className="h-[42px] rounded-xl"
            />
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="text-label-sm font-medium text-on-surface-variant mb-1.5 block">Pelanggan</label>
            <CustomDropdown
              placeholder="Semua pelanggan"
              options={[{ value: "", label: "Semua pelanggan" }, ...(availableFilters.pelanggan || []).map(p => ({ value: p.id, label: p.nama }))]}
              value={filterPelanggan}
              onChange={setFilterPelanggan}
              className="h-[42px] rounded-xl"
            />
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="text-label-sm font-medium text-on-surface-variant mb-1.5 block">Kategori</label>
            <CustomDropdown
              placeholder="Semua kategori"
              options={[{ value: "", label: "Semua kategori" }, ...(availableFilters.kategori || []).map(k => ({ value: k, label: k }))]}
              value={filterKategori}
              onChange={setFilterKategori}
              className="h-[42px] rounded-xl"
            />
          </div>
          <button className="bg-primary hover:bg-primary/90 text-on-primary px-4 py-2 rounded-xl font-medium text-label-md flex items-center justify-center gap-1.5 transition-colors h-[42px] shrink-0 w-full sm:w-auto">
            <span className="material-symbols-outlined text-[16px]">search</span>
            Terapkan
          </button>
        </div>
      </div>

      {/* Grid Transaksi Terbaru & Stok Menipis */}
      <div className="grid grid-cols-1 mb-6 gap-6">
        <ListCard title="Transaksi Terbaru" subtitle={`${data.recent_transactions?.length || 0} transaksi terakhir`} icon="receipt_long">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-3">
            {data.recent_transactions?.map((t, i) => (
              <div key={i} className="bg-surface-container-lowest rounded-xl p-4 flex items-center justify-between border border-outline-variant/30">
                <div>
                  <p className="font-bold text-label-md text-on-surface">{t.order_number}</p>
                  <p className="text-label-sm text-on-surface-variant mt-1">{new Date(t.created_at).toLocaleDateString('id-ID', {day:'2-digit', month:'short', year:'numeric'})} • {t.nama_pelanggan || t.nama_kasir}</p>
                </div>
                <span className="font-bold text-primary text-label-md">{rupiah(t.total_harga)}</span>
              </div>
            ))}
            {(!data.recent_transactions || data.recent_transactions.length === 0) && (
              <div className="col-span-full py-8 text-center text-on-surface-variant text-body-sm">Belum ada transaksi</div>
            )}
          </div>
        </ListCard>

        <ListCard title="Stok Menipis" subtitle={`Stok < 10`} icon="warning">
          <div className="p-8 text-center">
            {data.low_stock_products?.length > 0 ? (
               <div className="text-left space-y-2">
                 {data.low_stock_products.map((p, i) => (
                    <div key={i} className="flex justify-between items-center bg-surface-container-lowest p-3 rounded-xl border border-outline-variant/30">
                      <span className="text-body-md font-medium text-on-surface">{p.nama_barang}</span>
                      <span className="text-label-sm font-bold text-error bg-error/10 px-2 py-1 rounded-lg">Sisa {p.stok}</span>
                    </div>
                 ))}
               </div>
            ) : (
              <p className="text-body-sm text-on-surface-variant">Semua stok aman</p>
            )}
          </div>
        </ListCard>
      </div>

      {/* Multi-column Grid Lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-6">
        {/* Shift Aktif */}
        <div className="xl:col-span-1">
          <ListCard title="Shift Aktif" subtitle="Pemantauan kasir" icon="account_balance_wallet">
            <div className="p-2 space-y-1">
              {data.active_shifts?.length > 0 ? data.active_shifts.map((s, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-container-lowest border border-transparent transition-colors">
                  <div>
                    <p className="text-label-md font-bold text-on-surface">{s.cashier_name}</p>
                    <p className="text-label-sm text-on-surface-variant">{s.transactions_count} transaksi</p>
                  </div>
                  <span className="text-label-sm font-bold text-primary">{rupiah(s.cash_sales_total)}</span>
                </div>
              )) : (
                <div className="p-6 text-center text-on-surface-variant text-body-sm">Belum ada data</div>
              )}
            </div>
          </ListCard>
        </div>

        {/* Produk Terlaris */}
        <div className="xl:col-span-1">
          <ListCard title="Produk Terlaris" subtitle="Best seller" icon="package_2">
            <div className="p-2 space-y-1">
              {data.top_products?.length > 0 ? data.top_products.map((p, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-container-lowest border border-transparent transition-colors">
                  <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-label-sm font-bold shrink-0">{i+1}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-label-md font-bold text-on-surface truncate">{p.name}</p>
                    <p className="text-label-sm text-on-surface-variant">SKU: -</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-label-md font-bold text-primary">{p.qty}x</p>
                    <p className="text-[10px] text-on-surface-variant uppercase tracking-wide">Terjual</p>
                  </div>
                </div>
              )) : (
                <div className="p-6 text-center text-on-surface-variant text-body-sm">Belum ada data</div>
              )}
            </div>
          </ListCard>
        </div>

        {/* Slow Moving */}
        <div className="xl:col-span-1">
          <ListCard title="Slow Moving" subtitle="Tidak terjual 30 hari" icon="block">
            <div className="p-2 space-y-1">
              {data.slow_moving_products?.length > 0 ? data.slow_moving_products.map((p, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-container-lowest border border-transparent transition-colors">
                  <div className="text-label-sm font-medium text-on-surface-variant w-4">{i+1}</div>
                  <p className="text-label-md font-medium text-on-surface truncate flex-1">{p.name}</p>
                  <span className="text-label-sm font-bold text-error">{p.stock} pcs</span>
                </div>
              )) : (
                <div className="p-6 text-center text-on-surface-variant text-body-sm">Semua laku keras</div>
              )}
            </div>
          </ListCard>
        </div>

        {/* Pelanggan Terbaik */}
        <div className="xl:col-span-1">
          <ListCard title="Pelanggan Terbaik" subtitle="Top spender" icon="group">
            <div className="p-2 space-y-1">
              {data.top_customers?.length > 0 ? data.top_customers.map((p, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-container-lowest border border-transparent transition-colors">
                  <div className="text-label-sm font-medium text-on-surface-variant w-4">{i+1}</div>
                  <p className="text-label-md font-medium text-on-surface truncate flex-1">{p.name}</p>
                  <span className="text-label-sm font-medium text-on-surface-variant">{p.orders}x</span>
                </div>
              )) : (
                <div className="p-6 text-center text-on-surface-variant text-body-sm">Belum ada data</div>
              )}
            </div>
          </ListCard>
        </div>

        {/* Lokasi Terbanyak */}
        <div className="xl:col-span-1">
          <ListCard title="Lokasi Terbanyak" subtitle="Berdasar kelurahan transaksi" icon="location_on">
            <div className="p-2 space-y-1">
              {data.top_locations?.length > 0 ? data.top_locations.map((p, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-container-lowest border border-transparent transition-colors">
                  <p className="text-label-md font-medium text-on-surface truncate">{p.name}</p>
                  <span className="text-label-sm font-medium text-on-surface-variant">{p.orders} trx</span>
                </div>
              )) : (
                <div className="p-6 text-center text-on-surface-variant text-body-sm">Belum ada data</div>
              )}
            </div>
          </ListCard>
        </div>

      </div>

    </main>
  );
}
