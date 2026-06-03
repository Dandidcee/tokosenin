import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { fetchSuppliers, addSupplier, updateSupplier, deleteSupplier, fetchPayables, addPayable, updatePayable, deletePayable, fetchPayablePayments, addPayablePayment, deletePayablePayment } from "../services/supplierService";
import LoadingDots from "../components/LoadingDots";
import { useAuth } from "../context/AuthContext";

export default function ManajemenSupplierPage() {
  const { kasir } = useAuth();
  const [activeTab, setActiveTab] = useState("supplier"); // supplier or payable
  
  // States
  const [suppliers, setSuppliers] = useState([]);
  const [payables, setPayables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [saving, setSaving] = useState(false);

  // Modal states
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [showPayableModal, setShowPayableModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  
  // Forms
  const [supplierForm, setSupplierForm] = useState({ name: "", phone: "", email: "", address: "" });
  const [payableForm, setPayableForm] = useState({ supplier_id: "", document_number: "", total: "", due_date: "", note: "" });
  const [paymentForm, setPaymentForm] = useState({ paid_at: new Date().toISOString().split('T')[0], amount: "", method: "Cash", note: "" });

  const [paymentsList, setPaymentsList] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const supp = await fetchSuppliers();
      setSuppliers(supp);
      const paya = await fetchPayables();
      setPayables(paya);
    } catch (err) {
      console.error(err);
      alert("Gagal memuat data supplier");
    } finally {
      setLoading(false);
    }
  };

  if (kasir?.role !== 'admin' && kasir?.role !== 'pemilik') {
    return (
      <div className="flex h-[100vh] items-center justify-center lg:ml-[var(--sidebar-width,280px)]">
        <h2 className="text-display-sm text-on-surface font-bold">Akses Ditolak</h2>
      </div>
    );
  }

  // --- Supplier Handlers ---
  const handleOpenSupplierModal = (item = null) => {
    setSelectedItem(item);
    if (item) {
      setSupplierForm({ name: item.name || "", phone: item.phone || "", email: item.email || "", address: item.address || "" });
    } else {
      setSupplierForm({ name: "", phone: "", email: "", address: "" });
    }
    setShowSupplierModal(true);
  };

  const handleSaveSupplier = async (e) => {
    e.preventDefault();
    if (!supplierForm.name) return alert("Nama wajib diisi");
    setSaving(true);
    try {
      if (selectedItem) await updateSupplier(selectedItem.id, supplierForm);
      else await addSupplier(supplierForm);
      await loadData();
      setShowSupplierModal(false);
    } catch (err) {
      alert("Gagal menyimpan data");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSupplier = async (id) => {
    if (!confirm("Hapus supplier ini?")) return;
    try {
      await deleteSupplier(id);
      await loadData();
    } catch (err) {
      alert("Gagal menghapus");
    }
  };

  // --- Payable Handlers ---
  const handleOpenPayableModal = (item = null) => {
    setSelectedItem(item);
    if (item) {
      setPayableForm({ supplier_id: item.supplier_id || "", document_number: item.document_number || "", total: item.total || "", due_date: item.due_date || "", note: item.note || "" });
    } else {
      setPayableForm({ supplier_id: "", document_number: "", total: "", due_date: "", note: "" });
    }
    setShowPayableModal(true);
  };

  const handleSavePayable = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (selectedItem) await updatePayable(selectedItem.id, payableForm);
      else await addPayable(payableForm);
      await loadData();
      setShowPayableModal(false);
    } catch (err) {
      alert("Gagal menyimpan data");
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePayable = async (id) => {
    if (!confirm("Hapus data hutang ini?")) return;
    try {
      await deletePayable(id);
      await loadData();
    } catch (err) {
      alert("Gagal menghapus");
    }
  };

  const handleOpenPayments = async (payable) => {
    setSelectedItem(payable);
    setShowPaymentModal(true);
    try {
      const pmts = await fetchPayablePayments(payable.id);
      setPaymentsList(pmts);
    } catch (err) {
      alert("Gagal memuat riwayat bayar");
    }
  };

  const handleSavePayment = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addPayablePayment(selectedItem.id, paymentForm);
      const pmts = await fetchPayablePayments(selectedItem.id);
      setPaymentsList(pmts);
      await loadData();
      setPaymentForm({ ...paymentForm, amount: "", note: "" });
    } catch (err) {
      alert("Gagal menyimpan pembayaran");
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePayment = async (id) => {
    if (!confirm("Hapus pembayaran ini?")) return;
    try {
      await deletePayablePayment(id);
      const pmts = await fetchPayablePayments(selectedItem.id);
      setPaymentsList(pmts);
      await loadData();
    } catch(err) {
      alert("Gagal hapus");
    }
  };

  if (loading) {
    return (
      <div className="flex h-[100vh] items-center justify-center lg:ml-[var(--sidebar-width,280px)]">
        <LoadingDots size="lg" className="text-primary" />
      </div>
    );
  }

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-margin-page min-h-screen">
      {/* Header */}
      <section className="mb-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-primary p-6 md:p-8 rounded-2xl shadow-sm relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-display-sm text-on-primary font-bold flex items-center gap-3">
              <span className="material-symbols-outlined text-[40px]">inventory_2</span>
              Manajemen Supplier & Hutang
            </h2>
            <p className="text-body-lg text-on-primary/80 mt-2 max-w-2xl leading-relaxed">
              Kelola daftar pemasok barang dan riwayat hutang (payables).
            </p>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex border-b border-outline-variant/30 mb-6">
        <button
          onClick={() => setActiveTab('supplier')}
          className={`px-6 py-3 font-bold text-label-lg transition-colors border-b-2 ${activeTab === 'supplier' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
        >
          Data Supplier
        </button>
        <button
          onClick={() => setActiveTab('payable')}
          className={`px-6 py-3 font-bold text-label-lg transition-colors border-b-2 ${activeTab === 'payable' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
        >
          Hutang / Payables
        </button>
      </div>

      {activeTab === 'supplier' && (
        <>
          <div className="flex flex-col sm:flex-row justify-between items-center gap-sm mb-md">
            <input
              type="text"
              placeholder="Cari supplier..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-96 px-4 py-2.5 bg-surface rounded-xl border border-outline-variant/30 text-body-md focus:ring-2 focus:ring-primary outline-none"
            />
            <button
              onClick={() => handleOpenSupplierModal()}
              className="w-full sm:w-auto px-6 py-2.5 bg-primary text-on-primary rounded-xl font-bold flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined">add</span> Tambah Supplier
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md">
            {suppliers.filter(s => !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase())).map(s => (
              <div key={s.id} className="bg-surface p-5 rounded-2xl border border-outline-variant/30 shadow-sm flex flex-col">
                <h3 className="text-title-md font-bold">{s.name}</h3>
                <div className="text-body-sm text-on-surface-variant mt-2 space-y-1 flex-1">
                  <p><span className="material-symbols-outlined text-[14px] align-middle mr-1">call</span> {s.phone || "-"}</p>
                  <p><span className="material-symbols-outlined text-[14px] align-middle mr-1">mail</span> {s.email || "-"}</p>
                  <p><span className="material-symbols-outlined text-[14px] align-middle mr-1">location_on</span> {s.address || "-"}</p>
                </div>
                <div className="flex gap-2 mt-4 pt-4 border-t border-outline-variant/20">
                  <button onClick={() => handleOpenSupplierModal(s)} className="flex-1 bg-secondary-container text-on-secondary-container py-2 rounded-lg font-bold">Edit</button>
                  <button onClick={() => handleDeleteSupplier(s.id)} className="flex-1 bg-error-container text-on-error-container py-2 rounded-lg font-bold">Hapus</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {activeTab === 'payable' && (
        <>
          <div className="flex flex-col sm:flex-row justify-between items-center gap-sm mb-md">
            <input
              type="text"
              placeholder="Cari hutang / supplier..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-96 px-4 py-2.5 bg-surface rounded-xl border border-outline-variant/30 text-body-md focus:ring-2 focus:ring-primary outline-none"
            />
            <button
              onClick={() => handleOpenPayableModal()}
              className="w-full sm:w-auto px-6 py-2.5 bg-primary text-on-primary rounded-xl font-bold flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined">add</span> Tambah Hutang
            </button>
          </div>

          <div className="overflow-x-auto bg-surface rounded-2xl border border-outline-variant/30 shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-lowest text-on-surface-variant text-label-md uppercase tracking-wider">
                  <th className="p-4 border-b border-outline-variant/30">Supplier</th>
                  <th className="p-4 border-b border-outline-variant/30">No Dokumen</th>
                  <th className="p-4 border-b border-outline-variant/30 text-right">Total</th>
                  <th className="p-4 border-b border-outline-variant/30 text-right">Terbayar</th>
                  <th className="p-4 border-b border-outline-variant/30 text-center">Status</th>
                  <th className="p-4 border-b border-outline-variant/30 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {payables.filter(p => !searchQuery || p.supplier_name?.toLowerCase().includes(searchQuery.toLowerCase()) || p.document_number?.toLowerCase().includes(searchQuery.toLowerCase())).map(p => (
                  <tr key={p.id} className="hover:bg-surface-container-lowest transition-colors text-body-md">
                    <td className="p-4 border-b border-outline-variant/20 font-bold">{p.supplier_name}</td>
                    <td className="p-4 border-b border-outline-variant/20">{p.document_number}</td>
                    <td className="p-4 border-b border-outline-variant/20 text-right text-primary font-bold">Rp {Number(p.total).toLocaleString('id-ID')}</td>
                    <td className="p-4 border-b border-outline-variant/20 text-right text-green-600 font-bold">Rp {Number(p.paid).toLocaleString('id-ID')}</td>
                    <td className="p-4 border-b border-outline-variant/20 text-center">
                      <span className={`px-2 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider ${
                        p.status === 'paid' ? 'bg-green-100 text-green-700' :
                        p.status === 'partial' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="p-4 border-b border-outline-variant/20 text-center flex justify-center gap-2">
                      <button onClick={() => handleOpenPayments(p)} className="p-2 bg-primary/10 text-primary rounded-lg" title="Bayar">
                        <span className="material-symbols-outlined text-[18px]">payments</span>
                      </button>
                      <button onClick={() => handleOpenPayableModal(p)} className="p-2 bg-secondary-container text-on-secondary-container rounded-lg" title="Edit">
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      <button onClick={() => handleDeletePayable(p.id)} className="p-2 bg-error-container text-on-error-container rounded-lg" title="Hapus">
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Supplier Modal */}
      {showSupplierModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-surface w-full max-w-lg rounded-2xl shadow-xl flex flex-col">
            <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center bg-primary text-on-primary rounded-t-2xl">
              <h2 className="text-title-lg font-bold">{selectedItem ? "Edit Supplier" : "Tambah Supplier"}</h2>
              <button onClick={() => setShowSupplierModal(false)}><span className="material-symbols-outlined">close</span></button>
            </div>
            <form onSubmit={handleSaveSupplier} className="p-6 flex flex-col gap-4">
              <input type="text" placeholder="Nama Supplier" required value={supplierForm.name} onChange={e => setSupplierForm({...supplierForm, name: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest" />
              <input type="text" placeholder="No HP" value={supplierForm.phone} onChange={e => setSupplierForm({...supplierForm, phone: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest" />
              <input type="email" placeholder="Email" value={supplierForm.email} onChange={e => setSupplierForm({...supplierForm, email: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest" />
              <textarea placeholder="Alamat" value={supplierForm.address} onChange={e => setSupplierForm({...supplierForm, address: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest" rows="3"></textarea>
              <div className="flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setShowSupplierModal(false)} className="px-6 py-2 bg-surface-variant text-on-surface-variant rounded-xl font-bold">Batal</button>
                <button type="submit" disabled={saving} className="px-6 py-2 bg-primary text-on-primary rounded-xl font-bold">{saving ? "Menyimpan..." : "Simpan"}</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Payable Modal */}
      {showPayableModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-surface w-full max-w-lg rounded-2xl shadow-xl flex flex-col">
            <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center bg-primary text-on-primary rounded-t-2xl">
              <h2 className="text-title-lg font-bold">{selectedItem ? "Edit Hutang" : "Tambah Hutang"}</h2>
              <button onClick={() => setShowPayableModal(false)}><span className="material-symbols-outlined">close</span></button>
            </div>
            <form onSubmit={handleSavePayable} className="p-6 flex flex-col gap-4">
              <select required value={payableForm.supplier_id} onChange={e => setPayableForm({...payableForm, supplier_id: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest">
                <option value="">Pilih Supplier</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <input type="text" placeholder="No Dokumen / Invoice" value={payableForm.document_number} onChange={e => setPayableForm({...payableForm, document_number: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest" />
              <input type="number" required placeholder="Total Hutang" value={payableForm.total} onChange={e => setPayableForm({...payableForm, total: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest" />
              <input type="date" value={payableForm.due_date?.split('T')[0] || ''} onChange={e => setPayableForm({...payableForm, due_date: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest" />
              <textarea placeholder="Catatan" value={payableForm.note} onChange={e => setPayableForm({...payableForm, note: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest" rows="2"></textarea>
              <div className="flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setShowPayableModal(false)} className="px-6 py-2 bg-surface-variant text-on-surface-variant rounded-xl font-bold">Batal</button>
                <button type="submit" disabled={saving} className="px-6 py-2 bg-primary text-on-primary rounded-xl font-bold">{saving ? "Menyimpan..." : "Simpan"}</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Payment Modal */}
      {showPaymentModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-surface w-full max-w-2xl rounded-2xl shadow-xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center bg-primary text-on-primary rounded-t-2xl shrink-0">
              <h2 className="text-title-lg font-bold">Pembayaran Hutang: {selectedItem?.document_number}</h2>
              <button onClick={() => setShowPaymentModal(false)}><span className="material-symbols-outlined">close</span></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
              <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/30 flex justify-between items-center">
                <div>
                  <p className="text-label-sm text-on-surface-variant">Total Hutang</p>
                  <p className="text-title-md font-bold text-primary">Rp {Number(selectedItem?.total).toLocaleString('id-ID')}</p>
                </div>
                <div className="text-right">
                  <p className="text-label-sm text-on-surface-variant">Sisa Hutang</p>
                  <p className="text-title-md font-bold text-error">Rp {(Number(selectedItem?.total) - Number(selectedItem?.paid)).toLocaleString('id-ID')}</p>
                </div>
              </div>

              <div className="border border-outline-variant/30 rounded-xl overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-surface-container-lowest">
                    <tr>
                      <th className="p-3 border-b text-label-sm uppercase">Tanggal</th>
                      <th className="p-3 border-b text-label-sm uppercase text-right">Nominal</th>
                      <th className="p-3 border-b text-label-sm uppercase text-center">Metode</th>
                      <th className="p-3 border-b text-label-sm uppercase text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paymentsList.map(pmt => (
                      <tr key={pmt.id} className="border-b last:border-0 hover:bg-surface-container-lowest">
                        <td className="p-3 text-body-sm">{new Date(pmt.paid_at).toLocaleDateString('id-ID')}</td>
                        <td className="p-3 text-body-sm text-right font-bold text-green-600">Rp {Number(pmt.amount).toLocaleString('id-ID')}</td>
                        <td className="p-3 text-body-sm text-center">{pmt.method}</td>
                        <td className="p-3 text-center">
                          <button onClick={() => handleDeletePayment(pmt.id)} className="text-error"><span className="material-symbols-outlined text-[18px]">delete</span></button>
                        </td>
                      </tr>
                    ))}
                    {paymentsList.length === 0 && <tr><td colSpan="4" className="p-4 text-center text-on-surface-variant">Belum ada riwayat bayar</td></tr>}
                  </tbody>
                </table>
              </div>

              <form onSubmit={handleSavePayment} className="flex flex-col gap-3 bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/30">
                <h3 className="font-bold mb-2">Tambah Pembayaran</h3>
                <div className="flex gap-3">
                  <input type="date" required value={paymentForm.paid_at} onChange={e => setPaymentForm({...paymentForm, paid_at: e.target.value})} className="flex-1 p-3 rounded-xl border border-outline-variant/50 bg-surface" />
                  <input type="number" required placeholder="Nominal" value={paymentForm.amount} onChange={e => setPaymentForm({...paymentForm, amount: e.target.value})} className="flex-1 p-3 rounded-xl border border-outline-variant/50 bg-surface" />
                  <select value={paymentForm.method} onChange={e => setPaymentForm({...paymentForm, method: e.target.value})} className="flex-1 p-3 rounded-xl border border-outline-variant/50 bg-surface">
                    <option value="Cash">Cash</option>
                    <option value="Transfer">Transfer</option>
                  </select>
                </div>
                <input type="text" placeholder="Catatan (Opsional)" value={paymentForm.note} onChange={e => setPaymentForm({...paymentForm, note: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface" />
                <button type="submit" disabled={saving || Number(selectedItem?.total) - Number(selectedItem?.paid) <= 0} className="w-full mt-2 py-3 bg-primary text-on-primary rounded-xl font-bold hover:bg-primary/90 disabled:opacity-50">
                  {saving ? "Menyimpan..." : "Simpan Pembayaran"}
                </button>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}
    </main>
  );
}
