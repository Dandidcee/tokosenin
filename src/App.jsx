import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import TopNav from "./components/TopNav";
import SideNav from "./components/SideNav";
import KasirPage from "./components/KasirPage";
import DashboardPage from "./pages/DashboardPage";
import AdvancedInsightsPage from "./pages/AdvancedInsightsPage";
import RiwayatPage from "./pages/RiwayatPage";
import StokPage from "./pages/StokPage";
import StokOpnamePage from "./pages/StokOpnamePage";
import MutasiStokPage from "./pages/MutasiStokPage";
import PiutangPage from "./pages/PiutangPage";
import ReturPenjualanPage from "./pages/ReturPenjualanPage";
import LaporanPage from "./pages/LaporanPage";
import LaporanKeuntunganPage from "./pages/LaporanKeuntunganPage";
import PengaturanPage from "./pages/PengaturanPage";
import NotifikasiPage from "./pages/NotifikasiPage";
import ManajemenKasirPage from "./pages/ManajemenKasirPage";
import ManajemenBankPage from "./pages/ManajemenBankPage";
import ManajemenCabangPage from "./pages/ManajemenCabangPage";
import ManajemenPelangganPage from "./pages/ManajemenPelangganPage";
import ManajemenSupplierPage from "./pages/ManajemenSupplierPage";
import LoginPage from "./pages/LoginPage";
import LisensiPage from "./pages/LisensiPage";
import DapurPage from "./pages/DapurPage";
import RekaptShiftPage from "./pages/RekaptShiftPage";
import PengaturanStrukPage from "./pages/PengaturanStrukPage";
import ManageFiturPage from "./pages/ManageFiturPage";
import PengaturanMemberPage from "./pages/PengaturanMemberPage";
import { AuthProvider, useAuth } from "./context/AuthContext";

import PurchaseOrderPage from "./pages/Procurement/PurchaseOrderPage";
import PenerimaanPage from "./pages/Procurement/PenerimaanPage";
import ReturSupplierPage from "./pages/Procurement/ReturSupplierPage";
import ManajemenVoucherPage from "./pages/ManajemenVoucherPage";
import PromoHargaPage from "./pages/PromoHargaPage";
import SegmentCustomerPage from "./pages/SegmentCustomerPage";
import CampaignCrmPage from "./pages/CampaignCrmPage";
import ReminderCrmPage from "./pages/ReminderCrmPage";
import PublicInvoicePage from "./pages/PublicInvoicePage";
import PublicVoucherPage from "./pages/PublicVoucherPage";

// Route Guards
const AdminRoute = ({ children }) => {
  const { kasir } = useAuth();
  if (kasir?.role !== "admin") {
    return <Navigate to="/" replace />;
  }
  return children;
};

const DapurRoute = ({ children }) => {
  const { kasir } = useAuth();
  if (kasir?.role !== "admin" && kasir?.role !== "dapur") {
    return <Navigate to="/" replace />;
  }
  return children;
};

function MainApp() {
  const { kasir } = useAuth();
  const location = useLocation();
  const [sideNavOpen, setSideNavOpen] = useState(false);
  
  const [desktopNavCollapsed, setDesktopNavCollapsed] = useState(() => {
    return localStorage.getItem('desktop_nav_collapsed') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('desktop_nav_collapsed', desktopNavCollapsed);
    document.documentElement.style.setProperty('--sidebar-width', desktopNavCollapsed ? '80px' : '280px');
  }, [desktopNavCollapsed]);

  // Auto-close sidebar saat route change (mobile)
  useEffect(() => {
    setSideNavOpen(false);
  }, [location.pathname]);

  if (!kasir) {
    return <LoginPage />;
  }

  return (
    <div className="bg-background text-on-surface min-h-screen transition-all duration-300">
      <div className="print:hidden">
        <TopNav 
          onMenuToggle={() => setSideNavOpen(prev => !prev)} 
          onDesktopMenuToggle={() => setDesktopNavCollapsed(!desktopNavCollapsed)}
          isCollapsed={desktopNavCollapsed}
        />
      </div>
      <div className="print:hidden">
        <SideNav 
          isOpen={sideNavOpen} 
          onClose={() => setSideNavOpen(false)} 
          isCollapsed={desktopNavCollapsed}
        />
      </div>
      <Routes>
        <Route path="/"         element={<KasirPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/riwayat"  element={<RiwayatPage />} />
        <Route path="/piutang"  element={<PiutangPage />} />
        <Route path="/retur"    element={<ReturPenjualanPage />} />
        <Route path="/stok"     element={<StokPage />} />
        <Route path="/laporan"  element={<LaporanPage />} />
        <Route path="/notifikasi" element={<NotifikasiPage />} />
        <Route path="/rekap-shift" element={<RekaptShiftPage />} />

        {/* Dapur Access */}
        <Route path="/dapur" element={<DapurRoute><DapurPage /></DapurRoute>} />
        
        {/* Admin Access Only */}
        <Route path="/procurement/po" element={<AdminRoute><PurchaseOrderPage /></AdminRoute>} />
        <Route path="/procurement/penerimaan" element={<AdminRoute><PenerimaanPage /></AdminRoute>} />
        <Route path="/procurement/retur" element={<AdminRoute><ReturSupplierPage /></AdminRoute>} />
        <Route path="/insights"  element={<AdminRoute><AdvancedInsightsPage /></AdminRoute>} />
        <Route path="/stok-opname" element={<AdminRoute><StokOpnamePage /></AdminRoute>} />
        <Route path="/mutasi-stok" element={<AdminRoute><MutasiStokPage /></AdminRoute>} />
        <Route path="/laporan-keuntungan" element={<AdminRoute><LaporanKeuntunganPage /></AdminRoute>} />
        <Route path="/manajemen-kasir" element={<AdminRoute><ManajemenKasirPage /></AdminRoute>} />
        <Route path="/manajemen-bank" element={<AdminRoute><ManajemenBankPage /></AdminRoute>} />
        <Route path="/manajemen-cabang" element={<AdminRoute><ManajemenCabangPage /></AdminRoute>} />
        <Route path="/manajemen-pelanggan" element={<ManajemenPelangganPage />} />
        <Route path="/manajemen-supplier" element={<AdminRoute><ManajemenSupplierPage /></AdminRoute>} />
        <Route path="/manajemen-voucher" element={<AdminRoute><ManajemenVoucherPage /></AdminRoute>} />
        <Route path="/promo-harga" element={<AdminRoute><PromoHargaPage /></AdminRoute>} />
        <Route path="/segment-customer" element={<AdminRoute><SegmentCustomerPage /></AdminRoute>} />
        <Route path="/campaign-crm" element={<AdminRoute><CampaignCrmPage /></AdminRoute>} />
        <Route path="/reminder-crm" element={<AdminRoute><ReminderCrmPage /></AdminRoute>} />
        <Route path="/lisensi" element={<AdminRoute><LisensiPage /></AdminRoute>} />
        <Route path="/pengaturan" element={<AdminRoute><PengaturanPage /></AdminRoute>} />
        <Route path="/pengaturan-member" element={<AdminRoute><PengaturanMemberPage /></AdminRoute>} />
        <Route path="/pengaturan-struk" element={<AdminRoute><PengaturanStrukPage /></AdminRoute>} />
        <Route path="/manage-fitur" element={<AdminRoute><ManageFiturPage /></AdminRoute>} />
        
        {/* Redirect sembarang URL (atau /login jika sudah login) kembali ke Dashboard */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Route */}
          <Route path="/invoice/:order_number" element={<PublicInvoicePage />} />
          <Route path="/voucher/:kode_voucher" element={<PublicVoucherPage />} />
          
          {/* Protected Routes inside MainApp */}
          <Route path="*" element={<MainApp />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
