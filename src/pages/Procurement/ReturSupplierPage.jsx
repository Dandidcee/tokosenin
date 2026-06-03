import { useState, useEffect } from "react";
import api from "../../lib/axios";
import { rupiah as formatRp } from "../../config";
import { useAuth } from "../../context/AuthContext";
import CustomDropdown from "../../components/CustomDropdown";
import AlertModal from "../../components/AlertModal";
import ConfirmModal from "../../components/ConfirmModal";

export default function ReturSupplierPage() {
  const { kasir } = useAuth();
  const [activeTab, setActiveTab] = useState("list");
  
  // Data
  const [returs, setReturs] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [cabang, setCabang] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form Create Retur
  const [formData, setFormData] = useState({
    supplier_id: "",
    cabang_id: "",
    retur_date: new Date().toISOString().split('T')[0],
    notes: ""
  });
  
  const [returItems, setReturItems] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [qty, setQty] = useState(1);
  const [reason, setReason] = useState("");
  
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
      const [rsRes, supRes, prodRes, cabRes] = await Promise.all([
        api.get("/procurement/retur"),
        api.get("/suppliers"),
        api.get("/products"),
        api.get("/cabang")
      ]);
      setReturs(rsRes.data);
      setSuppliers(supRes.data);
      setProducts(prodRes.data);
      setCabang(cabRes.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleAddProduct = () => {
    if (!selectedProduct) return showAlert("Pilih produk!");
    if (qty <= 0) return showAlert("Qty tidak valid!");
    
    const prod = products.find(p => p.id === selectedProduct);
    if (!prod) return;

    if (qty > prod.stok) return showAlert(`Qty melebihi stok yang ada! Stok saat ini: ${prod.stok}`);

    setReturItems([...returItems, {
      product_id: prod.id,
      nama_barang: prod.nama_barang,
      qty: Number(qty),
      reason: reason || "Rusak / Cacat"
    }]);
    
    setSelectedProduct("");
    setQty(1);
    setReason("");
  };

  const handleRemoveProduct = (index) => {
    const newItems = [...returItems];
    newItems.splice(index, 1);
    setReturItems(newItems);
  };

  const handleSubmitRetur = async (e) => {
    e.preventDefault();
    if (returItems.length === 0) return showAlert("Belum ada barang yang diretur!");
    if (!formData.supplier_id) return showAlert("Pilih supplier tujuan!");

    showConfirm("Perhatian: Melakukan retur akan MENGURANGI STOK BARANG saat ini. Lanjutkan?", async () => {
      try {
        await api.post("/procurement/retur", {
          ...formData,
          items: returItems
        });
        showAlert("Retur ke Supplier berhasil dicatat! Stok barang otomatis dikurangi.", "success", "Berhasil");
        setActiveTab("list");
        setReturItems([]);
        setFormData({ supplier_id: "", cabang_id: "", retur_date: new Date().toISOString().split('T')[0], notes: "" });
        fetchData();
      } catch (err) {
        showAlert("Gagal mencatat retur");
      }
    });
  };

  return (
    <>
      <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-8 space-y-6 min-h-[100dvh] animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-on-surface">Retur ke Supplier</h1>
          <p className="text-body-md text-on-surface-variant">Kembalikan barang rusak/cacat dan kurangi stok otomatis</p>
        </div>
        
        <div className="flex bg-surface-container rounded-xl p-1">
          <button 
            onClick={() => setActiveTab("list")}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-colors ${activeTab === 'list' ? 'bg-primary shadow-sm text-on-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
          >
            Riwayat Retur
          </button>
          <button 
            onClick={() => setActiveTab("create")}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-colors ${activeTab === 'create' ? 'bg-primary shadow-sm text-on-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
          >
            + Buat Retur Baru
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
                  <th className="p-4">No. Retur</th>
                  <th className="p-4">Supplier Tujuan</th>
                  <th className="p-4">Tgl Retur</th>
                  <th className="p-4">Diproses Oleh</th>
                  <th className="p-4">Catatan</th>
                </tr>
              </thead>
              <tbody>
                {returs.length === 0 ? (
                  <tr><td colSpan="5" className="p-8 text-center text-on-surface-variant">Belum ada riwayat retur ke supplier</td></tr>
                ) : (
                  returs.map(rs => (
                    <tr key={rs.id} className="border-b border-outline-variant/20 hover:bg-surface-container-lowest/50">
                      <td className="p-4 font-bold">{rs.retur_number}</td>
                      <td className="p-4">{rs.supplier_name || '-'}</td>
                      <td className="p-4">{rs.retur_date ? new Date(rs.retur_date).toLocaleDateString('id-ID') : '-'}</td>
                      <td className="p-4">{rs.processed_by_name || '-'}</td>
                      <td className="p-4 text-sm text-on-surface-variant">{rs.notes || '-'}</td>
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
              <h2 className="text-title-md font-bold mb-4">Pilih Barang yang Diretur</h2>
              
              <div className="flex flex-wrap items-start gap-4 mb-6">
                <div className="flex-auto min-w-[250px] w-full lg:w-auto">
                  <label className="text-xs font-bold text-on-surface-variant mb-1 block">Produk (Stok Tersedia)</label>
                  <CustomDropdown
                    options={products.map(p => ({ value: p.id, label: `${p.nama_barang} (Stok: ${p.stok})` }))}
                    value={selectedProduct}
                    onChange={(val) => setSelectedProduct(val)}
                    placeholder="Pilih Produk"
                    className="h-12 rounded-xl"
                  />
                </div>
                <div className="flex-1 min-w-[100px] w-full sm:w-auto">
                  <label className="text-xs font-bold text-on-surface-variant mb-1 block">Qty</label>
                  <input type="number" min="1" value={qty} onChange={e => setQty(e.target.value)} className="w-full h-12 px-3 rounded-xl border border-outline-variant/50 bg-surface focus:ring-2 focus:ring-primary outline-none text-center" />
                </div>
                <div className="flex-1 min-w-[150px] w-full sm:w-auto">
                  <label className="text-xs font-bold text-on-surface-variant mb-1 block">Alasan Retur</label>
                  <input type="text" placeholder="Misal: Rusak/Kadaluarsa" value={reason} onChange={e => setReason(e.target.value)} className="w-full h-12 px-3 rounded-xl border border-outline-variant/50 bg-surface focus:ring-2 focus:ring-primary outline-none" />
                </div>
                <div className="w-full md:w-auto flex items-end lg:pt-[22px]">
                  <button type="button" onClick={handleAddProduct} className="w-full h-12 px-8 bg-primary text-on-primary rounded-xl font-bold hover:opacity-90 transition-opacity">Tambah</button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-lowest border-b border-outline-variant/30 text-body-sm font-bold text-on-surface-variant">
                      <th className="p-3">Nama Barang</th>
                      <th className="p-3 text-center">Qty Retur</th>
                      <th className="p-3">Alasan</th>
                      <th className="p-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {returItems.length === 0 ? (
                      <tr><td colSpan="4" className="p-4 text-center text-on-surface-variant">Belum ada barang untuk diretur</td></tr>
                    ) : (
                      returItems.map((item, idx) => (
                        <tr key={idx} className="border-b border-outline-variant/20">
                          <td className="p-3 font-bold">{item.nama_barang}</td>
                          <td className="p-3 text-center text-error font-bold">-{item.qty}</td>
                          <td className="p-3">{item.reason}</td>
                          <td className="p-3 text-center">
                            <button onClick={() => handleRemoveProduct(idx)} className="text-on-surface-variant hover:text-error p-1 rounded">Batal</button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="bg-surface p-6 rounded-2xl border border-outline-variant/30 h-fit">
            <h2 className="text-title-md font-bold mb-4">Informasi Dokumen Retur</h2>
            <form onSubmit={handleSubmitRetur} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">Supplier Tujuan *</label>
                <CustomDropdown
                  options={suppliers.map(s => ({ value: s.id, label: s.name }))}
                  value={formData.supplier_id}
                  onChange={(val) => setFormData({...formData, supplier_id: val})}
                  placeholder="Pilih Supplier"
                  className="h-12 rounded-xl"
                />
              </div>
              
              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">Cabang Pengirim (Opsional)</label>
                <CustomDropdown
                  options={[{value: "", label: "Semua Cabang / Pusat"}, ...cabang.map(c => ({ value: c.id, label: c.nama_cabang }))]}
                  value={formData.cabang_id}
                  onChange={(val) => setFormData({...formData, cabang_id: val})}
                  placeholder="Semua Cabang / Pusat"
                  className="h-12 rounded-xl"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">Tanggal Retur *</label>
                <input required type="date" value={formData.retur_date} onChange={e => setFormData({...formData, retur_date: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface focus:ring-2 focus:ring-primary outline-none" />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">Catatan Tambahan</label>
                <textarea rows="3" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface focus:ring-2 focus:ring-primary outline-none"></textarea>
              </div>

              <button type="submit" className="w-full py-4 bg-primary text-on-primary rounded-xl font-bold hover:opacity-90 transition-opacity mt-4 flex items-center justify-center gap-2">
                <span className="material-symbols-outlined">local_shipping</span>
                Kirim Retur ke Supplier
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
