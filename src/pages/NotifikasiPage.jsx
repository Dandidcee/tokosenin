import { useState, useEffect, useMemo, useCallback } from "react";
import api from "../lib/axios";
import { rupiah } from "../config";
import { useAuth } from "../context/AuthContext";
import LoadingDots from "../components/LoadingDots";

export default function NotifikasiPage() {
  const { kasir } = useAuth();
  const isAdmin = kasir?.role === "admin";

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("semua");
  const [lastLoadTime, setLastLoadTime] = useState(null);

  // Load read status dari localStorage (memoized)
  const getReadNotifications = useCallback(() => {
    try {
      const stored = localStorage.getItem(`notif_read_${kasir?.id}`);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }, [kasir?.id]);

  // Save read status ke localStorage (memoized)
  const saveReadNotifications = useCallback((readIds) => {
    try {
      localStorage.setItem(`notif_read_${kasir?.id}`, JSON.stringify(readIds));
    } catch (err) {
      console.error("Error saving read notifications:", err);
    }
  }, [kasir?.id]);

  // Load notifications dengan caching (hanya load jika belum pernah atau sudah 5 menit)
  const loadNotifications = useCallback(async () => {
    // Cek apakah perlu reload (jika belum pernah load atau sudah lebih dari 5 menit)
    const now = Date.now();
    if (lastLoadTime && (now - lastLoadTime) < 300000) { // 5 menit
      return; // Skip reload jika masih fresh
    }

    setLoading(true);
    try {
      const { data } = await api.get("/notifikasi");

      // Load read status dari localStorage
      const readIds = getReadNotifications();

      const notifs = (data || []).map((t) => ({
        id: t.id,
        type: t.tipe || "info",
        title: t.judul,
        message: t.pesan,
        time: t.created_at,
        read: t.dibaca || readIds.includes(t.id),
        icon: t.tipe === "stok" ? "inventory_2" : t.tipe === "transaksi" ? "receipt_long" : t.tipe === "pembayaran" ? "account_balance_wallet" : "notifications",
        color: t.tipe === "stok" ? "text-error" : t.tipe === "transaksi" ? "text-primary" : t.tipe === "pembayaran" ? "text-secondary" : "text-primary",
        bgColor: t.tipe === "stok" ? "bg-error/20" : t.tipe === "transaksi" ? "bg-primary-container/20" : t.tipe === "pembayaran" ? "bg-secondary-container/20" : "bg-primary-container/20",
        cabang: null,
      }));

      setNotifications(notifs);
      setLastLoadTime(now);
    } catch (err) {
      console.error("Error loading notifications:", err);
    } finally {
      setLoading(false);
    }
  }, [lastLoadTime, getReadNotifications]);

  useEffect(() => {
    if (kasir) {
      loadNotifications();
    }
  }, [kasir, loadNotifications]);

  // Memoize filtered notifications
  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === "semua") return true;
      if (filter === "belum") return !n.read;
      if (filter === "sudah") return n.read;
      return true;
    });
  }, [notifications, filter]);

  const markAsRead = useCallback((id) => {
    setNotifications((prev) => {
      const updated = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      // Save ke localStorage
      const readIds = updated.filter(n => n.read).map(n => n.id);
      saveReadNotifications(readIds);
      return updated;
    });
  }, [saveReadNotifications]);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, read: true }));
      // Save ke localStorage
      const readIds = updated.map(n => n.id);
      saveReadNotifications(readIds);
      return updated;
    });
  }, [saveReadNotifications]);

  // Memoize getTimeAgo function
  const getTimeAgo = useCallback((dateString) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Baru saja";
    if (diffMins < 60) return `${diffMins} menit lalu`;
    if (diffHours < 24) return `${diffHours} jam lalu`;
    if (diffDays < 7) return `${diffDays} hari lalu`;
    return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  }, []);

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-[100dvh] animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header Banner */}
      <section className="mb-lg relative overflow-hidden rounded-xl shadow-md group">
        <div className="absolute inset-0 bg-gradient-to-r from-primary to-secondary transition-transform duration-700 group-hover:scale-105"></div>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
        <div className="relative p-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-white">
          <div>
            <h2 className="text-headline-lg font-bold mb-1 flex items-center gap-3">
              <span className="material-symbols-outlined text-[36px] animate-pulse">notifications_active</span>
              Pusat Notifikasi
            </h2>
            <p className="text-body-lg text-white/90">Pantau aktivitas transaksi dan pembaruan sistem secara real-time.</p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-md mb-lg">
        <div className="bg-surface-container-lowest p-3 md:p-md rounded-lg md:rounded-xl shadow-sm border border-outline-variant/30 hover:shadow-md hover:border-primary/50 hover:-translate-y-1 transition-all duration-300 flex items-center gap-3 md:gap-4 group">
          <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 group-hover:bg-primary group-hover:text-white transition-all duration-300 shrink-0">
            <span className="material-symbols-outlined text-[24px] md:text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>notifications</span>
          </div>
          <div>
            <p className="text-title-lg md:text-headline-lg font-bold text-on-surface leading-tight">{notifications.length}</p>
            <p className="text-label-sm md:text-label-md text-on-surface-variant font-medium">Total Notifikasi</p>
          </div>
        </div>
        <div className="bg-surface-container-lowest p-3 md:p-md rounded-lg md:rounded-xl shadow-sm border border-outline-variant/30 hover:shadow-md hover:border-secondary/50 hover:-translate-y-1 transition-all duration-300 flex items-center gap-3 md:gap-4 group">
          <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-secondary/10 text-secondary flex items-center justify-center group-hover:scale-110 group-hover:bg-secondary group-hover:text-white transition-all duration-300 shrink-0">
            <span className="material-symbols-outlined text-[24px] md:text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>mark_email_unread</span>
          </div>
          <div>
            <p className="text-title-lg md:text-headline-lg font-bold text-on-surface leading-tight">{notifications.filter((n) => !n.read).length}</p>
            <p className="text-label-sm md:text-label-md text-on-surface-variant font-medium">Belum Dibaca</p>
          </div>
        </div>
        <div className="bg-surface-container-lowest p-3 md:p-md rounded-lg md:rounded-xl shadow-sm border border-outline-variant/30 hover:shadow-md hover:border-tertiary/50 hover:-translate-y-1 transition-all duration-300 flex items-center gap-3 md:gap-4 group">
          <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-tertiary/10 text-tertiary flex items-center justify-center group-hover:scale-110 group-hover:bg-tertiary group-hover:text-white transition-all duration-300 shrink-0">
            <span className="material-symbols-outlined text-[24px] md:text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>done_all</span>
          </div>
          <div>
            <p className="text-title-lg md:text-headline-lg font-bold text-on-surface leading-tight">{notifications.filter((n) => n.read).length}</p>
            <p className="text-label-sm md:text-label-md text-on-surface-variant font-medium">Sudah Dibaca</p>
          </div>
        </div>
      </div>

      {/* Filter & Actions */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 mb-md">
        <div className="flex overflow-x-auto scrollbar-hide gap-1 p-1 bg-surface-container-low rounded-lg md:rounded-xl border border-outline-variant/30 shadow-inner w-full md:w-auto">
          {[
            { id: "semua", label: "Semua", icon: "filter_list" },
            { id: "belum", label: "Belum Dibaca", icon: "mark_email_unread" },
            { id: "sudah", label: "Sudah Dibaca", icon: "done_all" },
          ].map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`flex items-center justify-center gap-1.5 md:gap-2 px-3 py-2 md:px-4 md:py-2 rounded-lg md:rounded-lg text-label-sm md:text-label-md font-bold transition-all duration-300 whitespace-nowrap flex-1 md:flex-none ${
                  active
                    ? "bg-primary text-white shadow-md transform md:scale-[1.02]"
                    : "text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined" style={{ fontSize: "18px", fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}>
                  {f.icon}
                </span>
                {f.label}
              </button>
            );
          })}
        </div>
        {notifications.filter((n) => !n.read).length > 0 && (
          <button
            onClick={markAllAsRead}
            className="flex items-center justify-center gap-2 px-4 py-2.5 md:px-5 md:py-2.5 bg-secondary text-white rounded-lg text-label-md font-bold hover:shadow-lg hover:bg-secondary/90 hover:-translate-y-0.5 transition-all duration-300 w-full md:w-auto"
          >
            <span className="material-symbols-outlined" style={{ fontSize: "20px", fontVariationSettings: "'FILL' 1" }}>done_all</span>
            Tandai Semua Dibaca
          </button>
        )}
      </div>

      {/* Notification List */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 overflow-hidden transition-all duration-300 hover:shadow-md">
        <div className="p-md bg-surface-container/50 border-b border-outline-variant/20 flex items-center justify-between">
          <h3 className="text-title-md font-bold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>list_alt</span>
            Daftar Notifikasi
          </h3>
          <span className="text-label-sm font-bold px-3 py-1 bg-surface-container-high rounded-full text-on-surface-variant">{filtered.length} notifikasi</span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
            <LoadingDots size="lg" className="text-primary my-4 mx-auto" />
            <p className="text-label-md font-medium animate-pulse">Memuat notifikasi terbaru...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant/70">
            <div className="w-24 h-24 bg-surface-container rounded-full flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-5xl">notifications_off</span>
            </div>
            <p className="text-title-md font-bold text-on-surface-variant mb-1">Tidak Ada Notifikasi</p>
            <p className="text-body-sm">Belum ada notifikasi yang sesuai dengan filter Anda.</p>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/10">
            {filtered.map((notif) => (
              <div
                key={notif.id}
                onClick={() => !notif.read && markAsRead(notif.id)}
                className={`p-md transition-all duration-300 cursor-pointer group hover:bg-surface-container-lowest relative overflow-hidden ${
                  !notif.read ? "bg-primary/5 hover:bg-primary/10" : "bg-transparent"
                }`}
              >
                {!notif.read && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r-full shadow-[0_0_8px_rgba(15,82,56,0.8)]"></div>
                )}
                <div className="flex gap-4">
                  <div className={`w-14 h-14 rounded-xl ${!notif.read ? 'bg-primary text-white shadow-md' : 'bg-surface-container-high text-on-surface-variant'} flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3`}>
                    <span className="material-symbols-outlined" style={{ fontSize: "28px", fontVariationSettings: "'FILL' 1" }}>
                      {notif.icon}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4 className={`text-label-md ${!notif.read ? "font-bold text-on-surface" : "text-on-surface-variant"}`}>
                        {notif.title}
                      </h4>
                    </div>
                    <p className={`text-body-md mb-2 ${!notif.read ? "text-on-surface font-medium" : "text-on-surface-variant"}`}>{notif.message}</p>
                    <div className="flex items-center gap-3 text-label-sm text-on-surface-variant/80 font-medium">
                      <div className="flex items-center gap-1 bg-surface-container px-2 py-0.5 rounded-md">
                        <span className="material-symbols-outlined" style={{ fontSize: "14px" }}>schedule</span>
                        <span>{getTimeAgo(notif.time)}</span>
                      </div>
                      {notif.cabang && (
                        <div className="flex items-center gap-1 bg-surface-container px-2 py-0.5 rounded-md">
                          <span className="material-symbols-outlined" style={{ fontSize: "14px" }}>store</span>
                          <span className="truncate max-w-[120px]">{notif.cabang}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
