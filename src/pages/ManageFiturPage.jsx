import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { fetchPengaturan, updatePengaturan } from "../services/productService";
import LoadingDots from "../components/LoadingDots";

const ToggleSwitch = ({ checked, onChange, label, description }) => (
  <div className="flex items-center justify-between p-sm border border-outline-variant/30 rounded-lg hover:bg-surface-container-lowest transition-colors">
    <div>
      <p className="text-label-md text-on-surface font-semibold">{label}</p>
      {description && <p className="text-label-sm text-on-surface-variant">{description}</p>}
    </div>
    <label className="relative inline-flex items-center cursor-pointer">
      <input type="checkbox" className="sr-only peer" checked={checked} onChange={onChange} />
      <div className="w-11 h-6 bg-surface-container-highest peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
    </label>
  </div>
);

export default function ManageFiturPage() {
  const { kasir } = useAuth();
  const isAdmin = kasir?.role === "admin";

  const [modeCabangAktif, setModeCabangAktif] = useState(true);
  const [appMode, setAppMode] = useState("retail");
  const [modeMemberAktif, setModeMemberAktif] = useState(false);
  const [modeBarcodeAktif, setModeBarcodeAktif] = useState(false);
  
  const [licenseTier, setLicenseTier] = useState("basic");
  const [saving, setSaving] = useState(false);
  const [pesan, setPesan] = useState({ text: "", type: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchPengaturan();
        setModeCabangAktif(data.mode_cabang_aktif ?? true);
        setAppMode(data.app_mode || "retail");
        setModeMemberAktif(data.mode_member_aktif ?? false);
        setModeBarcodeAktif(data.mode_barcode_aktif ?? false);
        setLicenseTier(data.license_tier || "basic");
      } catch (error) {
        console.error("Gagal memuat pengaturan:", error);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setPesan({ text: "", type: "" });
    try {
      await updatePengaturan({
        mode_cabang_aktif: modeCabangAktif,
        app_mode: appMode,
        mode_member_aktif: modeMemberAktif,
        mode_barcode_aktif: modeBarcodeAktif
      });
      setPesan({ text: "Fitur berhasil diperbarui!", type: "success" });
      setTimeout(() => setPesan({ text: "", type: "" }), 3000);
    } catch (err) {
      setPesan({ text: `Gagal menyimpan: ${err.message}`, type: "error" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-on-surface">Memuat pengaturan fitur...</div>;

  const isProOrVip = ["pro", "vip"].includes(licenseTier);

  if (!isAdmin) {
    return <div className="p-8 text-center text-error">Anda tidak memiliki akses ke halaman ini.</div>;
  }

  if (!isProOrVip) {
    return (
      <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-screen">
        <div className="bg-error/10 border border-error/30 text-error p-6 rounded-xl flex flex-col items-center justify-center text-center">
          <span className="material-symbols-outlined text-[48px] mb-4">lock</span>
          <h2 className="text-title-lg font-bold mb-2">Akses Ditolak</h2>
          <p className="text-body-md">Halaman Manajemen Fitur hanya tersedia untuk lisensi Pro dan VIP.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-screen animate-in fade-in slide-in-from-bottom-4 duration-500">
      <section className="mb-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-primary p-6 md:p-8 rounded-2xl shadow-sm relative overflow-hidden mb-lg">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
          
          <div className="relative z-10">
            <h2 className="text-display-sm text-on-primary font-bold flex items-center gap-3 tracking-tight">
              <span className="material-symbols-outlined text-on-primary text-[40px]" style={{ fontVariationSettings: "'FILL' 1" }}>extension</span>
              Manage Fitur
              <span className="bg-white/20 text-white text-[12px] px-2 py-1 rounded-md font-bold uppercase tracking-wide border border-white/30">Pro / VIP</span>
            </h2>
            <p className="text-body-lg text-white/90 mt-2 max-w-2xl leading-relaxed">
              Pilih dan aktifkan modul ekstra sesuai dengan kebutuhan bisnis Anda.
            </p>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/20 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ToggleSwitch
              label="Multi Cabang"
              description="Aktifkan jika warung/toko Anda memiliki banyak cabang."
              checked={modeCabangAktif}
              onChange={(e) => setModeCabangAktif(e.target.checked)}
            />

            <div className="flex items-center justify-between p-sm border border-outline-variant/30 rounded-lg hover:bg-surface-container-lowest transition-colors">
              <div>
                <p className="text-label-md text-on-surface font-semibold">Mode Restoran</p>
                <p className="text-label-sm text-on-surface-variant">Aktifkan meja, KDS dapur, dan mode Resto.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={appMode === 'resto'} 
                  onChange={(e) => setAppMode(e.target.checked ? 'resto' : 'retail')} 
                />
                <div className="w-11 h-6 bg-surface-container-highest peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>

            <ToggleSwitch
              label="Member Loyalti"
              description="Aktifkan menu pelanggan dan poin."
              checked={modeMemberAktif}
              onChange={(e) => setModeMemberAktif(e.target.checked)}
            />

            <ToggleSwitch
              label="Scanner Barcode"
              description="Aktifkan fitur pencarian produk menggunakan scanner barcode."
              checked={modeBarcodeAktif}
              onChange={(e) => setModeBarcodeAktif(e.target.checked)}
            />
          </div>

          <div className="flex items-center gap-4 pt-4 border-t border-outline-variant/10">
            <button
              onClick={handleSave}
              disabled={saving}
              className="py-2.5 px-6 bg-primary text-on-primary rounded-lg text-label-md font-bold flex items-center gap-2 hover:opacity-90 transition-all shadow-md disabled:opacity-50"
            >
              {saving ? <LoadingDots size="sm" /> : <span className="material-symbols-outlined text-[18px]">save</span>}
              {saving ? "Menyimpan..." : "Simpan Pengaturan"}
            </button>
            {pesan.text && (
              <span className={`text-label-md ${pesan.type === 'success' ? 'text-green-600' : 'text-error'}`}>
                {pesan.text}
              </span>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
