import { useState, useEffect } from "react";
import api from "../lib/axios";
import CustomDropdown from "../components/CustomDropdown";

export default function SegmentCustomerPage() {
  const [segments, setSegments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const initialForm = {
    name: "", description: "", type: "manual", is_active: true,
    auto_rule_type: "", rule_config: {}
  };
  const [formData, setFormData] = useState(initialForm);

  useEffect(() => { fetchSegments(); }, []);

  const fetchSegments = async () => {
    try {
      const { data } = await api.get("/crm/segments");
      setSegments(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await api.post("/crm/segments/sync");
      await fetchSegments();
      alert("Sinkronisasi segment otomatis berhasil!");
    } catch (err) {
      console.error(err);
      alert("Gagal sinkronisasi");
    } finally {
      setSyncing(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Hapus segment ini?")) return;
    try {
      await api.delete(`/crm/segments/${id}`);
      fetchSegments();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/crm/segments", formData);
      setShowModal(false);
      setFormData(initialForm);
      fetchSegments();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Gagal menyimpan");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-on-surface">Memuat data Segment...</div>;

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-8 space-y-6 min-h-[100dvh]">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-on-surface">Segment Customer</h1>
          <p className="text-body-lg text-on-surface-variant">Kelompokkan pelanggan untuk target promosi otomatis atau manual.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={handleSync} disabled={syncing} className="h-12 bg-surface-container-high text-on-surface px-4 rounded-xl font-medium hover:bg-surface-container-highest transition-colors flex items-center gap-2">
            <span className={`material-symbols-outlined text-[20px] ${syncing ? 'animate-spin' : ''}`}>sync</span>
            {syncing ? 'Menyinkronkan...' : 'Sync Otomatis'}
          </button>
          <button onClick={() => { setFormData(initialForm); setShowModal(true); }} className="h-12 bg-primary text-on-primary px-6 rounded-xl font-bold hover:bg-primary/90 transition-colors flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">add</span>
            Buat Segment
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {segments.map((s) => (
          <div key={s.id} className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 p-5 flex flex-col h-full relative">
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-title-md font-bold text-on-surface">{s.name}</h3>
              <button onClick={() => handleDelete(s.id)} className="text-on-surface-variant hover:text-error transition-colors p-1 rounded hover:bg-error/10">
                <span className="material-symbols-outlined text-[18px]">delete</span>
              </button>
            </div>
            <p className="text-body-sm text-on-surface-variant line-clamp-2 mb-4 flex-grow">{s.description || 'Tidak ada deskripsi'}</p>
            
            <div className="flex items-center justify-between mt-auto pt-4 border-t border-outline-variant/10">
              <span className={`px-2 py-1 rounded text-xs font-semibold ${s.type === 'auto' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
                {s.type === 'auto' ? 'Otomatis' : 'Manual'}
              </span>
              <div className="flex items-center gap-1 text-on-surface-variant text-label-sm">
                <span className="material-symbols-outlined text-[16px]">groups</span>
                {s.member_count} Member
              </div>
            </div>
          </div>
        ))}
        {segments.length === 0 && (
          <div className="col-span-full p-12 text-center border-2 border-dashed border-outline-variant/30 rounded-xl text-on-surface-variant">
            <span className="material-symbols-outlined text-4xl mb-2 text-outline">group_add</span>
            <p>Belum ada segment yang dibuat.</p>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 bg-primary text-on-primary flex justify-between items-center shrink-0">
              <div className="flex items-center gap-sm">
                <span className="material-symbols-outlined text-3xl">groups</span>
                <h2 className="text-title-lg font-bold">Buat Segment Baru</h2>
              </div>
              <button type="button" onClick={() => setShowModal(false)} className="text-on-primary hover:text-white/80 transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-label-md font-medium text-on-surface mb-1">Nama Segment</label>
                <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full h-12 px-4 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface" placeholder="Misal: Pelanggan Sultan" />
              </div>
              
              <div>
                <label className="block text-label-md font-medium text-on-surface mb-1">Tipe Evaluasi</label>
                <CustomDropdown 
                  value={formData.type} 
                  onChange={val => setFormData({...formData, type: val})}
                  searchable={false}
                  className="h-12 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface font-semibold text-primary"
                  options={[
                    { label: "MANUAL (Pilih member satu per satu)", value: "manual" },
                    { label: "OTOMATIS (Berdasarkan Syarat/Kriteria)", value: "auto" }
                  ]}
                />
              </div>

              {formData.type === 'auto' && (
                <div className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/30 space-y-4">
                  <div>
                    <label className="block text-label-md font-medium text-on-surface mb-1">Kriteria Syarat</label>
                    <CustomDropdown 
                      value={formData.auto_rule_type} 
                      onChange={val => setFormData({...formData, auto_rule_type: val, rule_config: {}})}
                      searchable={false}
                      placeholder="-- Pilih Kriteria --"
                      className="h-12 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface"
                      options={[
                        { label: "Total Belanja (Spending)", value: "spending" },
                        { label: "Frekuensi Belanja (Sering Beli)", value: "purchase_frequency" },
                        { label: "Punya Hutang (Receivable)", value: "receivable_behavior" }
                      ]}
                    />
                  </div>
                  
                  {formData.auto_rule_type === 'spending' && (
                    <div>
                      <label className="block text-label-md font-medium text-on-surface mb-1">Minimal Total Belanja (Rp)</label>
                      <input type="number" required min="1" value={formData.rule_config.min_total_spent || ''} onChange={e => setFormData({...formData, rule_config: {...formData.rule_config, min_total_spent: e.target.value}})} className="w-full h-12 px-4 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface" placeholder="Cth: 1000000" />
                    </div>
                  )}

                  {formData.auto_rule_type === 'purchase_frequency' && (
                    <div>
                      <label className="block text-label-md font-medium text-on-surface mb-1">Minimal Jumlah Transaksi</label>
                      <input type="number" required min="1" value={formData.rule_config.min_transaction_count || ''} onChange={e => setFormData({...formData, rule_config: {...formData.rule_config, min_transaction_count: e.target.value}})} className="w-full h-12 px-4 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface" placeholder="Cth: 5" />
                    </div>
                  )}

                  {formData.auto_rule_type === 'receivable_behavior' && (
                    <div className="flex items-center gap-2 mt-2">
                      <input type="checkbox" id="hasDebt" required checked={formData.rule_config.require_outstanding_receivable || false} onChange={e => setFormData({...formData, rule_config: {...formData.rule_config, require_outstanding_receivable: e.target.checked}})} className="w-5 h-5 accent-primary" />
                      <label htmlFor="hasDebt" className="text-body-md text-on-surface">Wajib Punya Hutang Aktif</label>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-label-md font-medium text-on-surface mb-1">Deskripsi</label>
                <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full p-4 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface h-24 resize-none" placeholder="Deskripsi singkat segment ini" />
              </div>
              
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 h-12 rounded-lg font-medium bg-surface-container text-on-surface">Batal</button>
                <button type="submit" disabled={submitting} className="flex-1 h-12 rounded-lg font-medium bg-primary text-on-primary">
                  {submitting ? 'Menyimpan...' : 'Simpan Segment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
