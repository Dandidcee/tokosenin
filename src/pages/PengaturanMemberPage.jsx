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

export default function PengaturanMemberPage() {
  const { kasir } = useAuth();
  const isAdmin = kasir?.role === "admin";

  const [modeMemberAktif, setModeMemberAktif] = useState(false);
  const [memberRasioDapatPoin, setMemberRasioDapatPoin] = useState(1000);
  const [memberBisaTukarDiskon, setMemberBisaTukarDiskon] = useState(false);
  const [memberRasioTukarPoin, setMemberRasioTukarPoin] = useState(100);
  const [diskonGlobalAktif, setDiskonGlobalAktif] = useState(false);
  const [diskonGlobalNama, setDiskonGlobalNama] = useState("Diskon Spesial");
  const [diskonGlobalPersen, setDiskonGlobalPersen] = useState(0);

  const [saving, setSaving] = useState(false);
  const [pesan, setPesan] = useState({ text: "", type: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchPengaturan();
        setModeMemberAktif(data.mode_member_aktif ?? false);
        setMemberRasioDapatPoin(data.member_rasio_dapat_poin ?? 1000);
        setMemberBisaTukarDiskon(data.member_bisa_tukar_diskon ?? false);
        setMemberRasioTukarPoin(data.member_rasio_tukar_poin ?? 100);
        setDiskonGlobalAktif(data.diskon_global_aktif ?? false);
        setDiskonGlobalNama(data.diskon_global_nama || "Diskon Spesial");
        setDiskonGlobalPersen(data.diskon_global_persen ?? 0);
      } catch (error) {
        console.error("Gagal memuat pengaturan member:", error);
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
        member_rasio_dapat_poin: Number(memberRasioDapatPoin),
        member_bisa_tukar_diskon: memberBisaTukarDiskon,
        member_rasio_tukar_poin: Number(memberRasioTukarPoin),
        diskon_global_aktif: diskonGlobalAktif,
        diskon_global_nama: diskonGlobalNama,
        diskon_global_persen: Number(diskonGlobalPersen),
      });
      setPesan({ text: "Pengaturan member berhasil disimpan!", type: "success" });
      setTimeout(() => setPesan({ text: "", type: "" }), 3000);
    } catch (err) {
      setPesan({ text: `Gagal menyimpan: ${err.message}`, type: "error" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-on-surface">Memuat pengaturan...</div>;

  if (!isAdmin) {
    return <div className="p-8 text-center text-error">Anda tidak memiliki akses ke halaman ini.</div>;
  }

  if (!modeMemberAktif) {
    return (
      <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-screen">
        <div className="bg-surface-container-lowest border border-outline-variant/30 p-6 rounded-xl flex flex-col items-center justify-center text-center">
          <span className="material-symbols-outlined text-[48px] mb-4 text-on-surface-variant">loyalty</span>
          <h2 className="text-title-lg font-bold mb-2">Modul Dinonaktifkan</h2>
          <p className="text-body-md text-on-surface-variant">Modul Member Loyalti sedang tidak aktif. Anda dapat mengaktifkannya melalui menu Manage Fitur.</p>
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
              <span className="material-symbols-outlined text-on-primary text-[40px]" style={{ fontVariationSettings: "'FILL' 1" }}>loyalty</span>
              Pengaturan Member
            </h2>
            <p className="text-body-lg text-on-primary/90 mt-2 max-w-2xl leading-relaxed">
              Atur rasio poin loyalitas, diskon member, dan diskon global toko.
            </p>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-md rounded-xl shadow-sm border border-outline-variant/20 space-y-md">
          {/* Mode Member Configuration */}
          <div className="p-sm bg-surface-container-low rounded-lg border border-outline-variant/20 space-y-sm">
            <div className="space-y-xs">
              <label className="text-label-sm font-medium text-on-surface-variant">Rasio Dapat Poin</label>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-body-md text-on-surface">Belanja Rp</span>
                <input
                  type="number"
                  min="1"
                  value={memberRasioDapatPoin}
                  onChange={(e) => setMemberRasioDapatPoin(e.target.value)}
                  className="h-10 w-28 px-sm rounded-lg border border-[#bfc9c1] bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface text-center"
                />
                <span className="text-body-md text-on-surface">= 1 Poin</span>
              </div>
              <p className="text-label-sm text-on-surface-variant">Contoh: Belanja Rp 10.000 = 1 Poin</p>
            </div>

            <div className="pt-sm border-t border-outline-variant/20">
              <ToggleSwitch
                label="Izinkan Tukar Poin Jadi Diskon"
                description="Pelanggan dapat memotong harga menggunakan poin mereka saat membayar di kasir."
                checked={memberBisaTukarDiskon}
                onChange={(e) => setMemberBisaTukarDiskon(e.target.checked)}
              />
            </div>

            {memberBisaTukarDiskon && (
              <div className="space-y-xs pt-sm border-t border-outline-variant/20">
                <label className="text-label-sm font-medium text-on-surface-variant">Nilai Tukar Poin</label>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-body-md text-on-surface">1 Poin = Diskon Rp</span>
                  <input
                    type="number"
                    min="1"
                    value={memberRasioTukarPoin}
                    onChange={(e) => setMemberRasioTukarPoin(e.target.value)}
                    className="h-10 w-28 px-sm rounded-lg border border-[#bfc9c1] bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface text-center"
                  />
                </div>
                <p className="text-label-sm text-on-surface-variant">Contoh: 1 Poin = potongan Rp 100</p>
              </div>
            )}
          </div>

          {/* Diskon Global */}
          <div className="p-sm bg-surface-container-low rounded-lg border border-outline-variant/20 space-y-md">
            <ToggleSwitch
              label="Diskon Global Aktif"
              description="Potongan harga otomatis berlaku untuk semua transaksi di Kasir saat diaktifkan."
              checked={diskonGlobalAktif}
              onChange={(e) => setDiskonGlobalAktif(e.target.checked)}
            />

            {diskonGlobalAktif && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-md pt-sm border-t border-outline-variant/20">
                <div className="space-y-xs">
                  <label className="text-label-sm font-medium text-on-surface-variant">Nama Diskon</label>
                  <input
                    type="text"
                    value={diskonGlobalNama}
                    onChange={(e) => setDiskonGlobalNama(e.target.value)}
                    placeholder="Contoh: Diskon Kemerdekaan"
                    className="w-full h-10 px-sm rounded-lg border border-[#bfc9c1] bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface"
                  />
                </div>
                <div className="space-y-xs">
                  <label className="text-label-sm font-medium text-on-surface-variant">Persentase Diskon</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={diskonGlobalPersen}
                    onChange={(e) => setDiskonGlobalPersen(e.target.value)}
                    className="w-full h-10 px-sm rounded-lg border border-[#bfc9c1] bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-sm pt-sm border-t border-outline-variant/10">
            <button
              onClick={handleSave}
              disabled={saving}
              className="py-2.5 px-6 bg-primary text-on-primary rounded-lg text-label-md font-bold flex items-center gap-2 hover:opacity-90 transition-all shadow-md disabled:opacity-50"
            >
              {saving ? <LoadingDots size="sm" /> : <span className="material-symbols-outlined text-[18px]">save</span>}
              {saving ? "Menyimpan..." : "Simpan Pengaturan"}
            </button>
            {pesan.text && (
              <span className={`text-label-md ${pesan.type === 'success' ? 'text-primary' : 'text-error'}`}>
                {pesan.text}
              </span>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
