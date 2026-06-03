import { useState, useEffect } from "react";
import api from "../lib/axios";

const TIER_INFO = {
  basic:    { label: "Basic",    color: "bg-surface-variant text-on-surface-variant",                  icon: "star_outline" },
  standard: { label: "Standard", color: "bg-primary/20 text-primary",                                   icon: "star_half" },
  pro:      { label: "Pro",      color: "bg-tertiary/20 text-tertiary",                                  icon: "star" },
  vip:      { label: "VIP",      color: "bg-gradient-to-r from-amber-200 to-yellow-400 text-amber-900", icon: "workspace_premium" },
};

export default function LisensiPage() {
  const [pengaturan, setPengaturan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [licenseKey, setLicenseKey] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  // Preview state dari verify-license
  const [preview, setPreview] = useState(null); // { valid, action, currentTier, newTier, expiresAt }

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data } = await api.get("/settings");
      setPengaturan(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Step 1: Verify dulu (preview)
  const handleVerify = async (e) => {
    e.preventDefault();
    if (!licenseKey.trim()) return;
    setVerifying(true);
    setPreview(null);
    setError(null);
    setMessage(null);
    try {
      const { data } = await api.post("/settings/verify-license", { license_key: licenseKey });
      setPreview(data);
    } catch (err) {
      setError(err.response?.data?.message || "License key tidak valid atau sudah kadaluarsa.");
    } finally {
      setVerifying(false);
    }
  };

  // Step 2: Apply license key setelah konfirmasi preview
  const handleApply = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const { data } = await api.post("/settings/license", { license_key: licenseKey });
      setMessage(data.message || "Lisensi berhasil diperbarui.");
      setLicenseKey("");
      setPreview(null);
      fetchSettings();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal memperbarui lisensi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-on-surface">Memuat informasi lisensi...</div>;

  const currentTier = pengaturan?.license_tier || "basic";
  const currentTierInfo = TIER_INFO[currentTier] || TIER_INFO.basic;

  const actionInfo = {
    upgrade:   { label: "Upgrade",   color: "text-green-600 bg-green-50",  icon: "arrow_upward" },
    downgrade: { label: "Downgrade", color: "text-red-600 bg-red-50",      icon: "arrow_downward" },
    extension: { label: "Perpanjang",color: "text-primary bg-primary/10",  icon: "autorenew" },
  };

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-8 space-y-6 min-h-[100dvh] animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* ===== INFO LISENSI AKTIF ===== */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 p-6">
        <div className="flex items-center justify-between border-b border-outline-variant/20 pb-4 mb-6">
          <h2 className="text-headline-md font-bold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">workspace_premium</span>
            Informasi Lisensi
          </h2>
          <span className={`px-4 py-1.5 rounded-full text-label-md capitalize font-semibold ${currentTierInfo.color}`}>
            <span className="material-symbols-outlined text-[16px] align-middle mr-1" style={{ fontVariationSettings: "'FILL' 1" }}>{currentTierInfo.icon}</span>
            {currentTierInfo.label}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-2">
          <div>
            <p className="text-label-md text-on-surface-variant mb-1">Status Lisensi</p>
            <p className="text-body-lg font-medium text-on-surface flex items-center gap-2">
              {pengaturan?.license_valid ? (
                <><span className="material-symbols-outlined text-green-500" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span> Aktif</>
              ) : (
                <><span className="material-symbols-outlined text-error" style={{ fontVariationSettings: "'FILL' 1" }}>cancel</span> Tidak Aktif / Kadaluarsa</>
              )}
            </p>
          </div>

          {pengaturan?.license_expiry && (
            <div>
              <p className="text-label-md text-on-surface-variant mb-1">Berlaku Sampai</p>
              <p className="text-body-lg font-medium text-on-surface">
                {new Date(pengaturan.license_expiry).toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
          )}

          {pengaturan?.client_name && (
            <div>
              <p className="text-label-md text-on-surface-variant mb-1">Nama Client</p>
              <p className="text-body-lg font-medium text-on-surface">{pengaturan.client_name}</p>
            </div>
          )}

          <div>
            <p className="text-label-md text-on-surface-variant mb-1">Batas Kasir</p>
            <p className="text-body-lg font-medium text-on-surface">{pengaturan?.limits?.max_kasir ?? 0} Akun</p>
          </div>

          <div>
            <p className="text-label-md text-on-surface-variant mb-1">Batas Admin</p>
            <p className="text-body-lg font-medium text-on-surface">{pengaturan?.limits?.max_admin ?? 0} Akun</p>
          </div>

          <div>
            <p className="text-label-md text-on-surface-variant mb-1">Mode Restoran</p>
            <p className="text-body-lg font-medium text-on-surface flex items-center gap-2">
              {pengaturan?.limits?.resto_unlocked ? (
                <><span className="material-symbols-outlined text-green-500" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span> Terbuka</>
              ) : (
                <><span className="material-symbols-outlined text-error" style={{ fontVariationSettings: "'FILL' 1" }}>lock</span> Terkunci</>
              )}
            </p>
          </div>

          <div>
            <p className="text-label-md text-on-surface-variant mb-1">Multi Cabang</p>
            <p className="text-body-lg font-medium text-on-surface flex items-center gap-2">
              {pengaturan?.limits?.multi_cabang ? (
                <><span className="material-symbols-outlined text-green-500" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span> Terbuka</>
              ) : (
                <><span className="material-symbols-outlined text-error" style={{ fontVariationSettings: "'FILL' 1" }}>lock</span> Terkunci</>
              )}
            </p>
          </div>

          <div>
            <p className="text-label-md text-on-surface-variant mb-1">Barcode Scanner</p>
            <p className="text-body-lg font-medium text-on-surface flex items-center gap-2">
              {pengaturan?.limits?.barcode ? (
                <><span className="material-symbols-outlined text-green-500" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span> Terbuka</>
              ) : (
                <><span className="material-symbols-outlined text-error" style={{ fontVariationSettings: "'FILL' 1" }}>lock</span> Terkunci</>
              )}
            </p>
          </div>

          <div>
            <p className="text-label-md text-on-surface-variant mb-1">Program Member</p>
            <p className="text-body-lg font-medium text-on-surface flex items-center gap-2">
              {pengaturan?.limits?.member_diskon ? (
                <><span className="material-symbols-outlined text-green-500" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span> Terbuka</>
              ) : (
                <><span className="material-symbols-outlined text-error" style={{ fontVariationSettings: "'FILL' 1" }}>lock</span> Terkunci</>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* ===== PERBARUI LISENSI ===== */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 p-6">
        <h3 className="text-title-lg font-bold text-on-surface mb-1 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">key</span>
          Perbarui / Aktifkan Lisensi
        </h3>
        <p className="text-body-sm text-on-surface-variant mb-6">
          Masukkan License Key baru untuk memperpanjang atau upgrade paket lisensi Anda.
        </p>

        {/* Step 1: Input & Verify */}
        {!preview && (
          <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-4">
            <input
              type="text"
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              placeholder="Masukkan License Key"
              className="flex-1 h-12 rounded-lg bg-surface-container text-body-md px-4 focus:outline-none focus:ring-2 focus:ring-primary border border-outline-variant/30 text-on-surface"
              required
            />
            <button
              type="submit"
              disabled={verifying || !licenseKey.trim()}
              className="h-12 bg-primary text-on-primary px-6 rounded-lg font-medium hover:opacity-90 transition-colors disabled:opacity-50 flex items-center gap-2 shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">search</span>
              {verifying ? "Memeriksa..." : "Periksa Key"}
            </button>
          </form>
        )}

        {/* Step 2: Preview sebelum apply */}
        {preview && (
          <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="bg-surface-container p-5 rounded-xl border border-outline-variant/20 space-y-4">
              <h4 className="text-title-md font-semibold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">info</span>
                Detail License Key
              </h4>

              {/* Action badge */}
              {preview.action && actionInfo[preview.action] && (
                <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-label-md font-semibold ${actionInfo[preview.action].color}`}>
                  <span className="material-symbols-outlined text-[16px]">{actionInfo[preview.action].icon}</span>
                  {actionInfo[preview.action].label}
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-label-sm text-on-surface-variant">Tier Saat Ini</p>
                  <p className="font-semibold text-on-surface capitalize">{preview.currentTier}</p>
                </div>
                <div>
                  <p className="text-label-sm text-on-surface-variant">Tier Baru</p>
                  <p className="font-semibold text-on-surface capitalize">{preview.newTier}</p>
                </div>
                {preview.expiresAt && (
                  <div>
                    <p className="text-label-sm text-on-surface-variant">Berlaku Sampai</p>
                    <p className="font-semibold text-on-surface">
                      {new Date(preview.expiresAt).toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleApply}
                disabled={submitting}
                className="flex-1 h-12 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                {submitting ? "Mengaktifkan..." : "Aktifkan Sekarang"}
              </button>
              <button
                onClick={() => { setPreview(null); setLicenseKey(""); }}
                className="h-12 px-6 bg-surface-container text-on-surface rounded-lg font-medium hover:bg-surface-container-high transition-colors"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        {message && (
          <div className="mt-4 p-3 bg-green-50 text-green-800 rounded-lg flex items-center gap-2 text-body-sm">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
            {message}
          </div>
        )}
        {error && (
          <div className="mt-4 p-3 bg-error/10 text-error rounded-lg flex items-center gap-2 text-body-sm">
            <span className="material-symbols-outlined">error</span>
            {error}
          </div>
        )}
      </div>

      {/* ===== BELUM PUNYA LISENSI ===== */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 p-6">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="w-12 h-12 bg-primary-container text-primary rounded-xl flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[26px]">shopping_cart</span>
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h3 className="text-title-md font-bold text-on-surface mb-1">Belum memiliki lisensi?</h3>
            <p className="text-label-md text-on-surface-variant">
              Dapatkan lisensi resmi Toko Senin POS dan nikmati semua fitur premium untuk mengembangkan bisnis Anda.
            </p>
          </div>
          <a
            href="https://tokosenin.com"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 flex items-center gap-2 px-6 h-11 bg-primary text-on-primary rounded-xl font-bold text-label-md hover:bg-primary/90 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">open_in_new</span>
            Beli Lisensi
          </a>
        </div>
      </div>
    </main>
  );
}
