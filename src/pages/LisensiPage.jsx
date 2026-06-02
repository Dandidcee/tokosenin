import { useState, useEffect } from "react";
import api from "../lib/axios";

export default function LisensiPage() {
  const [pengaturan, setPengaturan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [licenseKey, setLicenseKey] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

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

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    setError(null);
    try {
      const { data } = await api.post("/settings/license", { license_key: licenseKey });
      setMessage(data.message || "Lisensi berhasil diperbarui.");
      setLicenseKey("");
      fetchSettings();
    } catch (err) {
      setError(err.response?.data?.message || "Gagal memperbarui lisensi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-on-surface">Memuat informasi lisensi...</div>;

  const tierColors = {
    basic: "bg-surface-variant text-on-surface-variant",
    standard: "bg-primary/20 text-primary",
    pro: "bg-tertiary/20 text-tertiary",
    vip: "bg-error/20 text-error font-bold"
  };
  const currentTier = pengaturan?.license_tier || "basic";

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-6">
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 p-6">
        <div className="flex items-center justify-between border-b border-outline-variant/20 pb-4 mb-6">
          <h2 className="text-headline-md font-bold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">workspace_premium</span>
            Informasi Lisensi
          </h2>
          <span className={`px-4 py-1.5 rounded-full text-label-md capitalize ${tierColors[currentTier]}`}>
            {currentTier} Tier
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div>
            <p className="text-label-md text-on-surface-variant mb-1">Status Lisensi</p>
            <p className="text-body-lg font-medium text-on-surface flex items-center gap-2">
              {pengaturan?.license_valid ? (
                <><span className="material-symbols-outlined text-green-500">check_circle</span> Aktif</>
              ) : (
                <><span className="material-symbols-outlined text-error">cancel</span> Tidak Aktif / Kadaluarsa</>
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
          <div>
            <p className="text-label-md text-on-surface-variant mb-1">Batas Kasir</p>
            <p className="text-body-lg font-medium text-on-surface">{pengaturan?.limits?.max_kasir || 0} Akun</p>
          </div>
          <div>
            <p className="text-label-md text-on-surface-variant mb-1">Mode Restoran (Dapur)</p>
            <p className="text-body-lg font-medium text-on-surface">
              {pengaturan?.limits?.resto_unlocked ? "Terbuka (Unlocked)" : "Terkunci"}
            </p>
          </div>
        </div>

        <div className="bg-surface-container p-6 rounded-lg">
          <h3 className="text-title-md font-semibold text-on-surface mb-4">Perbarui Lisensi</h3>
          <form onSubmit={handleUpdate} className="flex gap-4">
            <input 
              type="text" 
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              placeholder="Masukkan License Key (JWT Token)" 
              className="flex-1 h-12 rounded-lg bg-surface-container-lowest text-body-md px-4 focus:outline-none focus:ring-2 focus:ring-primary border border-outline-variant/30"
              required
            />
            <button 
              type="submit" 
              disabled={submitting}
              className="h-12 bg-primary text-on-primary px-6 rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {submitting ? "Memproses..." : "Aktifkan"}
            </button>
          </form>
          {message && <p className="mt-4 text-green-600 bg-green-50 p-3 rounded-lg flex items-center gap-2"><span className="material-symbols-outlined">info</span>{message}</p>}
          {error && <p className="mt-4 text-error bg-error/10 p-3 rounded-lg flex items-center gap-2"><span className="material-symbols-outlined">error</span>{error}</p>}
        </div>
      </div>
    </div>
  );
}
