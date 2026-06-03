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
    <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
      <input type="checkbox" className="sr-only peer" checked={checked} onChange={onChange} />
      <div className="w-11 h-6 bg-surface-container-highest peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
    </label>
  </div>
);

export default function PengaturanStrukPage() {
  const { kasir } = useAuth();
  const isAdmin = kasir?.role === "admin";

  const [customStrukUnlocked, setCustomStrukUnlocked] = useState(false);
  const [catatanStruk, setCatatanStruk] = useState("");
  const [namaToko, setNamaToko] = useState("Toko Anda");
  
  // Toggles
  const [strukShowAddress, setStrukShowAddress] = useState(true);
  const [strukShowName, setStrukShowName] = useState(true); // Cabang
  const [strukShowCustomer, setStrukShowCustomer] = useState(true); // Nama Member
  const [strukShowPoints, setStrukShowPoints] = useState(true);
  const [strukShowDiskon, setStrukShowDiskon] = useState(true);
  const [strukShowPajak, setStrukShowPajak] = useState(true);
  const [strukShowWatermark, setStrukShowWatermark] = useState(true);
  
  const [removeWatermarkUnlocked, setRemoveWatermarkUnlocked] = useState(false);

  const [strukLogo, setStrukLogo] = useState(null);

  const [saving, setSaving] = useState(false);
  const [pesan, setPesan] = useState({ text: "", type: "" });

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchPengaturan();
        setCustomStrukUnlocked(data.limits?.custom_struk ?? false);
        setRemoveWatermarkUnlocked(data.limits?.remove_watermark ?? false);
        setCatatanStruk(data.catatan_struk || "");
        setNamaToko(data.nama_toko || "Toko Anda");
        
        setStrukShowAddress(data.struk_show_address ?? true);
        setStrukShowName(data.struk_show_name ?? true);
        setStrukShowCustomer(data.struk_show_customer ?? true);
        setStrukShowPoints(data.struk_show_points ?? true);
        setStrukShowDiskon(data.struk_show_diskon ?? true);
        setStrukShowPajak(data.struk_show_pajak ?? true);
        setStrukShowWatermark(data.struk_show_watermark ?? true);
        setStrukLogo(data.struk_logo || null);
      } catch (err) {
        console.error("Gagal memuat pengaturan struk", err);
      }
    }
    load();
  }, []);

  const handleSavePengaturan = async () => {
    setSaving(true);
    setPesan({ text: "", type: "" });
    try {
      await updatePengaturan({
        catatan_struk: catatanStruk,
        struk_logo: strukLogo,
        struk_show_address: strukShowAddress,
        struk_show_name: strukShowName,
        struk_show_customer: strukShowCustomer,
        struk_show_points: strukShowPoints,
        struk_show_diskon: strukShowDiskon,
        struk_show_pajak: strukShowPajak,
        struk_show_watermark: strukShowWatermark
      });
      setPesan({ text: "Pengaturan struk berhasil disimpan!", type: "success" });
      setTimeout(() => setPesan({ text: "", type: "" }), 3000);
    } catch (err) {
      setPesan({ text: `Gagal menyimpan: ${err.message}`, type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type !== "image/svg+xml") {
        setPesan({ text: "Gagal: Logo harus format SVG.", type: "error" });
        return;
      }
      if (file.size > 500 * 1024) {
        setPesan({ text: "Gagal: Ukuran SVG maksimal 500KB.", type: "error" });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setStrukLogo(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  if (!isAdmin) {
    return (
      <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-screen flex items-center justify-center">
        <p className="text-body-lg text-error">Anda tidak memiliki akses ke halaman ini.</p>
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
              <span className="material-symbols-outlined text-on-primary text-[40px]" style={{ fontVariationSettings: "'FILL' 1" }}>receipt_long</span>
              Pengaturan Struk
            </h2>
            <p className="text-body-lg text-on-primary/80 mt-2 max-w-2xl leading-relaxed">
              Kustomisasi tampilan, logo, dan informasi pada struk/nota digital.
            </p>
          </div>
        </div>

        <div className="space-y-gutter">
          {customStrukUnlocked ? (
            <div className="flex flex-col lg:flex-row gap-6">
              
              {/* KOLOM KIRI: FORM */}
              <div className="flex-1 space-y-6">
                {/* Section SVG Logo */}
                <div className="bg-surface-container-lowest p-md rounded-xl shadow-sm border border-outline-variant/20 relative overflow-hidden">
                  <div className="flex items-center gap-sm mb-md pb-xs border-b border-outline-variant/20">
                    <div className="w-10 h-10 rounded-full bg-primary-container/30 flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined">image</span>
                    </div>
                    <div>
                      <h3 className="text-title-md font-bold text-on-surface">Logo Struk (Wajib SVG)</h3>
                      <p className="text-label-sm text-on-surface-variant">Logo akan tampil di bagian atas struk</p>
                    </div>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row items-start gap-md pt-xs">
                    <div className="w-full sm:w-auto">
                      <label className="cursor-pointer inline-flex items-center gap-xs px-4 py-2 bg-surface-container-high hover:bg-surface-container-highest text-on-surface border border-outline-variant/30 rounded-lg text-label-md font-medium transition-colors">
                        <span className="material-symbols-outlined text-[18px]">upload</span>
                        Upload Logo (.svg)
                        <input
                          type="file"
                          accept=".svg,image/svg+xml"
                          onChange={handleLogoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {strukLogo && (
                      <div className="border border-outline-variant/30 p-2 rounded-lg bg-surface-container-lowest shadow-sm flex flex-col items-center">
                        <img src={strukLogo} alt="Logo Preview" className="h-16 w-auto mb-2" />
                        <button
                          onClick={() => setStrukLogo(null)}
                          className="w-full py-1 text-error hover:bg-error-container/20 rounded text-label-sm font-medium transition-colors"
                        >
                          Hapus Logo
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Section Toggles Komponen Struk */}
                <div className="bg-surface-container-lowest p-md rounded-xl shadow-sm border border-outline-variant/20 relative overflow-hidden">
                  <div className="flex items-center gap-sm mb-md pb-xs border-b border-outline-variant/20">
                    <div className="w-10 h-10 rounded-full bg-primary-container/30 flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined">toggle_on</span>
                    </div>
                    <div>
                      <h3 className="text-title-md font-bold text-on-surface">Komponen Struk</h3>
                      <p className="text-label-sm text-on-surface-variant">Tampilkan atau sembunyikan informasi di nota</p>
                    </div>
                  </div>

                  <div className="space-y-sm">
                    <ToggleSwitch 
                      label="Muat Alamat di Struk" 
                      checked={strukShowAddress} 
                      onChange={(e) => setStrukShowAddress(e.target.checked)} 
                    />
                    <ToggleSwitch 
                      label="Muat Cabang Toko" 
                      checked={strukShowName} 
                      onChange={(e) => setStrukShowName(e.target.checked)} 
                    />
                    <ToggleSwitch 
                      label="Muat Nama Member" 
                      checked={strukShowCustomer} 
                      onChange={(e) => setStrukShowCustomer(e.target.checked)} 
                    />
                    <ToggleSwitch 
                      label="Muat Point Member" 
                      checked={strukShowPoints} 
                      onChange={(e) => setStrukShowPoints(e.target.checked)} 
                    />
                    <ToggleSwitch 
                      label="Muat Diskon" 
                      checked={strukShowDiskon} 
                      onChange={(e) => setStrukShowDiskon(e.target.checked)} 
                    />
                    <ToggleSwitch 
                      label="Muat Pajak" 
                      checked={strukShowPajak} 
                      onChange={(e) => setStrukShowPajak(e.target.checked)} 
                    />
                  </div>
                </div>

                {/* Section Catatan */}
                <div className="bg-surface-container-lowest p-md rounded-xl shadow-sm border border-outline-variant/20 relative overflow-hidden">
                  <div className="flex items-center gap-sm mb-md pb-xs border-b border-outline-variant/20">
                    <div className="w-10 h-10 rounded-full bg-primary-container/30 flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined">edit_document</span>
                    </div>
                    <div>
                      <h3 className="text-title-md font-bold text-on-surface">Catatan Bawah</h3>
                      <p className="text-label-sm text-on-surface-variant">Pesan di bagian bawah struk</p>
                    </div>
                  </div>

                  <div className="space-y-md">
                    <div className="space-y-xs">
                      <label className="text-label-sm font-medium text-on-surface-variant block">Pesan Kustom</label>
                      <input
                        type="text"
                        value={catatanStruk}
                        onChange={(e) => setCatatanStruk(e.target.value)}
                        placeholder="Contoh: Terima kasih sudah berbelanja"
                        className="w-full h-12 px-sm rounded-lg border border-[#bfc9c1] bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface transition-all"
                      />
                    </div>
                    
                    <div className={`p-sm border border-outline-variant/30 rounded-lg ${!removeWatermarkUnlocked ? 'bg-surface-container-high opacity-70' : 'bg-surface-container-lowest'}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-label-md text-on-surface font-semibold flex items-center gap-2">
                            Watermark Sistem
                            {!removeWatermarkUnlocked && (
                              <span className="bg-error/10 text-error text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wide">Khusus VIP</span>
                            )}
                          </p>
                          <p className="text-label-sm text-on-surface-variant">Tampilkan "Managed by tokosenin.com"</p>
                        </div>
                        <label className={`relative inline-flex items-center shrink-0 ml-4 ${!removeWatermarkUnlocked ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                          <input 
                            type="checkbox" 
                            className="sr-only peer" 
                            checked={strukShowWatermark} 
                            onChange={(e) => {
                              if(removeWatermarkUnlocked) setStrukShowWatermark(e.target.checked);
                            }}
                            disabled={!removeWatermarkUnlocked}
                          />
                          <div className="w-11 h-6 bg-surface-container-highest peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-sm">
                  <button
                    onClick={handleSavePengaturan}
                    disabled={saving}
                    className="py-3 px-6 bg-primary text-on-primary rounded-lg text-label-md font-bold flex items-center gap-2 hover:opacity-90 transition-all shadow-md disabled:opacity-50"
                  >
                    {saving ? (
                      <LoadingDots size="sm" />
                    ) : (
                      <span className="material-symbols-outlined text-[18px]">save</span>
                    )}
                    {saving ? "Menyimpan..." : "Simpan Pengaturan Struk"}
                  </button>
                  
                  {pesan.text && (
                    <span className={`text-label-md ${pesan.type === 'success' ? 'text-primary' : 'text-error'}`}>
                      {pesan.text}
                    </span>
                  )}
                </div>

              </div>

              {/* KOLOM KANAN: LIVE PREVIEW */}
              <div className="lg:w-[350px] shrink-0">
                <div className="sticky top-24 bg-surface-container-lowest p-md rounded-xl shadow-sm border border-outline-variant/20 relative overflow-hidden">
                  <h3 className="text-title-md font-bold text-on-surface mb-4 flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">visibility</span>
                    Live Preview Struk
                  </h3>

                  <div className="bg-gray-50 p-4 border border-outline-variant/30 rounded">
                    <div className="bg-white p-4 shadow-sm font-mono text-xs text-gray-800">
                      
                      {/* Logo */}
                      {strukLogo && (
                        <div className="flex justify-center mb-3">
                          <img src={strukLogo} alt="Logo" className="max-h-12 w-auto grayscale" />
                        </div>
                      )}

                      {/* Header */}
                      <div className="text-center border-b-2 border-dashed border-gray-300 pb-3 mb-3">
                        <h1 className="text-sm font-bold uppercase tracking-wider">{namaToko}</h1>
                        {strukShowName && <p className="font-semibold mt-1">Cabang Utama</p>}
                        {strukShowAddress && <p className="mt-1">Jl. Contoh Alamat No. 123</p>}
                        <p className="mt-2 text-[10px]">Order: #TRX-12345</p>
                      </div>

                      {/* Items */}
                      <div className="space-y-2 mb-3">
                        <div className="flex justify-between font-semibold">
                          <span>Kopi Susu Gula Aren</span>
                        </div>
                        <div className="flex justify-between text-[10px] text-gray-600">
                          <span>2 Gelas × Rp 15.000</span>
                          <span className="font-semibold text-gray-900">Rp 30.000</span>
                        </div>
                      </div>

                      {/* Totals */}
                      <div className="border-t border-dashed border-gray-300 pt-2 space-y-1 text-[10px]">
                        <div className="flex justify-between">
                          <span>Subtotal</span>
                          <span>Rp 30.000</span>
                        </div>
                        {strukShowDiskon && (
                          <div className="flex justify-between">
                            <span>Diskon</span>
                            <span>- Rp 5.000</span>
                          </div>
                        )}
                        {strukShowPajak && (
                          <div className="flex justify-between">
                            <span>Pajak (11%)</span>
                            <span>Rp 2.750</span>
                          </div>
                        )}
                      </div>

                      {/* Grand Total */}
                      <div className="border-t border-dashed border-gray-300 mt-2 pt-2">
                        <div className="flex justify-between text-sm font-bold">
                          <span>TOTAL</span>
                          <span>Rp 27.750</span>
                        </div>
                      </div>

                      {/* Member Info */}
                      {(strukShowCustomer || strukShowPoints) && (
                        <div className="border-t border-dashed border-gray-300 mt-2 pt-2 text-[10px] space-y-1">
                          {strukShowCustomer && (
                            <div className="flex justify-between">
                              <span>Member</span>
                              <span className="font-semibold">Budi Santoso</span>
                            </div>
                          )}
                          {strukShowPoints && (
                            <div className="flex justify-between">
                              <span>Poin Didapat</span>
                              <span className="font-bold">+27 Poin</span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Footer Notes */}
                      <div className="text-center mt-3 pt-3 border-t border-dashed border-gray-300 text-[10px] text-gray-500">
                        <p>{catatanStruk || "— Terima kasih sudah berbelanja —"}</p>
                        {strukShowWatermark && (
                          <p className="mt-1 font-semibold italic">Managed by tokosenin.com</p>
                        )}
                      </div>

                    </div>
                  </div>
                </div>
              </div>

            </div>
          ) : (
            <div className="bg-surface-container-lowest p-md rounded-xl shadow-sm border border-outline-variant/20 flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant mb-4">
                <span className="material-symbols-outlined text-[32px]">lock</span>
              </div>
              <h3 className="text-title-lg font-bold text-on-surface mb-2">Fitur Terkunci</h3>
              <p className="text-body-md text-on-surface-variant max-w-md">
                Fitur kustomisasi struk digital belum tersedia di paket lisensi Anda saat ini. Silakan perbarui lisensi untuk menikmati fitur ini.
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
