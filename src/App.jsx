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
        <Route path="/procurement/po" element={<PurchaseOrderPage />} />
        <Route path="/procurement/penerimaan" element={<PenerimaanPage />} />
        <Route path="/procurement/retur" element={<ReturSupplierPage />} />
        <Route path="/insights"  element={<AdvancedInsightsPage />} />
        <Route path="/riwayat"  element={<RiwayatPage />} />
        <Route path="/piutang"  element={<PiutangPage />} />
        <Route path="/retur"    element={<ReturPenjualanPage />} />
        <Route path="/stok"     element={<StokPage />} />
        <Route path="/stok-opname" element={<StokOpnamePage />} />
        <Route path="/mutasi-stok" element={<MutasiStokPage />} />
        <Route path="/laporan"  element={<LaporanPage />} />
        <Route path="/laporan-keuntungan" element={<LaporanKeuntunganPage />} />
        <Route path="/notifikasi" element={<NotifikasiPage />} />
        <Route path="/manajemen-kasir" element={<ManajemenKasirPage />} />
        <Route path="/manajemen-bank" element={<ManajemenBankPage />} />
        <Route path="/manajemen-cabang" element={<ManajemenCabangPage />} />
        <Route path="/manajemen-pelanggan" element={<ManajemenPelangganPage />} />
        <Route path="/manajemen-supplier" element={<ManajemenSupplierPage />} />
        <Route path="/lisensi" element={<LisensiPage />} />
        <Route path="/dapur" element={<DapurPage />} />
        <Route path="/rekap-shift" element={<RekaptShiftPage />} />
        <Route path="/pengaturan" element={<PengaturanPage />} />
        <Route path="/pengaturan-member" element={<PengaturanMemberPage />} />
        <Route path="/pengaturan-struk" element={<PengaturanStrukPage />} />
        <Route path="/manage-fitur" element={<ManageFiturPage />} />
        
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
        <MainApp />
      </BrowserRouter>
    </AuthProvider>
  );
}
