import { useState, useEffect, useMemo } from "react";
import api from "../lib/axios";
import CustomDropdown from "../components/CustomDropdown";

const formatRp = (val) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(val || 0);

const formatTanggal = (iso) => {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
};

const durasi = (mulai, selesai) => {
  if (!mulai || !selesai) return "-";
  const diff = Math.floor((new Date(selesai) - new Date(mulai)) / 60000);
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return `${h > 0 ? h + " jam " : ""}${m} menit`;
};

export default function RekaptShiftPage() {
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedShift, setSelectedShift] = useState(null);
  
  const [search, setSearch] = useState("");
  const [filterMulai, setFilterMulai] = useState("");
  const [filterSelesai, setFilterSelesai] = useState("");
  const [filterKasir, setFilterKasir] = useState("");

  useEffect(() => {
    fetchShifts();
  }, []);

  const fetchShifts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/shift");
      setShifts(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const listKasir = useMemo(() => {
    return [...new Set(shifts.map(s => s.nama_kasir))].filter(Boolean);
  }, [shifts]);

  const filtered = useMemo(() => {
    return shifts.filter(s => {
      const matchSearch = s.nama_kasir?.toLowerCase().includes(search.toLowerCase()) ||
                          s.nama_cabang?.toLowerCase().includes(search.toLowerCase());
      const matchKasir = filterKasir ? s.nama_kasir === filterKasir : true;
      
      let matchDate = true;
      if (filterMulai) {
        const sDate = new Date(s.shift_mulai).toISOString().split("T")[0];
        if (sDate < filterMulai) matchDate = false;
      }
      if (filterSelesai) {
        const sDate = new Date(s.shift_mulai).toISOString().split("T")[0];
        if (sDate > filterSelesai) matchDate = false;
      }

      return matchSearch && matchKasir && matchDate;
    });
  }, [shifts, search, filterKasir, filterMulai, filterSelesai]);

  const totalShift = filtered.length;
  const totalPenjualanFiltered = filtered.reduce((acc, curr) => acc + (Number(curr.total_penjualan) || 0), 0);
  const totalSelisihFiltered = filtered.reduce((acc, curr) => acc + (Number(curr.total_selisih) || 0), 0);

  const selisihColor = (val) => {
    if (!val || val === 0) return "text-on-surface";
    return val > 0 ? "text-green-600" : "text-error";
  };

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-gutter md:px-margin-page min-h-[100dvh] animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Header Ala Riwayat */}
      <section className="mb-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-primary p-6 md:p-8 rounded-2xl shadow-sm relative overflow-hidden">
          {/* Aksen background dekoratif */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>

          <div className="relative z-10">
            <h2 className="text-display-sm text-on-primary font-bold flex items-center gap-3 tracking-tight">
              <span className="material-symbols-outlined text-on-primary text-[40px]" style={{ fontVariationSettings: "'FILL' 1" }}>assignment_turned_in</span>
              Rekap Shift
            </h2>
            <p className="text-body-lg text-on-primary/80 mt-2 max-w-2xl leading-relaxed">
              Pantau seluruh riwayat shift kasir dan rekapitulasi penjualan per shift secara langsung.
            </p>
          </div>
          <button
            onClick={fetchShifts}
            className="relative z-10 h-12 px-6 bg-white/20 hover:bg-white/30 text-white rounded-xl flex items-center gap-2 text-label-lg font-bold backdrop-blur-sm transition-all shadow-sm"
          >
            <span className="material-symbols-outlined text-[20px]">refresh</span>
            Refresh Data
          </button>
        </div>
      </section>

      {/* Stats cards ala Riwayat */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-gutter mb-lg">
        {[
          { label: "Jumlah Shift", value: totalShift, icon: "assignment_turned_in", color: "text-primary" },
          { label: "Total Penjualan", value: formatRp(totalPenjualanFiltered), icon: "payments", color: "text-secondary" },
          { label: "Total Selisih Kas", value: formatRp(totalSelisihFiltered), icon: "account_balance_wallet", color: selisihColor(totalSelisihFiltered).replace('text-on-surface', 'text-on-surface-variant') },
        ].map((s, i) => (
          <div key={i} className="bg-surface p-gutter rounded-2xl shadow-sm border border-outline-variant/30 hover:shadow-md hover:-translate-y-1 hover:border-primary/30 transition-all duration-300">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-surface-container-high mb-sm ${s.color}`}>
              <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
            </div>
            <p className={`text-headline-md font-bold ${s.color === 'text-error' || s.color === 'text-green-600' ? s.color : 'text-on-surface'}`}>{s.value}</p>
            <p className="text-label-md text-on-surface-variant">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col gap-sm mb-md">
        <div className="flex flex-col md:flex-row gap-sm items-stretch">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-outline pointer-events-none z-10">search</span>
            <input
              type="text" value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama kasir atau cabang..."
              className="h-14 w-full pl-12 pr-md rounded-xl border border-outline-variant/30 bg-surface text-body-md focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary text-on-surface shadow-sm transition-all relative z-0 hover:bg-surface-container-lowest"
            />
          </div>
          
          <div className="flex flex-col sm:flex-row gap-sm flex-wrap md:flex-nowrap">
            <div className="relative z-[15] flex-1 sm:flex-none sm:min-w-[200px]">
                <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider mb-1 block">Filter Kasir</span>
                <CustomDropdown
                  placeholder="Semua Kasir"
                  options={[
                    { value: "", label: "Semua Kasir" },
                    ...listKasir.map(k => ({ value: k, label: k }))
                  ]}
                  value={filterKasir}
                  onChange={(val) => setFilterKasir(val)}
                />
            </div>
            
            <div className="relative flex-1 sm:flex-none sm:min-w-[150px]">
              <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider mb-1 block">Dari Tanggal</span>
              <input
                type="date" value={filterMulai} onChange={(e) => setFilterMulai(e.target.value)}
                className="h-14 w-full px-4 rounded-xl border border-outline-variant/30 bg-surface text-body-md focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary text-on-surface shadow-sm transition-all hover:bg-surface-container-lowest"
              />
            </div>
            <div className="relative flex-1 sm:flex-none sm:min-w-[150px]">
              <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider mb-1 block">Sampai Tanggal</span>
              <input
                type="date" value={filterSelesai} onChange={(e) => setFilterSelesai(e.target.value)}
                className="h-14 w-full px-4 rounded-xl border border-outline-variant/30 bg-surface text-body-md focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary text-on-surface shadow-sm transition-all hover:bg-surface-container-lowest"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Table / List */}
      {loading ? (
        <div className="flex items-center justify-center h-48 text-on-surface-variant bg-surface rounded-2xl shadow-sm border border-outline-variant/30">
          <span className="material-symbols-outlined animate-spin text-primary mr-2">progress_activity</span>
          Memuat data shift...
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-on-surface-variant bg-surface rounded-2xl shadow-sm border border-outline-variant/30">
          <span className="material-symbols-outlined text-5xl block mb-3 opacity-30">receipt_long</span>
          <p>Belum ada data rekap shift.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((shift) => (
            <div
              key={shift.id}
              className="bg-surface rounded-2xl border border-outline-variant/30 shadow-sm overflow-hidden hover:shadow-md transition-all duration-300"
            >
              {/* Header Row */}
              <div
                className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 p-5 cursor-pointer hover:bg-surface-container-lowest transition-colors"
                onClick={() => setSelectedShift(selectedShift?.id === shift.id ? null : shift)}
              >
                {/* Info Kasir */}
                <div className="flex items-center gap-4 flex-1 min-w-[200px]">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[24px]">badge</span>
                  </div>
                  <div>
                    <p className="text-title-md font-bold text-on-surface">{shift.nama_kasir}</p>
                    <p className="text-label-md text-on-surface-variant flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">store</span>
                      {shift.nama_cabang || "Tanpa Cabang"}
                    </p>
                  </div>
                </div>

                {/* Kolom Info Shift (Responsive: w-full justify-between di HP, fixed width di Desktop) */}
                <div className="flex items-center justify-between xl:justify-end gap-4 xl:gap-8 w-full xl:w-auto border-t xl:border-t-0 border-outline-variant/20 pt-4 xl:pt-0">
                  <div className="hidden sm:block xl:w-[130px]">
                    <p className="text-[10px] text-on-surface-variant uppercase tracking-widest font-bold mb-1">Mulai</p>
                    <p className="text-label-sm font-medium text-on-surface">{formatTanggal(shift.shift_mulai)}</p>
                  </div>
                  <div className="hidden sm:block xl:w-[130px]">
                    <p className="text-[10px] text-on-surface-variant uppercase tracking-widest font-bold mb-1">Selesai</p>
                    <p className="text-label-sm font-medium text-on-surface">{shift.shift_selesai ? formatTanggal(shift.shift_selesai) : <span className="text-primary font-bold">Sedang Aktif</span>}</p>
                  </div>
                  <div className="text-left xl:text-right xl:w-[120px]">
                    <p className="text-[10px] text-on-surface-variant uppercase tracking-widest font-bold mb-1">Total Penjualan</p>
                    <p className="text-label-lg font-bold text-primary">{formatRp(shift.total_penjualan)}</p>
                  </div>
                  <div className="flex items-center justify-end gap-3 shrink-0 xl:w-[100px]">
                    <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider ${shift.shift_selesai ? "bg-surface-variant text-on-surface-variant" : "bg-green-100 text-green-700"}`}>
                      {shift.shift_selesai ? "Selesai" : "Aktif"}
                    </span>
                    <span className="material-symbols-outlined text-on-surface-variant transition-transform duration-300 text-[24px]" style={{ transform: selectedShift?.id === shift.id ? "rotate(180deg)" : "rotate(0deg)" }}>
                      expand_more
                    </span>
                  </div>
                </div>
              </div>

              {/* Expanded Detail */}
              {selectedShift?.id === shift.id && (
                <div className="border-t border-outline-variant/30 p-5 bg-surface-container-lowest animate-in fade-in slide-in-from-top-4 duration-300">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                    <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/30 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-surface-container-high text-on-surface flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[20px]">point_of_sale</span>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase tracking-widest font-bold mb-0.5">Total Transaksi</p>
                        <p className="text-title-md font-bold text-on-surface">{shift.total_transaksi ?? 0}</p>
                      </div>
                    </div>
                    <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/30 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-surface-container-high text-on-surface flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[20px]">savings</span>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase tracking-widest font-bold mb-0.5">Modal Awal</p>
                        <p className="text-title-md font-bold text-on-surface">{formatRp(shift.modal_awal)}</p>
                      </div>
                    </div>
                    <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/30 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-surface-container-high text-on-surface flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[20px]">schedule</span>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase tracking-widest font-bold mb-0.5">Durasi Shift</p>
                        <p className="text-title-md font-bold text-on-surface">{durasi(shift.shift_mulai, shift.shift_selesai)}</p>
                      </div>
                    </div>
                    <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/30 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-surface-container-high text-on-surface flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[20px]">account_balance_wallet</span>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase tracking-widest font-bold mb-0.5">Total Selisih</p>
                        <p className={`text-title-md font-bold ${selisihColor(shift.total_selisih)}`}>{formatRp(shift.total_selisih)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Breakdown per metode */}
                  <h4 className="text-title-sm font-bold text-on-surface mb-3 flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[20px]">analytics</span>
                    Rincian Pendapatan
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* Tunai */}
                    <div className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/30 shadow-sm hover:border-primary/30 transition-colors">
                      <div className="flex items-center gap-2 mb-4 pb-2 border-b border-outline-variant/20">
                        <span className="material-symbols-outlined text-primary bg-primary/10 p-1.5 rounded-lg" style={{ fontVariationSettings: "'FILL' 1" }}>payments</span>
                        <p className="text-label-lg font-bold text-on-surface">Tunai</p>
                      </div>
                      <div className="space-y-2 text-label-md">
                        <div className="flex justify-between"><span className="text-on-surface-variant">Jumlah Transaksi</span><span className="font-bold text-on-surface">{shift.tunai_count ?? 0}</span></div>
                        <div className="flex justify-between"><span className="text-on-surface-variant">Total Sistem</span><span className="font-bold text-on-surface">{formatRp(shift.tunai_total)}</span></div>
                        <div className="flex justify-between"><span className="text-on-surface-variant">Fisik</span><span className="font-bold text-on-surface">{formatRp(shift.tunai_fisik)}</span></div>
                        <div className="flex justify-between border-t border-outline-variant/20 pt-2 mt-2">
                          <span className="text-on-surface-variant font-bold">Selisih</span>
                          <span className={`font-bold ${selisihColor(shift.tunai_selisih)} bg-surface-container px-2 py-0.5 rounded`}>{formatRp(shift.tunai_selisih)}</span>
                        </div>
                      </div>
                    </div>

                    {/* QRIS Manual */}
                    <div className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/30 shadow-sm hover:border-primary/30 transition-colors">
                      <div className="flex items-center gap-2 mb-4 pb-2 border-b border-outline-variant/20">
                        <span className="material-symbols-outlined text-primary bg-primary/10 p-1.5 rounded-lg" style={{ fontVariationSettings: "'FILL' 1" }}>qr_code_scanner</span>
                        <p className="text-label-lg font-bold text-on-surface">QRIS Manual</p>
                      </div>
                      <div className="space-y-2 text-label-md">
                        <div className="flex justify-between"><span className="text-on-surface-variant">Jumlah Transaksi</span><span className="font-bold text-on-surface">{shift.qr_count ?? 0}</span></div>
                        <div className="flex justify-between"><span className="text-on-surface-variant">Total Sistem</span><span className="font-bold text-on-surface">{formatRp(shift.qr_total)}</span></div>
                        <div className="flex justify-between"><span className="text-on-surface-variant">Fisik</span><span className="font-bold text-on-surface">{formatRp(shift.qr_fisik)}</span></div>
                        <div className="flex justify-between border-t border-outline-variant/20 pt-2 mt-2">
                          <span className="text-on-surface-variant font-bold">Selisih</span>
                          <span className={`font-bold ${selisihColor(shift.qr_selisih)} bg-surface-container px-2 py-0.5 rounded`}>{formatRp(shift.qr_selisih)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Midtrans */}
                    <div className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/30 shadow-sm hover:border-primary/30 transition-colors">
                      <div className="flex items-center gap-2 mb-4 pb-2 border-b border-outline-variant/20">
                        <span className="material-symbols-outlined text-primary bg-primary/10 p-1.5 rounded-lg" style={{ fontVariationSettings: "'FILL' 1" }}>credit_card</span>
                        <p className="text-label-lg font-bold text-on-surface">Midtrans</p>
                      </div>
                      <div className="space-y-2 text-label-md">
                        <div className="flex justify-between"><span className="text-on-surface-variant">Jumlah Transaksi</span><span className="font-bold text-on-surface">{shift.midtrans_count ?? 0}</span></div>
                        <div className="flex justify-between"><span className="text-on-surface-variant">Total Sistem</span><span className="font-bold text-on-surface">{formatRp(shift.midtrans_total)}</span></div>
                        <div className="flex justify-between"><span className="text-on-surface-variant">Fisik</span><span className="font-bold text-on-surface">{formatRp(shift.midtrans_fisik)}</span></div>
                        <div className="flex justify-between border-t border-outline-variant/20 pt-2 mt-2">
                          <span className="text-on-surface-variant font-bold">Selisih</span>
                          <span className={`font-bold ${selisihColor(shift.midtrans_selisih)} bg-surface-container px-2 py-0.5 rounded`}>{formatRp(shift.midtrans_selisih)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Transfer */}
                    <div className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/30 shadow-sm hover:border-primary/30 transition-colors">
                      <div className="flex items-center gap-2 mb-4 pb-2 border-b border-outline-variant/20">
                        <span className="material-symbols-outlined text-primary bg-primary/10 p-1.5 rounded-lg" style={{ fontVariationSettings: "'FILL' 1" }}>account_balance</span>
                        <p className="text-label-lg font-bold text-on-surface">Transfer</p>
                      </div>
                      <div className="space-y-2 text-label-md">
                        <div className="flex justify-between"><span className="text-on-surface-variant">Jumlah Transaksi</span><span className="font-bold text-on-surface">{shift.transfer_count ?? 0}</span></div>
                        <div className="flex justify-between"><span className="text-on-surface-variant">Total Sistem</span><span className="font-bold text-on-surface">{formatRp(shift.transfer_total)}</span></div>
                        <div className="flex justify-between"><span className="text-on-surface-variant text-transparent select-none">Fisik</span><span className="font-bold text-transparent select-none">-</span></div>
                        <div className="flex justify-between border-t border-outline-variant/20 pt-2 mt-2">
                          <span className="text-on-surface-variant font-bold">Selisih</span>
                          <span className="font-bold text-on-surface bg-surface-container px-2 py-0.5 rounded">-</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Catatan */}
                  {(shift.catatan || shift.catatan_awal) && (
                    <div className="mt-5 p-4 bg-surface rounded-xl border border-outline-variant/30 flex flex-col sm:flex-row gap-4">
                      {shift.catatan_awal && (
                        <div className="flex-1">
                          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold mb-1 flex items-center gap-1"><span className="material-symbols-outlined text-[14px]">edit_note</span> Catatan Awal Shift</p>
                          <p className="text-sm text-on-surface leading-relaxed">{shift.catatan_awal}</p>
                        </div>
                      )}
                      {shift.catatan && (
                        <div className="flex-1">
                          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold mb-1 flex items-center gap-1"><span className="material-symbols-outlined text-[14px]">edit_document</span> Catatan Tutup Shift</p>
                          <p className="text-sm text-on-surface leading-relaxed">{shift.catatan}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
