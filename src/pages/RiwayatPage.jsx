import { useState, useEffect, useMemo } from "react";
import api from "../lib/axios";
import { rupiah } from "../config";
import { useAuth } from "../context/AuthContext";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import AlertModal from "../components/AlertModal";
import LoadingDots from "../components/LoadingDots";
import CustomDropdown from "../components/CustomDropdown";

// Format payment type dari Midtrans jadi user-friendly
function formatPaymentType(type) {
  if (!type) return "Midtrans";

  const typeMap = {
    'qris': 'QRIS',
    'gopay': 'GoPay',
    'shopeepay': 'ShopeePay',
    'bank_transfer': 'Transfer Bank',
    'bca_va': 'BCA Virtual Account',
    'bni_va': 'BNI Virtual Account',
    'bri_va': 'BRI Virtual Account',
    'permata_va': 'Permata Virtual Account',
    'echannel': 'Mandiri Bill Payment',
    'cstore': 'Convenience Store',
    'akulaku': 'Akulaku',
    'kredivo': 'Kredivo',
  };

  return typeMap[type.toLowerCase()] || type.toUpperCase();
}

const METODE_CONFIG = {
  tunai: {
    label: "Tunai",
    icon: "payments",
    color: "text-on-surface",
    bgColor: "bg-surface-container"
  },
  midtrans: {
    label: "Midtrans",
    icon: "credit_card",
    color: "text-primary",
    bgColor: "bg-primary-container/20"
  },
  qris_manual: {
    label: "QRIS",
    icon: "qr_code_2",
    color: "text-primary",
    bgColor: "bg-primary-container/20"
  },
  qr: {
    label: "Midtrans",
    icon: "credit_card",
    color: "text-primary",
    bgColor: "bg-primary-container/20"
  },
  Tempo: {
    label: "Tempo",
    icon: "schedule",
    color: "text-orange-600",
    bgColor: "bg-orange-100"
  },
  pending: {
    label: "Pending",
    icon: "hourglass_empty",
    color: "text-on-surface-variant",
    bgColor: "bg-surface-container"
  },
  transfer: {
    label: "Transfer",
    icon: "account_balance",
    color: "text-on-surface",
    bgColor: "bg-surface-container"
  }
};

export default function RiwayatPage() {
  const { kasir } = useAuth();
  const isAdmin = kasir?.role === "admin";

  const [transaksi, setTransaksi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [filterMetode, setFilter] = useState("semua");
  const [filterUrutan, setFilterUrutan] = useState("terbaru"); // terbaru, terlama, terbesar, terkecil
  const [cabangList, setCabangList] = useState([]);
  const [filterCabang, setFilterCabang] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [alertModal, setAlertModal] = useState({ isOpen: false, title: "", message: "", type: "info" });
  const [printData, setPrintData] = useState(null);
  const [namaTokoGlobal, setNamaTokoGlobal] = useState("Toko Senin");

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchDebounced(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    async function loadCabang() {
      if (isAdmin) {
        import("../services/productService").then(async ({ fetchCabangList }) => {
          try {
            const data = await fetchCabangList();
            setCabangList(data || []);
          } catch (e) {
            console.error(e);
          }
        });
      }
    }
    async function loadPengaturanGlobal() {
      import("../services/productService").then(async ({ fetchPengaturan }) => {
        const p = await fetchPengaturan();
        if (p) setNamaTokoGlobal(p.nama_toko || "Toko Senin");
      });
    }
    loadCabang();
    loadPengaturanGlobal();
  }, [isAdmin]);

  const handlePrintReceipt = (t) => {
    setPrintData(t);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const openWhatsApp = (t) => {
    if (!t.pelanggan?.no_hp) {
       setAlertModal({ isOpen: true, title: "Info", message: "Transaksi ini tidak memiliki nomor HP pelanggan yang tersimpan.", type: "error" });
       return;
    }
    const invoiceLink = `${window.location.origin}/invoice/${t.order_number}`;
    const message = `Halo ${t.pelanggan.nama},\n\nTerima kasih telah berbelanja di *${namaTokoGlobal}*.\n\nBerikut adalah link nota digital / tagihan Anda:\n${invoiceLink}\n\nSemoga harimu menyenangkan!`;
    const url = `https://wa.me/${t.pelanggan.no_hp.replace(/^0/, '62')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.append("limit", "500");

        if (!isAdmin && kasir?.cabang_id) {
          params.append("cabang_id", kasir.cabang_id);
        } else if (isAdmin && filterCabang) {
          params.append("cabang_id", filterCabang);
        }

        const response = await api.get(`/transactions?${params.toString()}`);
        setTransaksi(response.data || []);
      } catch (err) {
        setError(err.response?.data?.message || err.message);
      }
      setLoading(false);
    }
    load();
  }, [filterCabang, isAdmin, kasir?.cabang_id]);

  // Memoize filtered dan sorted data untuk menghindari re-compute setiap render
  const filtered = useMemo(() => {
    return transaksi.filter((t) => {
      const matchSearch = !searchDebounced ||
        t.nama_barang?.toLowerCase().includes(searchDebounced.toLowerCase()) ||
        String(t.order_number).includes(searchDebounced);
      const matchMetode = filterMetode === "semua" ||
        (filterMetode === "qris"
          ? ["midtrans", "qris_manual", "qr", "qris"].includes(t.metode_pembayaran)
          : t.metode_pembayaran === filterMetode);
      return matchSearch && matchMetode;
    });
  }, [transaksi, searchDebounced, filterMetode]);

  // Memoize sorted data
  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      switch (filterUrutan) {
        case "terbaru":
          return new Date(b.created_at) - new Date(a.created_at);
        case "terlama":
          return new Date(a.created_at) - new Date(b.created_at);
        case "terbesar":
          return Number(b.total_harga) - Number(a.total_harga);
        case "terkecil":
          return Number(a.total_harga) - Number(b.total_harga);
        default:
          return 0;
      }
    });
  }, [filtered, filterUrutan]);

  // Memoize totalHariIni
  const totalHariIni = useMemo(() => {
    return transaksi
      .filter((t) => new Date(t.created_at).toDateString() === new Date().toDateString())
      .reduce((acc, t) => acc + Number(t.total_harga || 0), 0);
  }, [transaksi]);

  const handleDownloadExcel = async () => {
    try {
      setDownloading(true);

      // Load ExcelJS from local server to bypass internet restrictions
      const ExcelJS = await new Promise((resolve, reject) => {
        if (window.ExcelJS) return resolve(window.ExcelJS);
        const script = document.createElement("script");
        script.src = "/exceljs.min.js"; // Local file
        script.onload = () => resolve(window.ExcelJS);
        script.onerror = () => reject(new Error("Gagal memuat modul pewarnaan lokal. Pastikan file exceljs.min.js ada di folder public."));
        document.head.appendChild(script);
      });

      let totalPendapatan = 0;
      let totalTunai = 0;
      let totalQris = 0;
      let totalTransfer = 0;

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Riwayat Transaksi');

      // Add Headers
      worksheet.mergeCells('A1:F1');
      const titleCell = worksheet.getCell('A1');
      titleCell.value = `LAPORAN RIWAYAT TRANSAKSI - ${namaTokoGlobal.toUpperCase()}`;
      titleCell.font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FF2E7D32' } };
      titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
      titleCell.border = { bottom: { style: 'medium', color: { argb: 'FF2E7D32' } } };

      // Define columns
      worksheet.columns = [
        { key: 'orderId', width: 20 },
        { key: 'waktu', width: 25 },
        { key: 'metode', width: 20 },
        { key: 'kasir', width: 20 },
        { key: 'items', width: 45 },
        { key: 'total', width: 20 }
      ];

      // Header Row (Row 2)
      const headerRow = worksheet.getRow(2);
      headerRow.values = ['Order ID', 'Waktu Transaksi', 'Metode Pembayaran', 'Nama Kasir', 'Rincian Pesanan', 'Pendapatan'];
      headerRow.eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2E7D32' } };
        cell.font = { color: { argb: 'FFFFFFFF' }, bold: true };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
      });

      // Data Rows
      let currentRow = 3;
      sorted.forEach((t) => {
        const barang = t.items && Array.isArray(t.items) && t.items.length > 0
          ? t.items.map(item => `${item.nama || item.nama_barang || item.name || "?"} (x${item.qty})`).join(", ")
          : (t.nama_barang || "-");

        const total = Number(t.total_harga || 0);
        totalPendapatan += total;

        const type = t.metode_pembayaran;
        if (!type || type === "tunai") {
          totalTunai += total;
        } else if (type === "transfer") {
          totalTransfer += total;
        } else {
          totalQris += total;
        }

        const waktu = new Date(t.created_at).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
        const metode = formatPaymentType(t.metode_pembayaran);

        const row = worksheet.addRow({
          orderId: t.order_number || "-",
          waktu: waktu,
          metode: metode,
          kasir: t.nama_kasir || "-",
          items: barang,
          total: total
        });

        row.eachCell((cell, colNumber) => {
          cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
          if (colNumber === 1 || colNumber === 3) cell.alignment = { horizontal: 'center' };
          if (colNumber === 6) {
            cell.numFmt = '#,##0';
            cell.alignment = { horizontal: 'right' };
          }
        });
        currentRow++;
      });

      // Apply Table Filter
      if (currentRow > 3) {
        worksheet.autoFilter = `A2:F${currentRow - 1}`;
      }

      // Summary Section
      currentRow += 1; // Empty row

      const addSummaryRow = (label, value, isBold, bgColor, textColor) => {
        worksheet.mergeCells(`A${currentRow}:E${currentRow}`);
        const labelCell = worksheet.getCell(`A${currentRow}`);
        labelCell.value = label;
        labelCell.alignment = { horizontal: 'right' };

        const valueCell = worksheet.getCell(`F${currentRow}`);
        valueCell.value = value;
        valueCell.numFmt = '#,##0';
        valueCell.alignment = { horizontal: 'right' };

        [labelCell, valueCell].forEach(cell => {
          cell.font = { bold: isBold, color: { argb: textColor } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };
          cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        });
        currentRow++;
      };

      addSummaryRow('TOTAL TRANSAKSI TUNAI', totalTunai, true, 'FFF5F5F5', 'FF000000');
      addSummaryRow('TOTAL TRANSAKSI QRIS / MIDTRANS', totalQris, true, 'FFF5F5F5', 'FF000000');
      addSummaryRow('TOTAL TRANSAKSI TRANSFER BANK', totalTransfer, true, 'FFF5F5F5', 'FF000000');
      addSummaryRow('TOTAL KESELURUHAN PENDAPATAN', totalPendapatan, true, 'FFE8F5E9', 'FF1B5E20');

      // Generate Buffer and Save natively as strict .xlsx
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Laporan_Keuangan_Profesional_${new Date().getTime()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

    } catch (err) {
      setAlertModal({
        isOpen: true, title: "Gagal Export Excel", message: err.message, type: "error"
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadPDF = () => {
    try {
      setDownloading(true);
      const doc = new jsPDF();

      // Header Text
      doc.setFontSize(18);
      doc.setTextColor(33, 33, 33);
      doc.text("Laporan Riwayat Transaksi", 14, 22);

      doc.setFontSize(10);
      doc.setTextColor(97, 97, 97);
      doc.text(`Toko: ${namaTokoGlobal}`, 14, 30);
      doc.text(`Dicetak pada: ${new Date().toLocaleString("id-ID")}`, 14, 36);

      const tableColumn = ["Order ID", "Waktu", "Total", "Metode", "Kasir", "Items"];
      const tableRows = [];
      let totalPendapatanPDF = 0;
      let totalTunaiPDF = 0;
      let totalQrisPDF = 0;
      let totalTransferPDF = 0;

      sorted.forEach(t => {
        const barang = t.items && Array.isArray(t.items) && t.items.length > 0
          ? t.items.map(item => `${item.nama || item.nama_barang || item.name || "?"} (x${item.qty})`).join(", ")
          : (t.nama_barang || "-");

        const waktu = new Date(t.created_at).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
        const metode = formatPaymentType(t.metode_pembayaran);
        const total = Number(t.total_harga || 0);

        totalPendapatanPDF += total;
        const type = t.metode_pembayaran;
        if (!type || type === "tunai") {
          totalTunaiPDF += total;
        } else if (type === "transfer") {
          totalTransferPDF += total;
        } else {
          totalQrisPDF += total;
        }

        tableRows.push([
          t.order_number || "-",
          waktu,
          rupiah(total),
          metode,
          t.nama_kasir || "-",
          barang
        ]);
      });

      // Tambahkan baris pemisah
      tableRows.push(["", "", "", "", "", ""]);

      // Breakdown metode pembayaran di PDF
      tableRows.push([{ content: "RINGKASAN PEMBAYARAN", colSpan: 6, styles: { fontStyle: 'bold', fillColor: [240, 240, 240], textColor: [0, 0, 0] } }]);
      tableRows.push([{ content: "Total Tunai", colSpan: 2, styles: { halign: 'right' } }, { content: rupiah(totalTunaiPDF), styles: { fontStyle: 'bold' } }, "", "", ""]);
      tableRows.push([{ content: "Total QRIS/Midtrans", colSpan: 2, styles: { halign: 'right' } }, { content: rupiah(totalQrisPDF), styles: { fontStyle: 'bold' } }, "", "", ""]);
      tableRows.push([{ content: "Total Transfer Bank", colSpan: 2, styles: { halign: 'right' } }, { content: rupiah(totalTransferPDF), styles: { fontStyle: 'bold' } }, "", "", ""]);

      // Tambahkan baris total keseluruhan di PDF
      tableRows.push([
        { content: "TOTAL KESELURUHAN", colSpan: 2, styles: { halign: 'right', fontStyle: 'bold', fillColor: [220, 237, 200], textColor: [0, 0, 0] } },
        { content: rupiah(totalPendapatanPDF), styles: { fontStyle: 'bold', fillColor: [220, 237, 200], textColor: [0, 0, 0] } },
        { content: "", colSpan: 3, styles: { fillColor: [220, 237, 200] } }
      ]);

      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 45,
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [46, 125, 50], textColor: [255, 255, 255], fontStyle: 'bold' },
        columnStyles: {
          0: { cellWidth: 25 },
          1: { cellWidth: 30 },
          2: { cellWidth: 25 },
          3: { cellWidth: 25 },
          4: { cellWidth: 25 },
          5: { cellWidth: 'auto' }
        },
        didDrawPage: function (data) {
          // Footer
          var str = "Managed by tokosenin.com";
          doc.setFontSize(8);
          doc.setTextColor(150, 150, 150);

          // Posisi footer di tengah bawah
          var pageSize = doc.internal.pageSize;
          var pageHeight = pageSize.height ? pageSize.height : pageSize.getHeight();
          doc.text(str, data.settings.margin.left, pageHeight - 10);
        }
      });

      doc.save(`Riwayat_Transaksi_${new Date().getTime()}.pdf`);
    } catch (err) {
      setAlertModal({
        isOpen: true, title: "Gagal Export PDF", message: err.message, type: "error"
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-gutter md:px-margin-page min-h-[100dvh] print:p-0 print:m-0 print:bg-white animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="print:hidden">
        {/* Header */}
        <section className="mb-lg">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-primary p-6 md:p-8 rounded-2xl shadow-sm relative overflow-hidden">
            {/* Aksen background dekoratif */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>

            <div className="relative z-10">
              <h2 className="text-display-sm text-on-primary font-bold flex items-center gap-3 tracking-tight">
                <span className="material-symbols-outlined text-on-primary text-[40px]" style={{ fontVariationSettings: "'FILL' 1" }}>history</span>
                Riwayat Transaksi
              </h2>
              <p className="text-body-lg text-on-primary/80 mt-2 max-w-2xl leading-relaxed">
                Pantau seluruh riwayat dan rekapitulasi penjualan secara langsung dengan navigasi cerdas.
              </p>
            </div>
          </div>
        </section>

        {/* Stats cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter mb-lg">
          {[
            { label: "Total Transaksi", value: transaksi.length, icon: "receipt_long", color: "text-primary" },
            { label: "Pendapatan Hari Ini", value: rupiah(totalHariIni), icon: "payments", color: "text-secondary" },
            { label: "Transaksi Tunai", value: transaksi.filter(t => t.metode_pembayaran === "tunai").length, icon: "money", color: "text-tertiary" },
            { label: "Transfer / QRIS", value: transaksi.filter(t => t.metode_pembayaran !== "tunai").length, icon: "account_balance", color: "text-on-surface-variant" },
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

        {/* Filter & Search */}
        <div className="flex flex-col gap-sm mb-md">
          {/* Filter Pills */}
          <div className="flex flex-wrap gap-sm">
            {[
              { id: "semua", label: "Semua", icon: "filter_list" },
              { id: "tunai", label: "Tunai", icon: "payments" },
              { id: "qris", label: "QRIS / Midtrans", icon: "credit_card" },
              { id: "transfer", label: "Transfer", icon: "account_balance" },
            ].map((m) => {
              const active = filterMetode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setFilter(m.id)}
                  className={`flex items-center gap-xs px-md py-sm rounded-lg text-label-md font-medium transition-all duration-300 ${active
                      ? "bg-primary text-on-primary shadow-md scale-105"
                      : "bg-surface text-on-surface-variant border border-outline-variant/30 hover:bg-surface-container-high hover:text-on-surface"
                    }`}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: "18px", fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}>
                    {m.icon}
                  </span>
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Search, Urutan & Cabang Filter */}
          <div className="flex flex-col md:flex-row gap-sm items-stretch">
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-outline pointer-events-none z-10">search</span>
              <input
                type="text" value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama barang atau nomor order..."
                className="h-14 w-full pl-12 pr-md rounded-xl border border-outline-variant/30 bg-surface text-body-md focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary text-on-surface shadow-sm transition-all relative z-0 hover:bg-surface-container-lowest"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-sm flex-wrap md:flex-nowrap">
              {/* Custom Dropdown Urutan */}
              <div className="relative z-[15] flex-1 sm:flex-none sm:min-w-[180px]">
                <CustomDropdown
                  placeholder="Urutkan"
                  options={[
                    { value: "terbaru", label: "Terbaru" },
                    { value: "terlama", label: "Terlama" },
                    { value: "terbesar", label: "Nilai Terbesar" },
                    { value: "terkecil", label: "Nilai Terkecil" }
                  ]}
                  value={filterUrutan}
                  onChange={(val) => setFilterUrutan(val)}
                />
              </div>

              {/* Custom Dropdown Cabang */}
              {isAdmin && cabangList.length > 0 && (
                <div className="relative z-10 flex-1 sm:flex-none sm:min-w-[200px]">
                  <CustomDropdown
                    placeholder="Semua Cabang"
                    options={[
                      { value: "", label: "Semua Cabang" },
                      ...cabangList.map(c => ({ value: String(c.id), label: c.nama }))
                    ]}
                    value={String(filterCabang)}
                    onChange={(val) => setFilterCabang(val)}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden">
          <div className="p-gutter bg-surface-container-lowest border-b border-outline-variant/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-title-lg text-on-surface font-bold">Daftar Transaksi</h3>
              <p className="text-label-md text-on-surface-variant">{sorted.length} transaksi ditemukan</p>
            </div>
            {isAdmin && (
              <div className="flex items-center gap-sm w-full sm:w-auto">
                <button
                  onClick={handleDownloadPDF}
                  disabled={downloading || sorted.length === 0}
                  className="flex items-center gap-xs px-md py-sm bg-primary text-on-primary rounded-lg text-label-md font-bold hover:brightness-110 active:scale-95 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex-1 sm:flex-none justify-center"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: "18px", fontVariationSettings: "'FILL' 1" }}>picture_as_pdf</span>
                  <span>Export PDF</span>
                </button>
                <button
                  onClick={handleDownloadExcel}
                  disabled={downloading || sorted.length === 0}
                  className="flex items-center gap-xs px-md py-sm bg-primary text-on-primary rounded-lg text-label-md font-bold hover:brightness-110 active:scale-95 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex-1 sm:flex-none justify-center"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: "18px", fontVariationSettings: "'FILL' 1" }}>table</span>
                  <span>Export Excel</span>
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant opacity-50">
              <LoadingDots size="lg" className="text-primary my-4 mx-auto" />
              <p className="text-body-md">Memuat data...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-16 text-error">
              <span className="material-symbols-outlined text-5xl mb-2">error</span>
              <p className="text-body-md">{error}</p>
              <p className="text-label-sm text-on-surface-variant mt-1">Gagal mengambil data dari server</p>
            </div>
          ) : sorted.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant opacity-50">
              <span className="material-symbols-outlined text-5xl mb-2">receipt_long</span>
              <p className="text-body-md">Belum ada transaksi</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-outline-variant/30 bg-surface-container-lowest">
                    <th className="text-label-sm font-bold text-on-surface-variant text-left px-gutter py-md uppercase tracking-wider">#Order</th>
                    <th className="text-label-sm font-bold text-on-surface-variant text-left px-md py-md uppercase tracking-wider">Item</th>
                    <th className="text-label-sm font-bold text-on-surface-variant text-center px-md py-md uppercase tracking-wider">Qty</th>
                    <th className="text-label-sm font-bold text-on-surface-variant text-right px-md py-md uppercase tracking-wider">Total</th>
                    <th className="text-label-sm font-bold text-on-surface-variant text-center px-md py-md uppercase tracking-wider">Metode</th>
                    <th className="text-label-sm font-bold text-on-surface-variant text-right px-md py-md uppercase tracking-wider">Kembali</th>
                    <th className="text-label-sm font-bold text-on-surface-variant text-left px-md py-md uppercase tracking-wider">Kasir</th>
                    <th className="text-label-sm font-bold text-on-surface-variant text-left px-md py-md uppercase tracking-wider">Waktu</th>
                    <th className="text-label-sm font-bold text-on-surface-variant text-center px-gutter py-md uppercase tracking-wider">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((t, i) => (
                    <tr key={t.id || i}
                      className="border-b border-outline-variant/10 hover:bg-surface-container-high/50 transition-colors group">
                      <td className="px-gutter py-md">
                        <span className="text-label-md bg-surface-container-high px-2 py-1 rounded-md text-on-surface font-bold">#{t.order_number || "—"}</span>
                      </td>
                      <td className="px-md py-md">
                        {t.items && t.items.length > 0 ? (
                          <div className="space-y-1">
                            {t.items.map((item, idx) => (
                              <p key={idx} className="text-label-md text-on-surface">
                                • {item.nama} <span className="opacity-70">(x{item.qty})</span>
                                {item.catatan && <span className="block text-label-sm text-primary ml-2">"{item.catatan}"</span>}
                              </p>
                            ))}
                          </div>
                        ) : (
                          <>
                            <p className="text-label-md text-on-surface">{t.nama_barang}</p>
                            {t.catatan && <p className="text-label-sm text-on-surface-variant">{t.catatan}</p>}
                          </>
                        )}
                      </td>
                      <td className="px-md py-md text-center text-body-md text-on-surface">
                        <span className="bg-surface-container-high w-8 h-8 inline-flex items-center justify-center rounded-full text-label-md font-bold">
                          {t.items && t.items.length > 0 ? t.items.reduce((sum, item) => sum + item.qty, 0) : t.qty}
                        </span>
                      </td>
                      <td className="px-md py-md text-right">
                        <span className="text-label-md text-on-surface font-bold px-3 py-1.5 rounded-lg">{rupiah(t.total_harga)}</span>
                      </td>
                      <td className="px-md py-md text-center">
                        <div className="flex items-center justify-center">
                          {(() => {
                            const config = METODE_CONFIG[t.metode_pembayaran] || METODE_CONFIG.tunai;

                            let displayLabel = config.label;
                            if ((t.metode_pembayaran === 'qr' || t.metode_pembayaran === 'midtrans') && t.midtrans_payment_type) {
                              displayLabel = formatPaymentType(t.midtrans_payment_type);
                            }

                            return (
                              <span className={`inline-flex items-center gap-xs text-label-sm px-3 py-1.5 rounded-full ${config.bgColor} ${config.color} font-medium`}>
                                <span className="material-symbols-outlined" style={{ fontSize: "16px", fontVariationSettings: "'FILL' 1" }}>
                                  {config.icon}
                                </span>
                                {displayLabel}
                                {t.metode_pembayaran === 'transfer' && t.nama_bank && ` - ${t.nama_bank}`}
                              </span>
                            );
                          })()}
                        </div>
                      </td>
                      <td className="px-md py-md text-right text-label-md font-bold text-on-surface-variant">
                        {t.kembalian != null ? rupiah(t.kembalian) : "—"}
                      </td>
                      <td className="px-md py-md">
                        <div className="flex flex-col">
                          <span className="text-label-md text-on-surface font-medium">{t.nama_kasir || "—"}</span>
                          {isAdmin && <span className="text-label-sm text-on-surface-variant opacity-80">{t.nama_cabang || "—"}</span>}
                        </div>
                      </td>
                      <td className="px-md py-md text-label-sm text-on-surface-variant whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-medium text-on-surface">{t.created_at ? new Date(t.created_at).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "—"}</span>
                          <span className="text-outline">{t.created_at ? new Date(t.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : ""}</span>
                        </div>
                      </td>
                      <td className="px-gutter py-md text-center flex items-center justify-center gap-1">
                        {t.pelanggan?.no_hp && (
                          <button
                            onClick={() => openWhatsApp(t)}
                            className="w-10 h-10 flex items-center justify-center text-green-600 bg-green-100 hover:bg-green-600 hover:text-white rounded-full transition-all group-hover:scale-110 shadow-sm"
                            title="Kirim Nota via WA"
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>chat</span>
                          </button>
                        )}
                        <button
                          onClick={() => handlePrintReceipt(t)}
                          className="w-10 h-10 flex items-center justify-center text-primary bg-primary/10 hover:bg-primary hover:text-white rounded-full transition-all group-hover:scale-110 shadow-sm"
                          title="Cetak Struk"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>print</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <AlertModal
          isOpen={alertModal.isOpen}
          onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
          title={alertModal.title}
          message={alertModal.message}
          type={alertModal.type}
        />
      </div>

      {/* ── Hidden Print Area for Receipt ── */}
      {printData && (
        <div className="hidden print-only font-mono text-black text-sm p-4 w-full max-w-[80mm] mx-auto bg-white z-[9999]">
          <div className="text-center border-b-2 border-dashed border-gray-400 pb-4 mb-4">
            <h1 className="text-xl font-bold uppercase tracking-wider">{namaTokoGlobal || "Toko Senin"}</h1>
            {printData.nama_cabang && <p className="text-sm font-semibold mt-1">{printData.nama_cabang}</p>}
            <p className="text-xs mt-2">Order: #{printData.order_number}</p>
          </div>

          <div className="space-y-2 mb-4">
            {printData.items && printData.items.length > 0 ? (
              printData.items.map((item, idx) => {
                const nama = item.nama || item.nama_barang || item.name || "Item";
                const qty = item.qty || 1;
                const satuan = item.satuan || 'pcs';
                const subtotal = Number(item.subtotal || item.total_harga || 0);
                const harga = Number(item.harga || item.harga_satuan || (qty > 0 ? subtotal / qty : 0));

                return (
                  <div key={idx} className="mb-2">
                    <div className="flex justify-between font-semibold text-sm">
                      <span className="truncate pr-2">{nama}</span>
                    </div>
                    <div className="flex justify-between text-xs text-gray-700 mt-0.5">
                      <span>{qty} {satuan} × {rupiah(harga)}</span>
                      <span className="font-semibold text-black">{rupiah(subtotal)}</span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="mb-2">
                <div className="flex justify-between font-semibold text-sm">
                  <span className="truncate pr-2">{printData.nama_barang || "Item"}</span>
                </div>
                <div className="flex justify-between text-xs text-gray-700 mt-0.5">
                  <span>{printData.qty || 1} pcs</span>
                  <span className="font-semibold text-black">{rupiah(printData.total_harga || 0)}</span>
                </div>
              </div>
            )}
          </div>

          <div className="border-t-2 border-dashed border-gray-400 pt-3 space-y-1 text-xs">
            <div className="flex justify-between text-base font-bold mb-2">
              <span>TOTAL</span>
              <span>{rupiah(printData.total_harga)}</span>
            </div>

            <div className="flex justify-between">
              <span>Metode</span>
              <span className="uppercase">{formatPaymentType(printData.metode_pembayaran)}</span>
            </div>
            {printData.metode_pembayaran === 'tunai' && (
              <div className="flex justify-between">
                <span>Tunai</span>
                <span>{rupiah(Number(printData.total_harga) + Number(printData.kembalian || 0))}</span>
              </div>
            )}
            {printData.kembalian != null && (
              <div className="flex justify-between font-bold">
                <span>Kembalian</span>
                <span>{rupiah(printData.kembalian)}</span>
              </div>
            )}
            <div className="flex justify-between mt-2">
              <span>Kasir</span>
              <span>{printData.nama_kasir}</span>
            </div>
            <div className="flex justify-between">
              <span>Waktu</span>
              <span>{new Date(printData.created_at).toLocaleString('id-ID')}</span>
            </div>
          </div>

          <div className="text-center mt-6 pt-4 border-t-2 border-dashed border-gray-400 text-xs">
            <p>— Terima kasih sudah berbelanja —</p>
          </div>
        </div>
      )}
    </main>
  );
}
