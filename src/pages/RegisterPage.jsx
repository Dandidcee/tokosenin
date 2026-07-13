import { useState } from "react";
import api from "../lib/axios";
import LoadingDots from "../components/LoadingDots";

export default function RegisterPage({ onBackToLogin }) {
  const [step, setStep] = useState(1); // 1 = info akun, 2 = info toko & lisensi

  // Step 1
  const [namaLengkap, setNamaLengkap] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Step 2
  const [namaToko, setNamaToko] = useState("");
  const [licenseKey, setLicenseKey] = useState("");
  const [licensePreview, setLicensePreview] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleStep1 = (e) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Konfirmasi password tidak cocok.");
      return;
    }
    if (password.length < 6) {
      setError("Password minimal 6 karakter.");
      return;
    }
    setStep(2);
  };

  const handleVerifyLicense = async () => {
    if (!licenseKey.trim()) return;
    setVerifying(true);
    setLicensePreview(null);
    setError(null);
    try {
      const { data } = await api.post("/auth/verify-license", { license_key: licenseKey });
      setLicensePreview(data);
    } catch (err) {
      setError(err.response?.data?.message || "License key tidak valid atau sudah kadaluarsa.");
    } finally {
      setVerifying(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post("/auth/register", {
        nama_lengkap: namaLengkap,
        username,
        email,
        password,
        nama_toko: namaToko,
        license_key: licenseKey,
      });
      setSuccess("Akun berhasil dibuat! Silakan login dengan akun Anda.");
    } catch (err) {
      setError(err.response?.data?.message || "Gagal mendaftarkan akun. Periksa kembali data Anda.");
    } finally {
      setLoading(false);
    }
  };

  const TIER_LABEL = { basic: "Basic", standard: "Standard", pro: "Pro", vip: "VIP" };

  return (
    <div className="h-screen flex bg-surface overflow-hidden">
      {/* Bagian Kiri: Form Register */}
      <div className="w-full md:w-[55%] lg:w-[50%] flex flex-col items-center p-6 sm:p-12 bg-surface-container-lowest relative z-10 animate-in fade-in slide-in-from-left-8 duration-700 border-r border-outline-variant/10 overflow-y-auto">
        <div className="w-full max-w-sm py-8">
          {/* Brand */}
          <div className="flex items-center mb-10">
            <img src="/logos/logo-tulisan.png" alt="Toko Senin" className="h-28 object-contain" style={{ mixBlendMode: 'multiply' }} />
          </div>

          {/* Judul */}
          <div className="mb-6">
            <h2 className="text-headline-md font-bold text-on-surface mb-1">Daftar Toko Baru</h2>
            <p className="text-body-md text-on-surface-variant">
              {step === 1 ? "Isi informasi akun Admin Toko Anda." : "Lengkapi data toko dan aktifkan lisensi."}
            </p>
          </div>

          {/* Step Indicator */}
          <div className="flex items-center gap-2 mb-8">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-label-md transition-all ${step === 1 ? "bg-primary text-on-primary" : "bg-primary text-on-primary"}`}>
              {step > 1 ? <span className="material-symbols-outlined text-[18px]">check</span> : "1"}
            </div>
            <div className={`flex-1 h-0.5 rounded-full transition-all ${step > 1 ? "bg-primary" : "bg-outline-variant/30"}`}></div>
            <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-label-md transition-all ${step === 2 ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface-variant"}`}>
              2
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-5 p-3 bg-error-container text-on-error-container text-body-sm rounded-lg flex items-start gap-2 animate-in fade-in slide-in-from-top-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <p>{error}</p>
            </div>
          )}

          {/* Success */}
          {success ? (
            <div className="text-center space-y-5 animate-in fade-in zoom-in-95 duration-300">
              <div className="w-16 h-16 bg-primary text-on-primary rounded-full flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-[36px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
              </div>
              <h3 className="text-title-lg font-bold text-on-surface">Pendaftaran Berhasil!</h3>
              <p className="text-body-md text-on-surface-variant">{success}</p>
              <button
                onClick={onBackToLogin}
                className="w-full h-12 rounded-xl font-bold text-label-lg bg-primary text-on-primary hover:bg-primary/90 transition-colors"
              >
                Masuk Sekarang
              </button>
            </div>
          ) : (
            <>
              {/* ===== STEP 1: Info Akun ===== */}
              {step === 1 && (
                <form onSubmit={handleStep1} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-label-md font-semibold text-on-surface-variant">Nama Lengkap</label>
                    <div className="relative group">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-primary transition-colors">badge</span>
                      <input
                        type="text" required value={namaLengkap}
                        onChange={(e) => setNamaLengkap(e.target.value)}
                        className="w-full h-12 pl-11 pr-4 rounded-xl border border-outline-variant/30 bg-surface-container-low text-body-md focus:outline-none focus:border-primary text-on-surface transition-colors"
                        placeholder="Nama pemilik / admin"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-label-md font-semibold text-on-surface-variant">Username</label>
                    <div className="relative group">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-primary transition-colors">person</span>
                      <input
                        type="text" required value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full h-12 pl-11 pr-4 rounded-xl border border-outline-variant/30 bg-surface-container-low text-body-md focus:outline-none focus:border-primary text-on-surface transition-colors"
                        placeholder="Username untuk login"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-label-md font-semibold text-on-surface-variant">Email</label>
                    <div className="relative group">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-primary transition-colors">mail</span>
                      <input
                        type="email" required value={email}
                        onChange={(e) => { e.target.setCustomValidity(""); setEmail(e.target.value); }}
                        onInvalid={(e) => e.target.setCustomValidity("Email wajib diisi")}
                        className="w-full h-12 pl-11 pr-4 rounded-xl border border-outline-variant/30 bg-surface-container-low text-body-md focus:outline-none focus:border-primary text-on-surface transition-colors"
                        placeholder="email@toko.com"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-label-md font-semibold text-on-surface-variant">Password</label>
                    <div className="relative group">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-primary transition-colors">lock</span>
                      <input
                        type="password" required minLength={6} value={password}
                        onChange={(e) => { e.target.setCustomValidity(""); setPassword(e.target.value); }}
                        onInvalid={(e) => e.target.setCustomValidity("Password wajib diisi (minimal 6 karakter)")}
                        className="w-full h-12 pl-11 pr-4 rounded-xl border border-outline-variant/30 bg-surface-container-low text-body-md focus:outline-none focus:border-primary text-on-surface transition-colors"
                        placeholder="Minimal 6 karakter"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-label-md font-semibold text-on-surface-variant">Konfirmasi Password</label>
                    <div className="relative group">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-primary transition-colors">lock_clock</span>
                      <input
                        type="password" required value={confirmPassword}
                        onChange={(e) => { e.target.setCustomValidity(""); setConfirmPassword(e.target.value); }}
                        onInvalid={(e) => e.target.setCustomValidity("Konfirmasi Password wajib diisi")}
                        className="w-full h-12 pl-11 pr-4 rounded-xl border border-outline-variant/30 bg-surface-container-low text-body-md focus:outline-none focus:border-primary text-on-surface transition-colors"
                        placeholder="Ulangi password"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full h-12 mt-2 rounded-xl font-bold text-label-lg flex items-center justify-center gap-2 transition-colors bg-primary hover:bg-primary/90 text-on-primary"
                  >
                    Lanjut <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>arrow_forward</span>
                  </button>
                </form>
              )}

              {/* ===== STEP 2: Info Toko & Lisensi ===== */}
              {step === 2 && (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-label-md font-semibold text-on-surface-variant">Nama Toko</label>
                    <div className="relative group">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-primary transition-colors">store</span>
                      <input
                        type="text" required value={namaToko}
                        onChange={(e) => { e.target.setCustomValidity(""); setNamaToko(e.target.value); }}
                        onInvalid={(e) => e.target.setCustomValidity("Nama Toko wajib diisi")}
                        className="w-full h-12 pl-11 pr-4 rounded-xl border border-outline-variant/30 bg-surface-container-low text-body-md focus:outline-none focus:border-primary text-on-surface transition-colors"
                        placeholder="Nama toko Anda"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-label-md font-semibold text-on-surface-variant">License Key</label>
                    <div className="flex gap-2">
                      <div className="relative group flex-1">
                        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-primary transition-colors">key</span>
                        <input
                          type="text" required value={licenseKey}
                          onChange={(e) => { e.target.setCustomValidity(""); setLicenseKey(e.target.value); setLicensePreview(null); }}
                          onInvalid={(e) => e.target.setCustomValidity("License Key wajib diisi")}
                          className="w-full h-12 pl-11 pr-4 rounded-xl border border-outline-variant/30 bg-surface-container-low text-body-md focus:outline-none focus:border-primary text-on-surface transition-colors font-mono text-sm"
                          placeholder="XXXX-XXXX-XXXX-XXXX"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleVerifyLicense}
                        disabled={verifying || !licenseKey.trim()}
                        className="h-12 px-4 rounded-xl font-semibold text-label-sm bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors disabled:opacity-50 border border-outline-variant/30 shrink-0"
                      >
                        {verifying ? <LoadingDots size="sm" /> : "Periksa"}
                      </button>
                    </div>
                  </div>

                  {/* Preview License */}
                  {licensePreview && (
                    <div className="p-4 bg-primary-container/40 rounded-xl border border-primary/20 space-y-2 animate-in fade-in duration-200">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px] text-primary">verified</span>
                        <span className="text-label-md font-bold text-primary">License Valid</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-label-sm text-on-surface-variant">
                        <div>
                          <p className="text-label-xs">Paket</p>
                          <p className="font-semibold text-on-surface capitalize">{TIER_LABEL[licensePreview.tier] || licensePreview.tier}</p>
                        </div>
                        {licensePreview.expiresAt && (
                          <div>
                            <p className="text-label-xs">Berlaku sampai</p>
                            <p className="font-semibold text-on-surface">
                              {new Date(licensePreview.expiresAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => { setStep(1); setError(null); }}
                      className="h-12 px-5 rounded-xl font-semibold text-label-md bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px] align-middle">arrow_back</span>
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 h-12 rounded-xl font-bold text-label-lg flex items-center justify-center gap-2 transition-colors bg-primary hover:bg-primary/90 text-on-primary disabled:opacity-60"
                    >
                      {loading ? <LoadingDots size="sm" /> : "Daftar Sekarang"}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          {/* Footer */}
          {!success && (
            <div className="mt-8 text-center border-t border-outline-variant/20 pt-5">
              <p className="text-label-sm text-on-surface-variant">
                Sudah punya akun?{" "}
                <button onClick={onBackToLogin} className="text-primary font-bold hover:text-primary/80 transition-colors">
                  Masuk di sini
                </button>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bagian Kanan: Visual Branding */}
      <div className="hidden md:flex md:w-[45%] lg:w-[50%] bg-primary relative overflow-hidden items-center justify-center animate-in fade-in duration-1000">
        <div className="absolute inset-0 bg-primary z-0"></div>
        <div className="absolute top-0 right-0 w-1/2 h-full bg-[#0e4e3b] opacity-40 skew-x-[-15deg] origin-top-right z-0"></div>
        <div className="absolute bottom-0 left-0 w-1/3 h-1/2 bg-white/5 opacity-50 skew-x-[20deg] origin-bottom-left z-0"></div>

        <div className="relative z-10 w-full max-w-md p-10 mx-8 text-on-primary">
          <h2 className="text-display-sm font-bold leading-[1.15] mb-6 tracking-tight">
            Mulai Kelola Bisnis Anda Hari Ini.
          </h2>
          <p className="text-title-md opacity-90 leading-relaxed mb-10 font-medium">
            Daftarkan toko Anda dan dapatkan akses penuh ke sistem POS modern dengan fitur lengkap.
          </p>

          <div className="space-y-4">
            {[
              { icon: "receipt_long",   label: "Kelola transaksi kasir real-time" },
              { icon: "monitoring",     label: "Laporan penjualan & keuntungan otomatis" },
              { icon: "inventory_2",    label: "Manajemen stok produk terpadu" },
              { icon: "workspace_premium", label: "Fitur premium sesuai paket lisensi" },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#0e4e3b] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px] text-on-primary">{item.icon}</span>
                </div>
                <span className="text-label-lg font-medium text-on-primary opacity-90">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="absolute bottom-6 left-0 w-full text-center z-10">
          <p className="text-label-sm text-on-primary opacity-60 font-medium tracking-wider">© {new Date().getFullYear()} Toko Senin POS. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
