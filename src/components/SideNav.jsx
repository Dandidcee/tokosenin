import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useState, useEffect } from "react";
import TutupShiftModal from "./TutupShiftModal";
import AlertModal from "./AlertModal";
import { fetchPengaturan } from "../services/productService";
import api from "../lib/axios";

const menuSections = [
  {
    title: "OVERVIEW",
    items: [
      { to: "/dashboard", icon: "dashboard", label: "Dashboard", filled: false, adminOnly: false },
      { to: "/", icon: "point_of_sale", label: "Kasir", filled: true, adminOnly: false },
      { to: "/dapur", icon: "soup_kitchen", label: "Pesanan Dapur", filled: false, dapurOnly: true },
    ]
  },
  {
    title: "SALES",
    items: [
      { to: "/riwayat", icon: "receipt_long", label: "Riwayat Transaksi", filled: false, adminOnly: false },
      { to: "/piutang", icon: "account_balance_wallet", label: "Piutang Pelanggan", filled: false, adminOnly: false },
      { to: "/retur", icon: "assignment_return", label: "Retur Penjualan", filled: false, adminOnly: false },
      { to: "/rekap-shift", icon: "assignment_turned_in", label: "Rekap Shift", filled: false, adminOnly: false },
    ]
  },
  {
    title: "PROCUREMENT",
    items: [
      { to: "/procurement/po", icon: "assignment", label: "Purchase Order", filled: false, adminOnly: true },
      { to: "/procurement/penerimaan", icon: "local_shipping", label: "Penerimaan Barang", filled: false, adminOnly: true },
      { to: "/procurement/retur", icon: "keyboard_return", label: "Retur Supplier", filled: false, adminOnly: true },
    ]
  },
  {
    title: "MASTER DATA",
    items: [
      { to: "/manajemen-supplier", icon: "local_shipping", label: "Manajemen Supplier", filled: false, adminOnly: true },
      { to: "/manajemen-kasir", icon: "manage_accounts", label: "Manajemen Kasir", filled: false, adminOnly: true },
      { to: "/manajemen-cabang", icon: "store", label: "Manajemen Cabang", filled: false, adminOnly: true, cabangOnly: true },
      { to: "/manajemen-bank", icon: "account_balance", label: "Manajemen Bank", filled: false, adminOnly: true },
    ]
  },
  {
    title: "INVENTORY",
    items: [
      { to: "/stok", icon: "inventory_2", label: "Manajemen Stok", filled: false, adminOnly: false },
      { to: "/stok-opname", icon: "fact_check", label: "Stock Opname", filled: false, adminOnly: true },
      { to: "/mutasi-stok", icon: "swap_horiz", label: "Mutasi Stok", filled: false, adminOnly: true },
    ]
  },
  {
    title: "CRM & PRICING",
    items: [
      { to: "/manajemen-pelanggan", icon: "workspace_premium", label: "Member", filled: false, adminOnly: false, memberOnly: true },
      { to: "/promo-harga", icon: "price_change", label: "Promo Harga", filled: false, adminOnly: true },
      { to: "/manajemen-voucher", icon: "payment", label: "Voucher Customer", filled: false, adminOnly: true },
      { to: "/segment-customer", icon: "groups", label: "Segment Customer", filled: false, adminOnly: true },
      { to: "/campaign-crm", icon: "campaign", label: "Campaign CRM", filled: false, adminOnly: true },
      { to: "/reminder-crm", icon: "info", label: "Reminder CRM", filled: false, adminOnly: true },
    ]
  },
  {
    title: "ANALITIK & PENGATURAN",
    items: [
      { to: "/laporan", icon: "insights", label: "Laporan Penjualan", filled: false, adminOnly: false },
      { to: "/insights", icon: "monitoring", label: "Advanced Insights", filled: false, adminOnly: true },
      { to: "/laporan-keuntungan", icon: "account_balance_wallet", label: "Laporan Profit", filled: false, adminOnly: true },
      { to: "/pengaturan", icon: "settings", label: "Pengaturan Toko", filled: false, adminOnly: true },
      { to: "/pengaturan-struk", icon: "receipt", label: "Pengaturan Struk", filled: false, adminOnly: true },
      { to: "/pengaturan-member", icon: "card_membership", label: "Pengaturan Member", filled: false, adminOnly: true, memberOnly: true },
      { to: "/manage-fitur", icon: "extension", label: "Kelola Fitur", filled: false, adminOnly: true, proOnly: true },
      { to: "/lisensi", icon: "key", label: "Lisensi Pro", filled: false, adminOnly: true },
    ]
  }
];

export default function SideNav({ isOpen, onClose, isCollapsed }) {
  const { kasir, logout } = useAuth();
  const isAdmin = kasir?.role === "admin";
  const [tutupShiftOpen, setTutupShiftOpen] = useState(false);
  const [mulaiShiftOpen, setMulaiShiftOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [shiftAktif, setShiftAktif] = useState(false);
  const [modeCabangAktif, setModeCabangAktif] = useState(true);
  const [modeMemberAktif, setModeMemberAktif] = useState(false);
  const [appMode, setAppMode] = useState("retail");
  const [restoUnlocked, setRestoUnlocked] = useState(false);
  const [licenseTier, setLicenseTier] = useState("basic");
  const isDapur = kasir?.role === "dapur";
  
  // Modal state
  const [alertModal, setAlertModal] = useState({ isOpen: false, title: "", message: "", type: "info" });

  // Cek apakah ada shift aktif & ambil pengaturan
  useEffect(() => {
    const shiftMulai = localStorage.getItem(`shift_mulai_${kasir?.id}`);
    setShiftAktif(!!shiftMulai);

    fetchPengaturan().then(res => {
      setModeCabangAktif(res?.mode_cabang_aktif ?? true);
      setModeMemberAktif(res?.mode_member_aktif ?? false);
      setAppMode(res?.app_mode || "retail");
      setRestoUnlocked(res?.limits?.resto_unlocked ?? false);
      setLicenseTier(res?.license_tier ?? "basic");
    }).catch(() => {});
  }, [kasir]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleMulaiShift = async () => {
    try {
      const now = new Date().toISOString();
      const payload = {
        kasir_id: kasir.id,
        nama_kasir: kasir.nama_lengkap,
        cabang_id: kasir.cabang_id || null,
        nama_cabang: kasir.cabang?.nama || null,
        shift_mulai: now
      };
      
      const res = await api.post("/shift", payload);
      
      localStorage.setItem(`shift_mulai_${kasir?.id}`, now);
      localStorage.setItem(`shift_id_${kasir?.id}`, res.data.id);
      
      setShiftAktif(true);
      setMulaiShiftOpen(false);
      setAlertModal({
        isOpen: true,
        title: "Shift Dimulai",
        message: "Shift berhasil dimulai! Selamat bekerja.",
        type: "success"
      });
    } catch (err) {
      console.error(err);
      setAlertModal({
        isOpen: true,
        title: "Gagal Memulai Shift",
        message: "Terjadi kesalahan saat memulai shift.",
        type: "error"
      });
    }
  };

  const handleTutupShiftSuccess = () => {
    localStorage.removeItem(`shift_mulai_${kasir?.id}`);
    localStorage.removeItem(`shift_id_${kasir?.id}`);
    setShiftAktif(false);
    setTutupShiftOpen(false);
  };

  const handleNavClick = () => {
    // Close mobile menu when nav item is clicked
    if (onClose) onClose();
  };

  return (
    <>
      {/* Backdrop - Mobile Only */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[95] lg:hidden animate-in fade-in duration-200"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-16 h-[calc(100vh-4rem)] bg-surface-container-low shadow-md border-outline-variant/10 z-[96] flex flex-col
        right-0 lg:right-auto lg:left-0
        border-l lg:border-l-0 lg:border-r
        ${isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
        w-[75vw] max-w-[280px] ${isCollapsed ? 'lg:w-[80px]' : 'lg:w-[280px]'}
        transition-all duration-300 ease-in-out overflow-hidden
      `}>

        {/* Nav links */}
        <nav className="flex-grow py-md space-y-4 overflow-y-auto px-sm pb-20">
          {menuSections.map((section, sIdx) => {
            const visibleItems = section.items.map(item => {
              let isHidden = false;
              let isLocked = false;
              let requiredTier = 'Standard';

              // Admin menus are completely hidden for non-admins
              if (item.adminOnly && !isAdmin) isHidden = true;
              
              // Dapur menus logic
              if (item.dapurOnly) {
                if (appMode !== "resto") {
                  isHidden = true;
                } else if (!restoUnlocked) {
                  isLocked = true;
                  requiredTier = 'Pro';
                }
                if (!isAdmin && kasir?.role !== "dapur") isHidden = true;
              }
              if (!isAdmin && isDapur && !item.dapurOnly) isHidden = true;

              // Feature locking for admins
              if (isAdmin) {
                if (item.proOnly && !["pro", "vip"].includes(licenseTier)) {
                  isLocked = true;
                  requiredTier = 'Pro';
                }
                if (item.cabangOnly && !modeCabangAktif) {
                  isLocked = true;
                  requiredTier = 'Pro';
                }
                if (item.memberOnly && !modeMemberAktif) {
                  isLocked = true;
                  requiredTier = 'Standard';
                }
              }

              return { ...item, isHidden, isLocked, requiredTier };
            }).filter(item => !item.isHidden);

            if (visibleItems.length === 0) return null;

            return (
              <div key={sIdx} className="flex flex-col gap-1">
                {/* Section Header - hidden when collapsed */}
                {!isCollapsed && (
                  <span className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider pl-4 mb-1">
                    {section.title}
                  </span>
                )}

                {/* Section Items */}
                {visibleItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.isLocked ? '#' : item.to}
                    end={item.to === "/"}
                    onClick={(e) => {
                      if (item.isLocked) {
                        e.preventDefault();
                        setAlertModal({
                          isOpen: true,
                          title: "Fitur Terkunci",
                          message: `Fitur ${item.label} khusus untuk paket lisensi ${item.requiredTier} ke atas. Silakan upgrade lisensi Anda.`,
                          type: "warning"
                        });
                      } else {
                        handleNavClick();
                      }
                    }}
                    className={({ isActive }) =>
                      `flex items-center py-sm rounded-lg text-label-md transition-all duration-200 border-2 ${isCollapsed ? 'justify-center px-0 gap-0' : 'gap-xs px-md'} ${
                        isActive && !item.isLocked
                          ? "bg-primary text-on-primary border-primary shadow-md scale-105 font-bold"
                          : "bg-surface-container text-on-surface-variant border-transparent hover:bg-surface-container-high hover:border-outline-variant/30"
                      } ${item.isLocked ? 'opacity-60 grayscale' : ''}`
                    }
                    title={isCollapsed ? item.label : undefined}
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className="material-symbols-outlined text-[22px] shrink-0"
                          style={{ fontVariationSettings: isActive && item.filled && !item.isLocked ? "'FILL' 1" : "'FILL' 0" }}
                        >
                          {item.icon}
                        </span>
                        <span className={`text-label-md whitespace-nowrap transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0 overflow-hidden ml-0' : 'w-auto opacity-100 ml-2'}`}>
                          {item.label}
                        </span>
                        {item.isLocked && !isCollapsed && (
                          <span className="material-symbols-outlined text-[16px] ml-auto text-error">lock</span>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>

        {/* Mulai/Tutup Shift - Hanya untuk Kasir */}
        {!isAdmin && !isDapur && (
          <div className="px-sm pb-md space-y-sm">
            {!shiftAktif ? (
              <button 
                onClick={() => setMulaiShiftOpen(true)}
                className={`w-full py-sm bg-secondary text-on-secondary rounded-lg text-label-md flex items-center justify-center gap-sm shadow-sm hover:shadow-md hover:opacity-90 transition-all active:scale-95 ${isCollapsed ? 'lg:px-0' : 'px-md'}`}
                title={isCollapsed ? "Mulai Shift" : undefined}
              >
                <span className="material-symbols-outlined shrink-0" style={{ fontSize: "20px" }}>play_circle</span>
                <span className={`whitespace-nowrap transition-all duration-300 ${isCollapsed ? 'lg:w-0 lg:opacity-0 lg:overflow-hidden' : 'w-auto opacity-100'}`}>Mulai Shift</span>
              </button>
            ) : (
              <button 
                onClick={() => setTutupShiftOpen(true)}
                className={`w-full py-sm bg-surface-container-lowest border-2 border-primary text-primary rounded-lg text-label-md flex items-center justify-center gap-sm shadow-sm hover:bg-primary hover:text-on-primary hover:shadow-md transition-all active:scale-95 ${isCollapsed ? 'lg:px-0' : 'px-md'}`}
                title={isCollapsed ? "Tutup Shift" : undefined}
              >
                <span className="material-symbols-outlined shrink-0" style={{ fontSize: "20px" }}>stop_circle</span>
                <span className={`whitespace-nowrap transition-all duration-300 ${isCollapsed ? 'lg:w-0 lg:opacity-0 lg:overflow-hidden' : 'w-auto opacity-100'}`}>Tutup Shift</span>
              </button>
            )}
          </div>
        )}

        {/* Footer links */}
        <footer className={`border-t border-outline-variant/20 py-sm space-y-sm pb-20 lg:pb-sm ${isCollapsed ? 'lg:px-2' : 'px-sm'}`}>
          <div className={`py-sm mb-xs bg-primary-container/20 rounded-lg flex items-center justify-between gap-sm transition-all duration-300 ${isCollapsed ? 'lg:px-2 lg:flex-col lg:justify-center' : 'px-md'}`}>
            <div className={`flex items-center gap-sm overflow-hidden ${isCollapsed ? 'lg:justify-center' : ''}`}>
              <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-label-md shrink-0">
                {kasir?.nama_lengkap?.charAt(0).toUpperCase() || "K"}
              </div>
              <div className={`overflow-hidden transition-all duration-300 ${isCollapsed ? 'lg:w-0 lg:opacity-0 lg:h-0' : 'w-auto opacity-100'}`}>
                <p className="text-label-md text-on-surface truncate">{kasir?.nama_lengkap || "Kasir"}</p>
                <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">{kasir?.role || "kasir"}</p>
              </div>
            </div>
            {isAdmin && (
              <div className={`py-0.5 rounded text-[10px] uppercase font-bold tracking-wider text-center transition-all duration-300
                ${isCollapsed ? 'lg:hidden' : 'px-2'}
                ${licenseTier === 'vip' ? 'bg-error/20 text-error' : 
                  licenseTier === 'pro' ? 'bg-tertiary/20 text-tertiary' : 
                  licenseTier === 'standard' ? 'bg-primary/20 text-primary' : 'bg-surface-variant text-on-surface-variant'}`}>
                {licenseTier}
              </div>
            )}
          </div>
          
          <button 
            onClick={() => setLogoutModalOpen(true)}
            className={`w-full flex items-center gap-xs py-sm rounded-lg text-label-md text-error bg-error-container/20 hover:bg-error-container/40 border-2 border-transparent hover:border-error/30 transition-all duration-200 ${isCollapsed ? 'lg:justify-center lg:px-0' : 'px-md'}`}
            title={isCollapsed ? "Keluar Akun" : undefined}
          >
            <span className="material-symbols-outlined shrink-0" style={{ fontSize: "18px" }}>logout</span>
            <span className={`whitespace-nowrap transition-all duration-300 ${isCollapsed ? 'lg:w-0 lg:opacity-0 lg:overflow-hidden' : 'w-auto opacity-100'}`}>Keluar Akun</span>
          </button>
        </footer>

      </aside>

      {/* Modal Tutup Shift - Di luar sidebar agar full-screen */}
      <TutupShiftModal 
        isOpen={tutupShiftOpen} 
        onClose={() => setTutupShiftOpen(false)}
        onSuccess={handleTutupShiftSuccess}
        kasir={kasir}
      />

      {/* Modal Alert - Di luar sidebar agar full-screen */}
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
      />

      {/* Modal Mulai Shift - Di luar sidebar agar full-screen */}
      {mulaiShiftOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-surface w-full max-w-sm sm:max-w-md rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-secondary text-on-secondary p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-2xl sm:text-3xl">play_circle</span>
                <h2 className="text-title-lg sm:text-headline-md font-bold">Mulai Shift</h2>
              </div>
              <button
                onClick={() => setMulaiShiftOpen(false)}
                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full hover:bg-on-secondary/10 transition-colors"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            <div className="p-4 sm:p-md">
              <p className="text-body-sm sm:text-body-md text-on-surface mb-4">
                Apakah Anda siap untuk memulai shift hari ini?
              </p>
              <div className="bg-surface-container-lowest rounded-lg p-3 sm:p-md mb-4 border border-outline-variant/20">
                <div className="flex items-center gap-2 mb-1">
                  <span className="material-symbols-outlined text-primary text-xl">person</span>
                  <p className="text-label-sm sm:text-label-md text-on-surface-variant">Kasir</p>
                </div>
                <p className="text-title-md sm:text-headline-sm text-on-surface font-bold">{kasir?.nama_lengkap}</p>
                <p className="text-label-xs sm:text-label-sm text-on-surface-variant mt-1">
                  Waktu: {new Date().toLocaleString("id-ID", { 
                    day: "2-digit", 
                    month: "short", 
                    year: "numeric", 
                    hour: "2-digit", 
                    minute: "2-digit" 
                  })}
                </p>
              </div>
              <div className="flex gap-2 sm:gap-sm">
                <button
                  onClick={() => setMulaiShiftOpen(false)}
                  className="flex-1 h-11 sm:h-12 border-2 border-outline-variant text-on-surface rounded-lg text-label-sm sm:text-label-md font-bold hover:bg-surface-container transition-all active:scale-95"
                >
                  Batal
                </button>
                <button
                  onClick={handleMulaiShift}
                  className="flex-1 h-11 sm:h-12 bg-secondary text-on-secondary rounded-lg text-label-sm sm:text-label-md font-bold flex items-center justify-center gap-1 sm:gap-sm shadow-sm hover:shadow-md hover:opacity-90 transition-all active:scale-95"
                >
                  <span className="material-symbols-outlined text-lg sm:text-xl">check_circle</span>
                  Mulai Shift
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Keluar Akun (Logout) - Di luar sidebar agar full-screen */}
      {logoutModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-surface w-full max-w-sm rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-primary text-on-primary p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-2xl">logout</span>
                <h2 className="text-title-lg font-bold">Keluar Akun</h2>
              </div>
              <button
                onClick={() => setLogoutModalOpen(false)}
                className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-on-primary/10 transition-colors"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            <div className="p-4 sm:p-md text-center">
              <div className="w-16 h-16 bg-primary text-on-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="material-symbols-outlined" style={{ fontSize: "32px" }}>exit_to_app</span>
              </div>
              <p className="text-title-md text-on-surface font-bold mb-2">
                Yakin ingin keluar?
              </p>
              <p className="text-body-sm text-on-surface-variant mb-6">
                Sesi login Anda akan diakhiri. Pastikan semua transaksi dan shift sudah ditutup dengan benar.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setLogoutModalOpen(false)}
                  className="flex-1 h-11 border-2 border-outline-variant text-on-surface rounded-lg text-label-md font-bold hover:bg-surface-container transition-all active:scale-95"
                >
                  Batal
                </button>
                <button
                  onClick={() => {
                    setLogoutModalOpen(false);
                    logout();
                  }}
                  className="flex-1 h-11 bg-primary text-on-primary rounded-lg text-label-md font-bold flex items-center justify-center gap-1 shadow-sm hover:shadow-md transition-all active:scale-95"
                >
                  Keluar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
