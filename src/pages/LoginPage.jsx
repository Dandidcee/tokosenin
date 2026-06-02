import { useState } from "react";
import api from "../lib/axios";
import { useAuth } from "../context/AuthContext";
import LoadingDots from "../components/LoadingDots";

export default function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(null);
  const [warning, setWarning]   = useState("");
  const [showForgot, setShowForgot] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setWarning("");

    try {
      const response = await api.post("/auth/login", {
        username,
        password
      });
      
      const { user, token } = response.data;
      
      // Simpan token di user object untuk AuthContext
      const kasirData = {
        ...user,
        token: token, // JWT Token for future requests
        session: { access_token: token } // Fallback for components that might still expect session
      };
      
      login(kasirData);
      
    } catch (err) {
      if (err.response?.status === 403 && err.response?.data?.require_reset) {
        setWarning(err.response.data.message);
      } else {
        setError(err.response?.data?.message || err.message || "Gagal login. Periksa username dan kata sandi Anda.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest w-full max-w-md p-lg rounded-xl shadow-xl border border-outline-variant/20">
        
        {/* Header */}
        <div className="text-center mb-lg">
          <div className="w-16 h-16 bg-primary text-on-primary rounded-full flex items-center justify-center mx-auto mb-md shadow-md">
            <span className="material-symbols-outlined text-4xl" style={{ fontVariationSettings: "'FILL' 1" }}>storefront</span>
          </div>
          <h1 className="text-headline-lg text-on-surface">Toko Senin</h1>
          <p className="text-body-md text-on-surface-variant mt-xs">Masuk ke Sistem Kasir</p>
        </div>

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-md">
          {error && (
            <div className="p-sm bg-error-container text-on-error-container text-body-sm rounded-lg flex items-start gap-xs animate-in shake">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <p>{error}</p>
            </div>
          )}

          <div className="space-y-xs">
            <label className="text-label-md text-on-surface-variant">Username</label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-outline-variant">person</span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full h-12 pl-12 pr-md rounded-lg border border-outline-variant/50 bg-surface-container-low text-body-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary text-on-surface transition-all"
                placeholder="Masukkan username"
              />
            </div>
          </div>

          <div className="space-y-xs">
            <label className="text-label-md text-on-surface-variant">Password</label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-outline-variant">lock</span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-12 pl-12 pr-md rounded-lg border border-outline-variant/50 bg-surface-container-low text-body-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary text-on-surface transition-all"
                placeholder="Masukkan password"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full h-12 mt-md rounded-full font-semibold text-label-lg flex items-center justify-center gap-xs transition-all ${
              loading ? "bg-primary/70 cursor-not-allowed text-on-primary" : "bg-primary hover:opacity-90 text-on-primary shadow-md hover:shadow-lg"
            }`}
          >
            {loading ? (
              <LoadingDots size="sm" />
            ) : (
              <>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>login</span>
                Masuk Shift
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-lg text-center">
          <button 
            type="button"
            onClick={() => setShowForgot(!showForgot)}
            className="text-label-sm text-primary font-medium hover:underline transition-colors"
          >
            Lupa Password?
          </button>
          
          {showForgot && (
            <div className="mt-sm p-sm bg-surface-container text-body-sm text-on-surface-variant rounded-lg text-left animate-in fade-in slide-in-from-top-2 border border-outline-variant/20 shadow-sm">
              <span className="material-symbols-outlined text-[18px] text-primary float-left mr-2">info</span>
              <strong>Jika Anda Kasir:</strong> Hubungi Administrator/Pemilik Toko Anda untuk melakukan reset password.<br/><br/>
              <strong>Jika Anda Admin:</strong> Gunakan opsi "Lupa Password" di Dashboard Manajemen atau hubungi Tim Support kami.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
