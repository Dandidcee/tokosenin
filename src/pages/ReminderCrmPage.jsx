import { useState, useEffect } from "react";
import api from "../lib/axios";
import CustomDropdown from "../components/CustomDropdown";

export default function ReminderCrmPage() {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ name: "", type: "due_date_reminder", channel: "whatsapp_link", message_template: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { fetchReminders(); }, []);

  const fetchReminders = async () => {
    try {
      const { data } = await api.get("/crm/campaigns");
      // Filter ONLY reminder types
      setReminders(data.filter(c => ['due_date_reminder', 'repeat_order_reminder'].includes(c.type)));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Hapus reminder ini?")) return;
    try {
      await api.delete(`/crm/campaigns/${id}`);
      fetchReminders();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/crm/campaigns", formData);
      setShowModal(false);
      setFormData({ name: "", type: "due_date_reminder", channel: "whatsapp_link", message_template: "" });
      fetchReminders();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Gagal menyimpan");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-on-surface">Memuat data Reminder...</div>;

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-8 space-y-6 min-h-[100dvh]">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-on-surface">Reminder CRM</h1>
          <p className="text-body-lg text-on-surface-variant">Buat pengingat otomatis untuk tagihan jatuh tempo dan repeat order.</p>
        </div>
        <button onClick={() => setShowModal(true)} className="h-12 bg-primary text-on-primary px-6 rounded-xl font-bold hover:bg-primary/90 transition-colors flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px]">notification_add</span>
          Buat Reminder
        </button>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-outline-variant/20 bg-surface-container-low/50">
              <th className="p-4 font-semibold text-on-surface text-label-lg w-16">No</th>
              <th className="p-4 font-semibold text-on-surface text-label-lg">Nama Reminder</th>
              <th className="p-4 font-semibold text-on-surface text-label-lg">Tipe</th>
              <th className="p-4 font-semibold text-on-surface text-label-lg">Status</th>
              <th className="p-4 font-semibold text-on-surface text-label-lg text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/10 text-body-md">
            {reminders.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-on-surface-variant">Belum ada reminder.</td></tr>
            ) : (
              reminders.map((r, i) => (
                <tr key={r.id} className="hover:bg-surface-container-low/30 transition-colors">
                  <td className="p-4 text-on-surface-variant">{i + 1}</td>
                  <td className="p-4 font-medium text-on-surface">{r.name}</td>
                  <td className="p-4 text-on-surface-variant capitalize">{r.type.replace(/_/g, ' ')}</td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${r.status === 'ready' ? 'bg-blue-100 text-blue-700' : 'bg-surface-variant text-on-surface-variant'}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <button onClick={() => handleDelete(r.id)} className="w-8 h-8 rounded-full text-error hover:bg-error/10 inline-flex items-center justify-center">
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
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 bg-primary text-on-primary flex justify-between items-center shrink-0">
              <div className="flex items-center gap-sm">
                <span className="material-symbols-outlined text-3xl">notification_add</span>
                <h2 className="text-title-lg font-bold">Buat Reminder Baru</h2>
              </div>
              <button onClick={() => setShowModal(false)} className="text-on-primary hover:text-white/80 transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-label-md font-medium text-on-surface mb-1">Nama Reminder</label>
                  <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full h-12 px-4 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface" placeholder="Misal: Tagihan Jatuh Tempo H-1" />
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
                        { label: "Jatuh Tempo (Due Date)", value: "due_date_reminder" },
                        { label: "Repeat Order", value: "repeat_order_reminder" }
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
                  <textarea required value={formData.message_template} onChange={e => setFormData({...formData, message_template: e.target.value})} className="w-full p-4 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface h-32 resize-none" placeholder="Halo {nama_pelanggan}, tagihan Anda jatuh tempo..." />
                  <p className="text-xs text-on-surface-variant mt-1">Gunakan {`{nama_pelanggan}`} atau {`{nominal_tagihan}`}.</p>
                </div>
                <div className="pt-4 flex gap-3">
                  <button type="button" onClick={() => setShowModal(false)} className="flex-1 h-12 rounded-lg font-medium bg-surface-container text-on-surface">Batal</button>
                  <button type="submit" disabled={submitting} className="flex-1 h-12 rounded-lg font-medium bg-primary text-on-primary">Buat Reminder</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
