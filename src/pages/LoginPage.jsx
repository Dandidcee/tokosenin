import { useState, useEffect } from "react";
import api from "../lib/axios";
import { useAuth } from "../context/AuthContext";
import LoadingDots from "../components/LoadingDots";

const TIER_LABEL = { basic: "Basic", standard: "Standard", pro: "Pro", vip: "VIP" };

// ─────────────────────────────────────────────
// Panel Kiri: Semua form Login (login/2fa/reset)
// ─────────────────────────────────────────────
function LoginPanel({ login, onShowForgot }) {
  const [view, setView] = useState("login");

  // Login fields
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 2FA fields
  const [tempToken, setTempToken] = useState(null);
  const [twoFaCode, setTwoFaCode] = useState("");
  const [twoFaLoading, setTwoFaLoading] = useState(false);
  const [twoFaError, setTwoFaError] = useState(null);

  // Forced Reset fields
  const [resetUsername, setResetUsername] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState(null);
  const [resetSuccess, setResetSuccess] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await api.post("/auth/login", { username, password });
      // Backend dapat meminta 2FA pada respons sukses (2xx) — cek di sini, bukan di catch
      if (response.data?.require_2fa) {
        setTempToken(response.data.temp_token);
        setView("2fa");
        return;
      }
      const { user, token, refresh_token } = response.data;
      login({ ...user, token, refresh_token, session: { access_token: token } });
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data;
      if (status === 403 && data?.require_reset) {
        setResetUsername(username);
        setOldPassword(password);
        setView("reset");
      } else if (data?.require_2fa) {
        setTempToken(data.temp_token);
        setView("2fa");
      } else {
        setError(data?.message || "Gagal login. Periksa username dan kata sandi Anda.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handle2FA = async (e) => {
    e.preventDefault();
    setTwoFaLoading(true);
    setTwoFaError(null);
    try {
      const response = await api.post("/auth/2fa/verify", { temp_token: tempToken, token: twoFaCode });
      const { user, token, refresh_token } = response.data;
      login({ ...user, token, refresh_token, session: { access_token: token } });
    } catch (err) {
      setTwoFaError(err.response?.data?.message || "Kode 2FA tidak valid.");
    } finally {
      setTwoFaLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    setResetError(null);
    setResetSuccess(null);
    try {
      await api.post("/auth/reset-password", {
        username: resetUsername,
        old_password: oldPassword,
        new_password: newPassword,
      });
      setResetSuccess("Password berhasil diperbarui! Silakan login.");
      setTimeout(() => {
        setView("login");
        setPassword("");
        setNewPassword("");
        setOldPassword("");
      }, 2500);
    } catch (err) {
      setResetError(err.response?.data?.message || "Gagal reset password.");
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm">
      {/* Brand */}
      <div className="flex items-center mb-6">
        <img src="/logos/logo-tulisan.png" alt="Toko Senin" className="h-20 md:h-24 object-contain" style={{ mixBlendMode: 'multiply' }} />
      </div>

      <div className="mb-7">
        <h2 className="text-headline-md font-bold text-on-surface mb-1">
          {view === "login" && "Selamat Datang"}
          {view === "2fa" && "Verifikasi Keamanan"}
          {view === "reset" && "Atur Ulang Password"}
        </h2>
        <p className="text-body-md text-on-surface-variant">
          {view === "login" && "Masuk ke sistem kasir Anda."}
          {view === "2fa" && "Masukkan 6 digit kode autentikator Anda."}
          {view === "reset" && "Admin mengharuskan Anda mengganti kata sandi."}
        </p>
      </div>

      {/* LOGIN */}
      {view === "login" && (
        <form onSubmit={handleLogin} className="space-y-4">
          {error && (
            <div className="p-3 bg-error-container text-on-error-container text-body-sm rounded-lg flex items-start gap-2 animate-in fade-in slide-in-from-top-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <p>{error}</p>
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-label-md font-semibold text-on-surface-variant">Username</label>
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-primary transition-colors">person</span>
              <input
                type="text" required value={username}
                onChange={(e) => { e.target.setCustomValidity(""); setUsername(e.target.value); }}
                onInvalid={(e) => e.target.setCustomValidity("Username wajib diisi")}
                className="w-full h-12 pl-11 pr-4 rounded-xl border border-outline-variant/30 bg-surface-container-low text-body-md focus:outline-none focus:border-primary text-on-surface transition-colors"
                placeholder="Masukkan username"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-label-md font-semibold text-on-surface-variant">Password</label>
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-primary transition-colors">lock</span>
              <input
                type="password" required value={password}
                onChange={(e) => { e.target.setCustomValidity(""); setPassword(e.target.value); }}
                onInvalid={(e) => e.target.setCustomValidity("Password wajib diisi")}
                className="w-full h-12 pl-11 pr-4 rounded-xl border border-outline-variant/30 bg-surface-container-low text-body-md focus:outline-none focus:border-primary text-on-surface transition-colors"
                placeholder="Masukkan password"
              />
            </div>
          </div>
          <button
            type="submit" disabled={loading}
            className={`w-full h-12 mt-2 rounded-xl font-bold text-label-lg flex items-center justify-center gap-2 transition-colors ${
              loading ? "bg-primary/70 cursor-not-allowed text-on-primary" : "bg-primary hover:bg-primary/90 text-on-primary"
            }`}
          >
            {loading ? <LoadingDots size="sm" /> : (
              <>Login <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>arrow_forward</span></>
            )}
          </button>
          <div className="mt-5 text-center border-t border-outline-variant/20 pt-5">
            <button type="button" onClick={onShowForgot}
              className="text-label-sm text-primary font-bold hover:text-primary/80 transition-colors">
              Lupa Password?
            </button>
          </div>
        </form>
      )}

      {/* 2FA */}
      {view === "2fa" && (
        <form onSubmit={handle2FA} className="space-y-4">
          <div className="p-4 bg-primary-container text-on-primary-container text-body-sm rounded-xl flex items-start gap-3 border border-primary/20">
            <span className="material-symbols-outlined text-[20px]">security</span>
            <p>Buka aplikasi Google Authenticator dan masukkan 6 digit kode.</p>
          </div>
          {twoFaError && (
            <div className="p-4 bg-error-container text-on-error-container text-body-sm rounded-xl flex items-start gap-3">
              <span className="material-symbols-outlined text-[20px]">error</span>
              <p>{twoFaError}</p>
            </div>
          )}
          <div className="space-y-2">
            <label className="text-label-md font-semibold text-on-surface-variant text-center block">Kode Autentikasi</label>
            <input
              type="text" inputMode="numeric" pattern="[0-9]*" maxLength={6}
              required value={twoFaCode}
              onChange={(e) => { e.target.setCustomValidity(""); setTwoFaCode(e.target.value.replace(/\D/g, "")); }}
              onInvalid={(e) => e.target.setCustomValidity("Kode Autentikasi wajib diisi")}
              className="w-full h-16 text-center text-display-sm tracking-[0.5em] rounded-xl border border-outline-variant/30 bg-surface-container-low focus:outline-none focus:border-primary text-on-surface transition-colors font-mono"
              placeholder="000000" autoFocus
            />
          </div>
          <button
            type="submit" disabled={twoFaLoading || twoFaCode.length !== 6}
            className="w-full h-12 rounded-xl font-bold text-label-lg flex items-center justify-center gap-2 transition-colors bg-primary hover:bg-primary/90 text-on-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {twoFaLoading ? <LoadingDots size="sm" /> : "Verifikasi"}
          </button>
          <button type="button" onClick={() => { setView("login"); setTwoFaCode(""); setTwoFaError(null); }}
            className="w-full text-label-sm font-medium text-on-surface-variant hover:text-primary transition-colors text-center flex items-center justify-center gap-1">
            <span className="material-symbols-outlined text-[16px]">arrow_back</span> Kembali ke Login
          </button>
        </form>
      )}

      {/* FORCED RESET */}
      {view === "reset" && (
        <form onSubmit={handleReset} className="space-y-4">
          <div className="p-4 bg-warning-container text-on-warning-container text-body-sm rounded-xl flex items-start gap-3 border border-warning/30">
            <span className="material-symbols-outlined text-[20px]">key</span>
            <p>Admin mengharuskan Anda mengganti kata sandi sekarang.</p>
          </div>
          {resetError && (
            <div className="p-4 bg-error-container text-on-error-container text-body-sm rounded-xl flex items-start gap-3">
              <span className="material-symbols-outlined text-[20px]">error</span>
              <p>{resetError}</p>
            </div>
          )}
          {resetSuccess && (
            <div className="p-4 bg-primary-container text-on-primary-container text-body-sm rounded-xl flex items-start gap-3 border border-primary/30">
              <span className="material-symbols-outlined text-[20px]">check_circle</span>
              <p>{resetSuccess}</p>
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-label-md font-semibold text-on-surface-variant">Password Lama</label>
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-primary transition-colors">lock_open</span>
              <input type="password" required value={oldPassword}
                onChange={(e) => { e.target.setCustomValidity(""); setOldPassword(e.target.value); }}
                onInvalid={(e) => e.target.setCustomValidity("Password Lama wajib diisi")}
                className="w-full h-12 pl-11 pr-4 rounded-xl border border-outline-variant/30 bg-surface-container-low text-body-md focus:outline-none focus:border-primary text-on-surface transition-colors"
                placeholder="Password lama Anda" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-label-md font-semibold text-on-surface-variant">Password Baru</label>
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-primary transition-colors">lock</span>
              <input type="password" required minLength={6} value={newPassword}
                onChange={(e) => { e.target.setCustomValidity(""); setNewPassword(e.target.value); }}
                onInvalid={(e) => e.target.setCustomValidity("Password Baru wajib diisi")}
                className="w-full h-12 pl-11 pr-4 rounded-xl border border-outline-variant/30 bg-surface-container-low text-body-md focus:outline-none focus:border-primary text-on-surface transition-colors"
                placeholder="Minimal 6 karakter" />
            </div>
          </div>
          <button type="submit" disabled={resetLoading}
            className="w-full h-12 rounded-xl font-bold text-label-lg flex items-center justify-center gap-2 transition-colors bg-primary hover:bg-primary/90 text-on-primary disabled:opacity-50">
            {resetLoading ? <LoadingDots size="sm" /> : "Simpan Password Baru"}
          </button>
          <button type="button" onClick={() => setView("login")}
            className="w-full text-label-sm font-medium text-on-surface-variant hover:text-primary transition-colors text-center flex items-center justify-center gap-1">
            <span className="material-symbols-outlined text-[16px]">arrow_back</span> Kembali ke Login
          </button>
        </form>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// Panel Kanan: Form Register (2 step)
// ─────────────────────────────────────────────
function RegisterPanel({ onSuccess }) {
  const [step, setStep] = useState(1);
  const [namaLengkap, setNamaLengkap] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [namaToko, setNamaToko] = useState("");
  const [licenseKey, setLicenseKey] = useState("");
  const [licensePreview, setLicensePreview] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleStep1 = (e) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) return setError("Konfirmasi password tidak cocok.");
    if (password.length < 6) return setError("Password minimal 6 karakter.");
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
      setError(err.response?.data?.message || "License key tidak valid.");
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
        username, email, password,
        nama_toko: namaToko,
        license_key: licenseKey,
      });
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || "Gagal mendaftarkan akun.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="w-full max-w-sm text-center space-y-5 animate-in fade-in zoom-in-95 duration-300">
        <div className="w-16 h-16 bg-primary text-on-primary rounded-full flex items-center justify-center mx-auto">
          <span className="material-symbols-outlined text-[36px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
        </div>
        <h3 className="text-title-lg font-bold text-on-surface">Pendaftaran Berhasil!</h3>
        <p className="text-body-md text-on-surface-variant">Akun toko Anda telah dibuat. Silakan login untuk memulai.</p>
        <button onClick={onSuccess} className="w-full h-12 rounded-xl font-bold text-label-lg bg-primary text-on-primary hover:bg-primary/90 transition-colors">
          Masuk Sekarang
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm">
      {/* Brand */}
      <div className="flex items-center mb-8">
        <img src="/logos/logo-tulisan.png" alt="Toko Senin" className="h-28 object-contain" style={{ mixBlendMode: 'multiply' }} />
      </div>

      <div className="mb-6">
        <h2 className="text-headline-md font-bold text-on-surface mb-1">Daftar Toko Baru</h2>
        <p className="text-body-md text-on-surface-variant">
          {step === 1 ? "Isi informasi akun Admin Toko Anda." : "Lengkapi data toko dan aktifkan lisensi."}
        </p>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-2 mb-7">
        <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-label-md ${step >= 1 ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface-variant"}`}>
          {step > 1 ? <span className="material-symbols-outlined text-[18px]">check</span> : "1"}
        </div>
        <div className={`flex-1 h-0.5 rounded-full transition-all duration-500 ${step > 1 ? "bg-primary" : "bg-outline-variant/30"}`}></div>
        <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-label-md transition-all duration-300 ${step === 2 ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface-variant"}`}>
          2
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-error-container text-on-error-container text-body-sm rounded-lg flex items-start gap-2 animate-in fade-in slide-in-from-top-2">
          <span className="material-symbols-outlined text-[18px]">error</span>
          <p>{error}</p>
        </div>
      )}

      {step === 1 && (
        <form onSubmit={handleStep1} className="space-y-4">
          {[
            { label: "Nama Lengkap", icon: "badge", val: namaLengkap, set: setNamaLengkap, placeholder: "Nama pemilik / admin", type: "text" },
            { label: "Username", icon: "person", val: username, set: setUsername, placeholder: "Username untuk login", type: "text" },
            { label: "Email", icon: "mail", val: email, set: setEmail, placeholder: "email@toko.com", type: "email" },
            { label: "Password", icon: "lock", val: password, set: setPassword, placeholder: "Minimal 6 karakter", type: "password" },
            { label: "Konfirmasi Password", icon: "lock_clock", val: confirmPassword, set: setConfirmPassword, placeholder: "Ulangi password", type: "password" },
          ].map(({ label, icon, val, set, placeholder, type }) => (
            <div key={label} className="space-y-1.5">
              <label className="text-label-md font-semibold text-on-surface-variant">{label}</label>
              <div className="relative group">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-primary transition-colors">{icon}</span>
                <input
                  type={type} required value={val}
                  onChange={(e) => { e.target.setCustomValidity(""); set(e.target.value); }}
                  onInvalid={(e) => e.target.setCustomValidity(`${label} wajib diisi`)}
                  className="w-full h-11 pl-11 pr-4 rounded-xl border border-outline-variant/30 bg-surface-container-low text-body-md focus:outline-none focus:border-primary text-on-surface transition-colors"
                  placeholder={placeholder}
                />
              </div>
            </div>
          ))}
          <button type="submit"
            className="w-full h-12 mt-2 rounded-xl font-bold text-label-lg flex items-center justify-center gap-2 transition-colors bg-primary hover:bg-primary/90 text-on-primary">
            Lanjut <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>arrow_forward</span>
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-label-md font-semibold text-on-surface-variant">Nama Toko</label>
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-primary transition-colors">store</span>
              <input type="text" required value={namaToko} 
                onChange={(e) => { e.target.setCustomValidity(""); setNamaToko(e.target.value); }}
                onInvalid={(e) => e.target.setCustomValidity("Nama Toko wajib diisi")}
                className="w-full h-11 pl-11 pr-4 rounded-xl border border-outline-variant/30 bg-surface-container-low text-body-md focus:outline-none focus:border-primary text-on-surface transition-colors"
                placeholder="Nama toko Anda" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-label-md font-semibold text-on-surface-variant">License Key</label>
            <div className="flex gap-2">
              <div className="relative group flex-1">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-primary transition-colors">key</span>
                <input type="text" required value={licenseKey}
                  onChange={(e) => { e.target.setCustomValidity(""); setLicenseKey(e.target.value); setLicensePreview(null); }}
                  onInvalid={(e) => e.target.setCustomValidity("License Key wajib diisi")}
                  className="w-full h-11 pl-11 pr-4 rounded-xl border border-outline-variant/30 bg-surface-container-low text-body-md focus:outline-none focus:border-primary text-on-surface transition-colors font-mono text-sm"
                  placeholder="XXXX-XXXX-XXXX-XXXX" />
              </div>
              <button type="button" onClick={handleVerifyLicense}
                disabled={verifying || !licenseKey.trim()}
                className="h-11 px-4 rounded-xl font-semibold text-label-sm bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors disabled:opacity-50 border border-outline-variant/30 shrink-0">
                {verifying ? <LoadingDots size="sm" /> : "Periksa"}
              </button>
            </div>
          </div>
          {licensePreview && (
            <div className="p-4 bg-primary-container/40 rounded-xl border border-primary/20 space-y-2 animate-in fade-in duration-200">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-[#00d060]">verified</span>
                <span className="text-label-md font-bold text-primary">License Valid</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-label-xs text-on-surface-variant">Paket</p>
                  <p className="font-semibold text-label-md text-on-surface capitalize">{TIER_LABEL[licensePreview.tier] || licensePreview.tier}</p>
                </div>
                {licensePreview.expiresAt && (
                  <div>
                    <p className="text-label-xs text-on-surface-variant">Berlaku sampai</p>
                    <p className="font-semibold text-label-md text-on-surface">
                      {new Date(licensePreview.expiresAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={() => { setStep(1); setError(null); }}
              className="h-12 px-5 rounded-xl font-semibold text-label-md bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors">
              <span className="material-symbols-outlined text-[18px] align-middle">arrow_back</span>
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 h-12 rounded-xl font-bold text-label-lg flex items-center justify-center gap-2 transition-colors bg-primary hover:bg-primary/90 text-on-primary disabled:opacity-60">
              {loading ? <LoadingDots size="sm" /> : "Daftar Sekarang"}
            </button>
          </div>
          <p className="text-label-sm text-center pt-2 text-on-surface-variant">
            Belum memiliki lisensi?{" "}
            <a href="https://tokosenin.com" target="_blank" rel="noopener noreferrer" className="text-primary font-bold hover:underline">
              Dapatkan di tokosenin.com
            </a>
          </p>
        </form>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// Panel Hijau: Branding yang GESER kiri/kanan
// ─────────────────────────────────────────────
function BrandingPanel({ isRegister }) {
  return (
    <div className="relative w-full h-full bg-primary overflow-hidden flex items-center justify-center">
      {/* Background Image dari Unsplash */}
      <div 
        className="absolute inset-0 bg-cover bg-center z-0 scale-105"
        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?q=80&w=1000&auto=format&fit=crop')" }}
      ></div>
      
      {/* Dark Overlay supaya teks tetap terbaca elegan */}
      <div className="absolute inset-0 bg-black/60 z-0"></div>
      
      {/* Skewed Overlay (Opsional untuk aksen) */}
      <div
        className="absolute top-0 h-full w-1/2 bg-black/30 z-0 backdrop-blur-md"
        style={{ right: isRegister ? "auto" : 0, left: isRegister ? 0 : "auto", transform: `skewX(${isRegister ? "15" : "-15"}deg)`, transformOrigin: isRegister ? "top-left" : "top-right" }}
      ></div>

      <div className="relative z-10 max-w-md p-10 text-on-primary" style={{ transition: "opacity 0.4s ease 0.3s" }}>
        {!isRegister ? (
          <>
            <h2 className="text-display-sm font-bold leading-[1.15] mb-6 tracking-tight">
              Kelola Bisnis Lebih Pintar, Cepat & Akurat.
            </h2>
            <p className="text-title-md opacity-90 leading-relaxed mb-10 font-medium">
              Sistem Point of Sales modern yang dirancang untuk memajukan usaha retail dan F&B Anda.
            </p>
            <div className="flex items-center gap-4 p-4 bg-black/40 backdrop-blur-md rounded-2xl border border-white/10">
              <div className="flex -space-x-3">
                {["speed", "monitoring", "security"].map((icon) => (
                  <div key={icon} className="w-11 h-11 rounded-full bg-primary border-2 border-black/50 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px] text-on-primary">{icon}</span>
                  </div>
                ))}
              </div>
              <span className="text-label-lg font-bold text-on-primary">Fitur pro & keamanan tinggi</span>
            </div>
          </>
        ) : (
          <>
            <h2 className="text-display-sm font-bold leading-[1.15] mb-6 tracking-tight">
              Mulai Kelola Bisnis Anda Hari Ini.
            </h2>
            <p className="text-title-md opacity-90 leading-relaxed mb-10 font-medium">
              Daftarkan toko Anda dan dapatkan akses penuh ke sistem POS dengan fitur lengkap.
            </p>
            <div className="space-y-4">
              {[
                { icon: "receipt_long", label: "Kelola transaksi kasir real-time" },
                { icon: "monitoring", label: "Laporan penjualan & keuntungan otomatis" },
                { icon: "inventory_2", label: "Manajemen stok produk terpadu" },
                { icon: "workspace_premium", label: "Fitur premium sesuai paket lisensi" },
              ].map(({ icon, label }) => (
                <div key={label} className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px] text-on-primary">{icon}</span>
                  </div>
                  <span className="text-label-lg font-medium text-on-primary opacity-90">{label}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="absolute bottom-6 left-0 w-full text-center z-10">
        <p className="text-label-sm text-on-primary opacity-60 tracking-wider">
          © {new Date().getFullYear()} Toko Senin POS. All rights reserved.
        </p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Main: Wrapper dengan sliding animation
// ─────────────────────────────────────────────

export default function LoginPage() {
  const { login } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  return (
    <div className="min-h-screen bg-surface">

      {/* ══════════════════════════════════
          MOBILE & TABLET LAYOUT: stack biasa, no animation
      ══════════════════════════════════ */}
      <div className="md:hidden min-h-screen bg-surface-container-lowest flex flex-col">
        <div className="flex-1 flex flex-col justify-center px-6 py-10 overflow-y-auto">
          {!isRegister ? (
            <>
              <LoginPanel login={login} onShowForgot={() => setShowForgot(true)} />
              <div className="mt-6 text-center border-t border-outline-variant/20 pt-5">
                <p className="text-label-sm text-on-surface-variant">
                  Belum punya toko?{" "}
                  <button onClick={() => setIsRegister(true)} className="text-primary font-bold">Daftar sekarang</button>
                </p>
              </div>
            </>
          ) : (
            <>
              <RegisterPanel onSuccess={() => setIsRegister(false)} />
              <div className="mt-6 text-center border-t border-outline-variant/20 pt-5">
                <p className="text-label-sm text-on-surface-variant">
                  Sudah punya akun?{" "}
                  <button onClick={() => setIsRegister(false)} className="text-primary font-bold">Masuk di sini</button>
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════
          DESKTOP LAYOUT: Image on Left, Form Card on Right
      ══════════════════════════════════ */}
      <div className="hidden md:flex min-h-screen bg-[#eaf4f4] relative overflow-hidden items-center justify-center p-4 md:p-8 z-50">
        
        {/* Background Decorative Circles */}
        <div className="absolute -top-[20%] -right-[10%] w-[60vw] h-[60vw] rounded-full border-[25px] border-[#cce3e3] opacity-70 pointer-events-none"></div>
        <div className="absolute -bottom-[20%] right-[15%] w-[40vw] h-[40vw] rounded-full border-[20px] border-[#cce3e3] opacity-60 pointer-events-none"></div>
        <div className="absolute top-[10%] -left-[10%] w-[30vw] h-[30vw] rounded-full border-[15px] border-[#cce3e3] opacity-50 pointer-events-none"></div>

        <div className="w-full max-w-[1000px] bg-surface-container-lowest rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] flex flex-row relative z-20 overflow-hidden min-h-[600px] animate-in fade-in zoom-in-95 duration-700">
          
          {/* Left Half (Illustration) */}
          <div className="hidden md:flex md:w-1/2 bg-[#f4fbfa] relative items-center justify-center p-12 lg:p-16">
            <img 
              src="/login_illustration.svg" 
              alt="POS Illustration" 
              className="w-full h-full object-contain animate-in fade-in duration-1000 delay-300"
            />
          </div>

          {/* Right Half (Form) */}
          <div className="w-full md:w-1/2 p-6 md:p-10 flex flex-col items-center bg-surface-container-lowest h-full overflow-y-auto hidden-scrollbar">
            <div className={`w-full max-w-sm ${!isRegister ? "my-auto" : ""}`}>
            {!isRegister ? (
              <>
                <LoginPanel login={login} onShowForgot={() => setShowForgot(true)} />
                <div className="mt-8 text-center border-t border-outline-variant/20 pt-6">
                  <p className="text-label-sm text-on-surface-variant">
                    Belum punya toko?{" "}
                    <button onClick={() => setIsRegister(true)} className="text-primary font-bold hover:underline transition-all">Daftar sekarang</button>
                  </p>
                </div>
              </>
            ) : (
              <>
                <RegisterPanel onSuccess={() => setIsRegister(false)} />
                <div className="mt-8 text-center border-t border-outline-variant/20 pt-6">
                  <p className="text-label-sm text-on-surface-variant">
                    Sudah punya akun?{" "}
                    <button onClick={() => setIsRegister(false)} className="text-primary font-bold hover:underline transition-all">Masuk di sini</button>
                  </p>
                </div>
              </>
            )}
            </div>
          </div>
          
        </div>
      </div>

      {/* ══════════════════════════════════
          MODAL LUPA PASSWORD (Root level z-index)
      ══════════════════════════════════ */}
      {showForgot && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest w-full max-w-sm rounded-2xl shadow-2xl p-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-md">
                <span className="material-symbols-outlined text-[20px]">lock_reset</span>
              </div>
              <h3 className="text-title-md font-bold text-on-surface">Lupa Kata Sandi?</h3>
            </div>
            <div className="text-label-md text-on-surface-variant space-y-4 leading-relaxed">
              <p>Untuk alasan keamanan, penyetelan ulang sandi tidak dapat dilakukan secara otomatis.</p>
              <ul className="space-y-3">
                <li className="flex gap-2.5 items-start">
                  <span className="material-symbols-outlined text-[18px] text-primary mt-0.5">storefront</span>
                  <span><strong className="text-on-surface">Bagi Kasir:</strong><br />Silakan hubungi Admin atau Pemilik Toko Anda.</span>
                </li>
                <li className="flex gap-2.5 items-start">
                  <span className="material-symbols-outlined text-[18px] text-primary mt-0.5">support_agent</span>
                  <span><strong className="text-on-surface">Bagi Admin:</strong><br />Hubungi Tim Dukungan Toko Senin.</span>
                </li>
              </ul>
            </div>
            <button onClick={() => setShowForgot(false)}
              className="w-full mt-8 h-11 rounded-xl font-bold text-label-md bg-surface-container hover:bg-surface-container-high text-on-surface transition-colors">
              Mengerti, Tutup
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
