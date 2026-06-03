import { useState, useEffect } from "react";
import api from "../lib/axios";
import CustomDropdown from "../components/CustomDropdown";

export default function CampaignCrmPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [segments, setSegments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ 
    name: "", type: "promo_broadcast", channel: "whatsapp_link", 
    message_template: "", segment_id: "" 
  });
  const [submitting, setSubmitting] = useState(false);
  const [logsModal, setLogsModal] = useState({ show: false, campaign: null, logs: [] });
  const [loadingLogs, setLoadingLogs] = useState(false);

  useEffect(() => { 
    fetchCampaigns(); 
    fetchSegments();
  }, []);

  const fetchCampaigns = async () => {
    try {
      const { data } = await api.get("/crm/campaigns");
      setCampaigns(data.filter(c => !['due_date_reminder', 'repeat_order_reminder'].includes(c.type)));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSegments = async () => {
    try {
      const { data } = await api.get("/crm/segments");
      setSegments(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Hapus campaign ini?")) return;
    try {
      await api.delete(`/crm/campaigns/${id}`);
      fetchCampaigns();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        audience_filters: formData.segment_id ? [{ type: 'segment', value: formData.segment_id }] : []
      };
      await api.post("/crm/campaigns", payload);
      setShowModal(false);
      setFormData({ name: "", type: "promo_broadcast", channel: "whatsapp_link", message_template: "", segment_id: "" });
      fetchCampaigns();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Gagal menyimpan");
    } finally {
      setSubmitting(false);
    }
  };

  const handleExecute = async (id) => {
    if (!confirm("Eksekusi campaign ini sekarang? Ini akan mengumpulkan daftar target dan tidak bisa diedit lagi.")) return;
    try {
      await api.post(`/crm/campaigns/${id}/execute`);
      fetchCampaigns();
      openLogs(id);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Gagal mengeksekusi campaign");
    }
  };

  const openLogs = async (id) => {
    const campaign = campaigns.find(c => c.id === id);
    setLogsModal({ show: true, campaign, logs: [] });
    setLoadingLogs(true);
    try {
      const { data } = await api.get(`/crm/campaigns/${id}/logs`);
      setLogsModal({ show: true, campaign, logs: data });
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingLogs(false);
    }
  };

  const handleSendWa = async (log) => {
    // Generate text
    let text = logsModal.campaign.message_template || "";
    text = text.replace(/{nama_pelanggan}/g, log.nama || "Pelanggan");
    
    let phone = log.telepon;
    if (!phone) {
      alert("Pelanggan tidak memiliki nomor telepon");
      return;
    }
    if (phone.startsWith('0')) phone = '62' + phone.slice(1);
    
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');

    // Mark as sent in background
    if (log.status !== 'sent') {
      try {
        await api.patch(`/crm/campaign_logs/${log.id}/status`, { status: 'sent' });
        setLogsModal(prev => ({
          ...prev,
          logs: prev.logs.map(l => l.id === log.id ? { ...l, status: 'sent' } : l)
        }));
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (loading) return <div className="p-8 text-center text-on-surface">Memuat data Campaign...</div>;

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-8 space-y-6 min-h-[100dvh]">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-on-surface">Campaign CRM</h1>
          <p className="text-body-lg text-on-surface-variant">Kirim broadcast promo terarah ke segmen pelanggan via WhatsApp.</p>
        </div>
        <button onClick={() => setShowModal(true)} className="h-12 bg-primary text-on-primary px-6 rounded-xl font-bold hover:bg-primary/90 transition-colors flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px]">campaign</span>
          Buat Campaign
        </button>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-outline-variant/20 bg-surface-container-low/50">
              <th className="p-4 font-semibold text-on-surface text-label-lg w-16">No</th>
              <th className="p-4 font-semibold text-on-surface text-label-lg">Nama Campaign</th>
              <th className="p-4 font-semibold text-on-surface text-label-lg">Tipe</th>
              <th className="p-4 font-semibold text-on-surface text-label-lg">Status</th>
              <th className="p-4 font-semibold text-on-surface text-label-lg text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/10 text-body-md">
            {campaigns.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-on-surface-variant">Belum ada campaign.</td></tr>
            ) : (
              campaigns.map((c, i) => (
                <tr key={c.id} className="hover:bg-surface-container-low/30 transition-colors">
                  <td className="p-4 text-on-surface-variant">{i + 1}</td>
                  <td className="p-4 font-medium text-on-surface">{c.name}</td>
                  <td className="p-4 text-on-surface-variant capitalize">{c.type.replace('_', ' ')}</td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${c.status === 'ready' ? 'bg-blue-100 text-blue-700' : c.status === 'processed' ? 'bg-green-100 text-green-700' : 'bg-surface-variant text-on-surface-variant'}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="p-4 text-right whitespace-nowrap">
                    {c.status !== 'processed' ? (
                      <button onClick={() => handleExecute(c.id)} className="px-3 py-1.5 mr-2 rounded-lg bg-primary text-on-primary text-label-md font-bold hover:bg-primary/90 transition-colors">
                        Eksekusi
                      </button>
                    ) : (
                      <button onClick={() => openLogs(c.id)} className="px-3 py-1.5 mr-2 rounded-lg bg-secondary text-on-secondary text-label-md font-bold hover:bg-secondary/90 transition-colors">
                        Lihat Log
                      </button>
                    )}
                    <button onClick={() => handleDelete(c.id)} className="w-8 h-8 rounded-full text-error hover:bg-error/10 inline-flex items-center justify-center">
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 bg-primary text-on-primary flex justify-between items-center shrink-0">
              <div className="flex items-center gap-sm">
                <span className="material-symbols-outlined text-3xl">campaign</span>
                <h2 className="text-title-lg font-bold">Buat Campaign Baru</h2>
              </div>
              <button type="button" onClick={() => setShowModal(false)} className="text-on-primary hover:text-white/80 transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-label-md font-medium text-on-surface mb-1">Nama Campaign</label>
                <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full h-12 px-4 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface" placeholder="Misal: Promo Akhir Tahun" />
              </div>
              
              <div>
                <label className="block text-label-md font-medium text-on-surface mb-1">Target Segmen Pelanggan</label>
                <CustomDropdown 
                  value={formData.segment_id} 
                  onChange={val => setFormData({...formData, segment_id: val})}
                  searchable={false}
                  placeholder="-- Semua Pelanggan (Tanpa Segmen) --"
                  className="h-12 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface"
                  options={[
                    { label: "-- Semua Pelanggan (Tanpa Segmen) --", value: "" },
                    ...segments.map(s => ({ label: `${s.name} (${s.member_count} member)`, value: s.id }))
                  ]}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-label-md font-medium text-on-surface mb-1">Tipe</label>
                  <CustomDropdown 
                    value={formData.type} 
                    onChange={val => setFormData({...formData, type: val})}
                    searchable={false}
                    className="h-12 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface"
                    options={[
                      { label: "Promo Broadcast", value: "promo_broadcast" },
                      { label: "Share Invoice", value: "invoice_share" }
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-label-md font-medium text-on-surface mb-1">Channel</label>
                  <CustomDropdown 
                    value={formData.channel} 
                    onChange={val => setFormData({...formData, channel: val})}
                    searchable={false}
                    className="h-12 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface"
                    options={[
                      { label: "WhatsApp Link", value: "whatsapp_link" }
                    ]}
                  />
                </div>
              </div>
              <div>
                <label className="block text-label-md font-medium text-on-surface mb-1">Pesan (Template)</label>
                <textarea required value={formData.message_template} onChange={e => setFormData({...formData, message_template: e.target.value})} className="w-full p-4 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface h-32 resize-none" placeholder="Halo {nama_pelanggan}, kami ada promo khusus..." />
                <p className="text-xs text-on-surface-variant mt-1">Gunakan {`{nama_pelanggan}`} untuk menyebut nama otomatis.</p>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 h-12 rounded-lg font-medium bg-surface-container text-on-surface">Batal</button>
                <button type="submit" disabled={submitting} className="flex-1 h-12 rounded-lg font-medium bg-primary text-on-primary">Buat Campaign</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {logsModal.show && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-surface-container-lowest w-full max-w-4xl rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 bg-primary text-on-primary flex justify-between items-center shrink-0">
              <div className="flex items-center gap-sm">
                <span className="material-symbols-outlined text-3xl">list_alt</span>
                <div>
                  <h2 className="text-title-lg font-bold">Log Campaign: {logsModal.campaign?.name}</h2>
                  <p className="text-body-sm opacity-90">Klik tombol WA untuk mengirim ke masing-masing pelanggan</p>
                </div>
              </div>
              <button type="button" onClick={() => setLogsModal({ show: false, campaign: null, logs: [] })} className="text-on-primary hover:text-white/80 transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              {loadingLogs ? (
                <div className="text-center py-8 text-on-surface">Memuat log...</div>
              ) : logsModal.logs.length === 0 ? (
                <div className="text-center py-8 text-on-surface-variant">Tidak ada target pelanggan ditemukan.</div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant/30">
                      <th className="py-3 font-semibold text-on-surface">Pelanggan</th>
                      <th className="py-3 font-semibold text-on-surface">No. WA</th>
                      <th className="py-3 font-semibold text-on-surface">Status</th>
                      <th className="py-3 font-semibold text-on-surface text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/10">
                    {logsModal.logs.map((log) => (
                      <tr key={log.id} className="hover:bg-surface-container-low/30">
                        <td className="py-3 text-on-surface font-medium">{log.nama}</td>
                        <td className="py-3 text-on-surface-variant">{log.telepon}</td>
                        <td className="py-3">
                          <span className={`px-2 py-1 rounded-md text-xs font-bold uppercase ${log.status === 'sent' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                            {log.status === 'sent' ? 'Terkirim' : 'Pending'}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button onClick={() => handleSendWa(log)} className={`px-4 py-2 rounded-lg text-label-md font-bold flex items-center justify-center gap-2 ml-auto ${log.status === 'sent' ? 'bg-surface-container border border-outline-variant/30 text-on-surface-variant hover:bg-surface-container-high' : 'bg-[#25D366] text-white hover:bg-[#128C7E]'}`}>
                            <span className="material-symbols-outlined text-[18px]">chat</span>
                            {log.status === 'sent' ? 'Kirim Ulang WA' : 'Kirim WA'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
