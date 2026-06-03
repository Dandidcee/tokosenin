import { useState, useEffect } from "react";
import api from "../../lib/axios";
import { rupiah as formatRp } from "../../config";
import CustomDropdown from "../../components/CustomDropdown";
import AlertModal from "../../components/AlertModal";
import ConfirmModal from "../../components/ConfirmModal";

export default function PenerimaanPage() {
  const [activeTab, setActiveTab] = useState("list"); // 'list', 'create'
  
  // Data
  const [penerimaan, setPenerimaan] = useState([]);
  const [pos, setPos] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [cabang, setCabang] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form Create Penerimaan
  const [formData, setFormData] = useState({
    po_id: "",
    supplier_id: "",
    cabang_id: "",
    received_date: new Date().toISOString().split('T')[0],
    notes: ""
  });
  
  const [receivedItems, setReceivedItems] = useState([]);
  
  const [alertData, setAlertData] = useState({ isOpen: false, type: "error", title: "", message: "" });
  const showAlert = (message, type = "error", title = "Perhatian") => setAlertData({ isOpen: true, type, title, message });

  const [confirmData, setConfirmData] = useState({ isOpen: false, message: "", onConfirm: null });
  const showConfirm = (message, onConfirm) => setConfirmData({ isOpen: true, message, onConfirm });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pbRes, poRes, supRes, cabRes] = await Promise.all([
        api.get("/procurement/penerimaan"),
        api.get("/procurement/po"), // Get all PO, filter status='approved' nanti di frontend
        api.get("/suppliers"),
        api.get("/cabang")
      ]);
      setPenerimaan(pbRes.data);
      setPos(poRes.data.filter(po => po.status === 'approved'));
      setSuppliers(supRes.data);
      setCabang(cabRes.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleSelectPO = (poId) => {
    setFormData({ ...formData, po_id: poId });
    if (!poId) {
        setReceivedItems([]);
        return;
    }
    
    const selectedPo = pos.find(p => String(p.id) === String(poId));
    if (selectedPo) {
        setFormData(prev => ({
            ...prev,
            supplier_id: selectedPo.supplier_id || "",
            cabang_id: selectedPo.cabang_id || ""
        }));
        
        // Auto-fill items based on PO
        const items = (selectedPo.items || []).map(item => ({
            product_id: item.product_id,
            nama_barang: item.nama_barang,
            qty_ordered: item.qty,
            qty: item.qty, // default received = ordered
            kondisi: 'bagus',
            notes: ''
        }));
        setReceivedItems(items);
    }
  };

  const handleSubmitPenerimaan = async (e) => {
    e.preventDefault();
    if (receivedItems.length === 0) return showAlert("Belum ada barang yang diterima!");
    if (!formData.supplier_id) return showAlert("Pilih supplier!");

    // Konfirmasi
    showConfirm("Pastikan Qty dan Kondisi sudah benar. Menerima barang akan OTOMATIS MENAMBAH STOK. Lanjutkan?", async () => {
      try {
        await api.post("/procurement/penerimaan", {
          ...formData,
          items: receivedItems
        });
        showAlert("Penerimaan barang berhasil dicatat! Stok otomatis bertambah untuk barang kondisi bagus.", "success", "Berhasil");
        setActiveTab("list");
        setReceivedItems([]);
        setFormData({ po_id: "", supplier_id: "", cabang_id: "", received_date: new Date().toISOString().split('T')[0], notes: "" });
        fetchData();
      } catch (err) {
        showAlert("Gagal mencatat penerimaan");
      }
    });
  };

  return (
    <>
      <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-8 space-y-6 min-h-[100dvh] animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-on-surface">Penerimaan Barang</h1>
          <p className="text-body-md text-on-surface-variant">Terima barang dari Supplier & otomatis tambah stok</p>
        </div>
        
        <div className="flex bg-surface-container rounded-xl p-1">
          <button 
            onClick={() => setActiveTab("list")}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-colors ${activeTab === 'list' ? 'bg-primary shadow-sm text-on-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
          >
            Riwayat Terima
          </button>
          <button 
            onClick={() => setActiveTab("create")}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-colors ${activeTab === 'create' ? 'bg-primary shadow-sm text-on-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
          >
            + Catat Penerimaan
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-on-surface-variant">Memuat data...</div>
      ) : activeTab === "list" ? (
        <div className="bg-surface rounded-2xl border border-outline-variant/30 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-lowest border-b border-outline-variant/30 text-body-sm font-bold text-on-surface-variant">
                  <th className="p-4">No. Penerimaan</th>
                  <th className="p-4">Referensi PO</th>
                  <th className="p-4">Supplier</th>
                  <th className="p-4">Tgl Terima</th>
                  <th className="p-4">Penerima</th>
                </tr>
              </thead>
              <tbody>
                {penerimaan.length === 0 ? (
                  <tr><td colSpan="5" className="p-8 text-center text-on-surface-variant">Belum ada riwayat penerimaan</td></tr>
                ) : (
                  penerimaan.map(pb => (
                    <tr key={pb.id} className="border-b border-outline-variant/20 hover:bg-surface-container-lowest/50">
                      <td className="p-4 font-bold">{pb.receipt_number}</td>
                      <td className="p-4">{pb.po_number || 'Tanpa PO'}</td>
                      <td className="p-4">{pb.supplier_name || '-'}</td>
                      <td className="p-4">{pb.received_date ? new Date(pb.received_date).toLocaleDateString('id-ID') : '-'}</td>
                      <td className="p-4">{pb.received_by_name || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-surface p-6 rounded-2xl border border-outline-variant/30">
              <h2 className="text-title-md font-bold mb-4">Daftar Barang Diterima</h2>
              
              {receivedItems.length === 0 ? (
                <div className="p-8 text-center border-2 border-dashed border-outline-variant/30 rounded-xl">
                  Pilih "Referensi PO" di panel sebelah kanan untuk memuat daftar barang secara otomatis.
                </div>
              ) : (
                <div className="space-y-4">
                  {receivedItems.map((item, idx) => (
                    <div key={idx} className="flex flex-col md:flex-row gap-4 items-center p-4 border border-outline-variant/30 rounded-xl bg-surface-container-lowest shadow-sm">
                      <div className="flex-1 w-full md:w-auto">
                        <div className="font-bold text-base text-on-surface mb-1">{item.nama_barang}</div>
                        {item.qty_ordered && <div className="text-xs text-on-surface-variant font-medium">Dipesan di PO: <span className="font-bold">{item.qty_ordered}</span></div>}
                      </div>
                      
                      <div className="flex w-full md:w-auto gap-4 items-center border-t md:border-t-0 md:border-l border-outline-variant/20 pt-4 md:pt-0 md:pl-4">
                        <div className="flex flex-col gap-1 w-24 shrink-0">
                          <label className="text-[11px] uppercase tracking-wider font-bold text-on-surface-variant">Qty Terima</label>
                          <input 
                            type="number" min="0" 
                            value={item.qty}
                            onChange={e => {
                              const newItems = [...receivedItems];
                              newItems[idx].qty = Number(e.target.value);
                              setReceivedItems(newItems);
                            }}
                            className="w-full h-11 px-3 rounded-xl border border-outline-variant/50 focus:border-primary focus:ring-1 focus:ring-primary text-center font-bold text-body-lg outline-none bg-surface"
                          />
                        </div>

                        <div className="flex flex-col gap-1 flex-1 min-w-[150px]">
                          <label className="text-[11px] uppercase tracking-wider font-bold text-on-surface-variant mb-1">Kondisi</label>
                          <CustomDropdown
                            options={[
                              { value: "bagus", label: "Bagus (Masuk Stok)" },
                              { value: "rusak", label: "Rusak (Retur/Buang)" }
                            ]}
                            value={item.kondisi}
                            onChange={(val) => {
                              const newItems = [...receivedItems];
                              newItems[idx].kondisi = val;
                              setReceivedItems(newItems);
                            }}
                            searchable={false}
                            className="h-11 rounded-xl"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-surface p-6 rounded-2xl border border-outline-variant/30 h-fit">
            <h2 className="text-title-md font-bold mb-4">Informasi Dokumen</h2>
            <form onSubmit={handleSubmitPenerimaan} className="space-y-4">
              
              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">Referensi PO (Opsional)</label>
                <CustomDropdown
                  options={[
                    { value: "", label: "Tanpa PO (Terima Langsung)" },
                    ...pos.map(p => ({ value: p.id, label: `${p.po_number} (Tgl: ${p.expected_date ? new Date(p.expected_date).toLocaleDateString('id') : '-'})` }))
                  ]}
                  value={formData.po_id}
                  onChange={(val) => handleSelectPO(val)}
                  placeholder="Tanpa PO"
                  className="h-12 rounded-xl"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">Supplier Asal *</label>
                <CustomDropdown
                  options={suppliers.map(s => ({ value: s.id, label: s.name }))}
                  value={formData.supplier_id}
                  onChange={(val) => setFormData({...formData, supplier_id: val})}
                  disabled={!!formData.po_id}
                  placeholder="Pilih Supplier"
                  className="h-12 rounded-xl"
                />
              </div>
              
              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">Cabang Penyimpan</label>
                <CustomDropdown
                  options={[{value: "", label: "Semua Cabang / Pusat"}, ...cabang.map(c => ({ value: c.id, label: c.nama_cabang }))]}
                  value={formData.cabang_id}
                  onChange={(val) => setFormData({...formData, cabang_id: val})}
                  placeholder="Semua Cabang / Pusat"
                  className="h-12 rounded-xl"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">Tanggal Terima *</label>
                <input required type="date" value={formData.received_date} onChange={e => setFormData({...formData, received_date: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface focus:ring-2 focus:ring-primary outline-none" />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">Catatan Tambahan</label>
                <textarea rows="3" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface focus:ring-2 focus:ring-primary outline-none"></textarea>
              </div>

              <button type="submit" className="w-full py-4 bg-primary text-on-primary rounded-xl font-bold hover:opacity-90 transition-opacity mt-4">
                Konfirmasi Penerimaan Stok
              </button>
            </form>
          </div>
        </div>
      )}
      
      </main>

      {/* Custom Modals */}
      <AlertModal 
        isOpen={alertData.isOpen} 
        onClose={() => setAlertData({ ...alertData, isOpen: false })} 
        title={alertData.title} 
        message={alertData.message} 
        type={alertData.type} 
      />
      <ConfirmModal 
        isOpen={confirmData.isOpen} 
        onClose={() => setConfirmData({ ...confirmData, isOpen: false })} 
        onConfirm={confirmData.onConfirm} 
        message={confirmData.message} 
      />
    </>
  );
}
