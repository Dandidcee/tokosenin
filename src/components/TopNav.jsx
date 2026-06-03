import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useState, useEffect } from "react";
import api from "../lib/axios";
import { fetchPengaturan } from "../services/productService";

export default function TopNav({ onMenuToggle, onDesktopMenuToggle, isCollapsed }) {
  const { kasir } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [namaTokoGlobal, setNamaTokoGlobal] = useState("Toko Senin");
  const [notifikasiSoundAktif, setNotifikasiSoundAktif] = useState(true);
  const [licenseValid, setLicenseValid] = useState(true);

  const getPageTitle = (path) => {
    switch(path) {
      case '/': return 'Kasir';
      case '/riwayat': return 'Riwayat Transaksi';
      case '/stok': return 'Manajemen Stok';
      case '/laporan': return 'Laporan Penjualan';
      case '/laporan-keuntungan': return 'Laporan Keuntungan';
      case '/manajemen-kasir': return 'Manajemen Kasir';
      case '/manajemen-pelanggan': return 'Manajemen Pelanggan';
      case '/manajemen-bank': return 'Manajemen Bank';
      case '/manajemen-cabang': return 'Manajemen Cabang';
      case '/dapur': return 'Dapur';
      case '/pengaturan': return 'Pengaturan';
      case '/notifikasi': return 'Notifikasi';
      case '/lisensi': return 'Lisensi';
      default: return 'Kasir';
    }
  };

  const handleNotifClick = (e) => {
    if (location.pathname === "/notifikasi") {
      e.preventDefault();
      navigate("/"); // Kembali ke halaman utama
    }
  };
  
  useEffect(() => {
    async function load() {
      const p = await fetchPengaturan();
      if (p) {
        setNamaTokoGlobal(p.nama_toko || "Toko Senin");
        setNotifikasiSoundAktif(p.notifikasi_sound_aktif ?? true);
        setLicenseValid(p.license_valid ?? true);
      }
    }
    load();

    const handleRefresh = async () => {
      const p = await fetchPengaturan();
      if (p) {
        setNamaTokoGlobal(p.nama_toko || "Toko Senin");
        setNotifikasiSoundAktif(p.notifikasi_sound_aktif ?? true);
        setLicenseValid(p.license_valid ?? true);
      }
    };

    window.addEventListener('pengaturanUpdated', handleRefresh);
    
    const handleStorage = (e) => {
      if (e.key === 'pengaturan_updated') handleRefresh();
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('pengaturanUpdated', handleRefresh);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);
  
  // Load unread notifications count
  useEffect(() => {
    async function loadUnreadCount() {
      if (!kasir) return;
      
      try {
        const response = await api.get(`/notifikasi?kasir_id=${kasir.id}`);
        const data = response.data || [];
        const count = data.filter(n => !n.dibaca).length;
        
        setUnreadCount(prev => {
          if (count > prev && notifikasiSoundAktif) {
            try {
              const audio = new Audio("/sounds/success.mp3");
              audio.play().catch(e => console.log("Audio play blocked", e));
            } catch(e) {}
          }
          return count;
        });
      } catch (err) {
        console.error("Gagal mengambil notifikasi", err);
      }
    }
    
    loadUnreadCount();
    
    // Refresh every 10 seconds (lebih sering untuk responsif)
    const interval = setInterval(loadUnreadCount, 10000);
    
    // Listen to custom event for immediate refresh
    const handleRefresh = () => loadUnreadCount();
    window.addEventListener('refreshNotifications', handleRefresh);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('refreshNotifications', handleRefresh);
    };
  }, [kasir]);
  
  return (
    <>
      {!licenseValid && (
        <div className="fixed top-0 left-0 right-0 h-10 bg-error text-on-error flex items-center justify-center z-[101] text-label-sm font-bold shadow-md px-4">
          <span className="material-symbols-outlined text-[16px] mr-2">warning</span>
          PERHATIAN: Lisensi Anda sudah kadaluarsa. Beberapa fitur aplikasi mungkin dibatasi. Silakan perbarui lisensi Anda.
        </div>
      )}
      <header className={`flex items-center w-full h-16 z-[100] fixed left-0 right-0 bg-surface border-b border-outline-variant/20 shadow-sm ${!licenseValid ? 'top-10' : 'top-0'}`}>

      {/* ===== LEFT SIDE ===== */}
      <div className="flex items-center shrink-0 h-full">

        {/* DESKTOP: Brand Area (matches SideNav width) */}
        <div className={`hidden lg:flex items-center h-full transition-all duration-300 overflow-hidden ${isCollapsed ? 'w-[80px] justify-center' : 'w-[280px] px-6 gap-3'}`}>
          <span
            className="material-symbols-outlined text-primary text-3xl shrink-0"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            storefront
          </span>
          <span className={`text-headline-md font-bold text-primary whitespace-nowrap transition-opacity duration-300 ${isCollapsed ? 'opacity-0 w-0' : 'opacity-100 w-auto'}`}>
            Toko Senin
          </span>
        </div>

        {/* MOBILE/TABLET: Logo + Toko Senin di kiri */}
        <div className="flex lg:hidden items-center gap-2 px-4">
          <span
            className="material-symbols-outlined text-primary text-2xl shrink-0"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            storefront
          </span>
          <span className="text-title-lg font-bold text-primary whitespace-nowrap">
            Toko Senin
          </span>
        </div>

        {/* DESKTOP ONLY: Hamburger + Divider + Breadcrumb */}
        <div className="hidden lg:flex items-center gap-4 px-6">
          <button
            onClick={onDesktopMenuToggle}
            className="material-symbols-outlined text-on-surface p-2 -ml-2 hover:bg-surface-container-high rounded-full transition-colors"
            title="Toggle Sidebar"
          >
            menu
          </button>
          <div className="h-6 w-px bg-outline-variant/50"></div>
          <span className="text-title-md font-bold text-on-surface">
            {getPageTitle(location.pathname)}
          </span>
        </div>
      </div>

      {/* ===== RIGHT SIDE ===== */}
      <div className="flex items-center gap-xs shrink-0 ml-auto pr-3 lg:pr-6">
        {/* User info - semua ukuran, text lebih kecil di mobile */}
        <div className="flex flex-col items-end mr-1">
          <span className="text-label-md text-on-surface font-semibold leading-tight">{kasir?.nama_lengkap || "Kasir"}</span>
          <span className="text-[10px] text-on-surface-variant uppercase tracking-wider">{kasir?.role || "kasir"}</span>
        </div>

        {/* Notifikasi - semua ukuran */}
        <NavLink
          to="/notifikasi"
          onClick={handleNotifClick}
          className={({ isActive }) =>
            `relative material-symbols-outlined p-2 rounded-full transition-colors ${
              isActive
                ? "text-on-primary bg-primary"
                : "text-on-surface-variant hover:bg-surface-container-high"
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={unreadCount > 0 ? "animate-[wiggle_1s_ease-in-out_infinite]" : ""}
                style={{
                  fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0",
                  display: 'block'
                }}
              >
                notifications
              </span>
              {unreadCount > 0 && (
                <span className="absolute top-0 right-0 w-3 h-3 bg-error rounded-full border-2 border-surface animate-pulse" />
              )}
            </>
          )}
        </NavLink>

        {/* Hamburger - mobile/tablet only, paling kanan */}
        <button
          onClick={onMenuToggle}
          className="material-symbols-outlined text-on-surface p-2 hover:bg-surface-container-high rounded-full transition-colors lg:hidden"
          title="Menu"
        >
          menu
        </button>
      </div>
    </header>
    </>
  );
}
