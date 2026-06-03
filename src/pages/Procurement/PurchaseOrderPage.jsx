import { useState, useEffect } from "react";
import api from "../../lib/axios";
import { rupiah as formatRp } from "../../config";
import { useAuth } from "../../context/AuthContext";
import CustomDropdown from "../../components/CustomDropdown";
import AlertModal from "../../components/AlertModal";
import ConfirmModal from "../../components/ConfirmModal";

export default function PurchaseOrderPage() {
  const { kasir } = useAuth();
  const isAdmin = kasir?.role === "admin";
  const [activeTab, setActiveTab] = useState("list"); // 'list', 'create'
  
  // Data
  const [pos, setPos] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [cabang, setCabang] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form Create PO
  const [formData, setFormData] = useState({
    supplier_id: "",
    cabang_id: "",
    expected_date: "",
    notes: ""
  });
  const [poItems, setPoItems] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [qty, setQty] = useState(1);
  const [unitPrice, setUnitPrice] = useState(0);
  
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
      const [poRes, supRes, prodRes, cabRes] = await Promise.all([
        api.get("/procurement/po"),
        api.get("/suppliers"),
        api.get("/products"),
        api.get("/cabang")
      ]);
      setPos(poRes.data);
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

    setPoItems([...poItems, {
      product_id: prod.id,
      nama_barang: prod.nama_barang,
      qty: Number(qty),
      unit_price: Number(unitPrice) || Number(prod.modal || 0)
    }]);
    
    setSelectedProduct("");
    setQty(1);
    setUnitPrice(0);
  };

  const handleRemoveProduct = (index) => {
    const newItems = [...poItems];
    newItems.splice(index, 1);
    setPoItems(newItems);
  };

  const handleSubmitPO = async (e) => {
    e.preventDefault();
    if (poItems.length === 0) return showAlert("Belum ada barang yang ditambahkan!");
    if (!formData.supplier_id) return showAlert("Pilih supplier!");

    try {
      await api.post("/procurement/po", {
        ...formData,
        items: poItems
      });
      showAlert("PO berhasil dibuat (Draft)!", "success", "Berhasil");
      setActiveTab("list");
      setPoItems([]);
      setFormData({ supplier_id: "", cabang_id: "", expected_date: "", notes: "" });
      fetchData();
    } catch (err) {
      showAlert("Gagal membuat PO");
    }
  };

  const handleApprovePO = async (poId, status) => {
    showConfirm(`Yakin ingin merubah status menjadi ${status}?`, async () => {
      try {
        await api.put(`/procurement/po/${poId}/status`, { status });
        showAlert(`Status PO berhasil diubah menjadi ${status}`, "success", "Berhasil");
        fetchData();
      } catch (err) {
        showAlert("Gagal merubah status PO");
      }
    });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'draft': return <span className="px-2 py-1 bg-surface-container-high rounded-lg text-xs font-bold text-on-surface-variant uppercase">Draft</span>;
      case 'approved': return <span className="px-2 py-1 bg-primary/20 text-primary rounded-lg text-xs font-bold uppercase">Disetujui</span>;
      case 'rejected': return <span className="px-2 py-1 bg-error/20 text-error rounded-lg text-xs font-bold uppercase">Ditolak</span>;
      case 'completed': return <span className="px-2 py-1 bg-green-500/20 text-green-700 rounded-lg text-xs font-bold uppercase">Selesai</span>;
      default: return <span>{status}</span>;
    }
  };

  return (
    <>
      <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-8 space-y-6 min-h-[100dvh] animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-on-surface">Purchase Order (PO)</h1>
          <p className="text-body-md text-on-surface-variant">Manajemen pemesanan stok ke supplier</p>
        </div>
        
        <div className="flex bg-surface-container rounded-xl p-1">
          <button 
            onClick={() => setActiveTab("list")}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-colors ${activeTab === 'list' ? 'bg-primary shadow-sm text-on-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
          >
            Daftar PO
          </button>
          <button 
            onClick={() => setActiveTab("create")}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-colors ${activeTab === 'create' ? 'bg-primary shadow-sm text-on-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
          >
            + Buat PO Baru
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
                  <th className="p-4">No. PO</th>
                  <th className="p-4">Supplier</th>
                  <th className="p-4">Tgl Diharapkan</th>
                  {isAdmin && <th className="p-4">Total</th>}
                  <th className="p-4">Status</th>
                  <th className="p-4">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {pos.length === 0 ? (
                  <tr><td colSpan={isAdmin ? "6" : "5"} className="p-8 text-center text-on-surface-variant">Belum ada data Purchase Order</td></tr>
                ) : (
                  pos.map(po => (
                    <tr key={po.id} className="border-b border-outline-variant/20 hover:bg-surface-container-lowest/50">
                      <td className="p-4 font-bold">{po.po_number}</td>
                      <td className="p-4">{po.supplier_name || '-'}</td>
                      <td className="p-4">{po.expected_date ? new Date(po.expected_date).toLocaleDateString('id-ID') : '-'}</td>
                      {isAdmin && <td className="p-4 font-bold text-primary">{formatRp(po.total_amount)}</td>}
                      <td className="p-4">{getStatusBadge(po.status)}</td>
                      <td className="p-4">
                        {isAdmin && po.status === 'draft' && (
                          <div className="flex gap-2">
                            <button onClick={() => handleApprovePO(po.id, 'approved')} className="px-3 py-1 bg-primary text-on-primary rounded-lg text-xs font-bold">Setujui</button>
                            <button onClick={() => handleApprovePO(po.id, 'rejected')} className="px-3 py-1 bg-error text-onError rounded-lg text-xs font-bold">Tolak</button>
                          </div>
                        )}
                      </td>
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
              <h2 className="text-title-md font-bold mb-4">Pilih Barang</h2>
              
              <div className="flex flex-wrap items-start gap-4 mb-6">
                <div className="flex-auto min-w-[250px] w-full lg:w-auto">
                  <label className="text-xs font-bold text-on-surface-variant mb-1 block">Produk</label>
                  <CustomDropdown
                    options={products.map(p => ({ value: p.id, label: `${p.nama_barang} (Stok: ${p.stok})` }))}
                    value={selectedProduct}
                    onChange={(val) => {
                      setSelectedProduct(val);
                      const p = products.find(prod => prod.id === val);
                      if (p) setUnitPrice(p.modal || 0);
                    }}
                    placeholder="Pilih Produk"
                    className="h-12 rounded-xl"
                  />
                </div>
                <div className="flex-1 min-w-[100px] w-full sm:w-auto">
                  <label className="text-xs font-bold text-on-surface-variant mb-1 block">Qty</label>
                  <input type="number" min="1" value={qty} onChange={e => setQty(e.target.value)} className="w-full h-12 px-3 rounded-xl border border-outline-variant/50 bg-surface focus:ring-2 focus:ring-primary outline-none text-center" />
                </div>
                {isAdmin && (
                  <div className="flex-1 min-w-[150px] w-full sm:w-auto">
                    <label className="text-xs font-bold text-on-surface-variant mb-1 block">Harga Satuan Modal</label>
                    <input type="number" value={unitPrice} onChange={e => setUnitPrice(e.target.value)} className="w-full h-12 px-3 rounded-xl border border-outline-variant/50 bg-surface focus:ring-2 focus:ring-primary outline-none" />
                  </div>
                )}
                <div className="w-full md:w-auto flex items-end lg:pt-[22px]">
                  <button type="button" onClick={handleAddProduct} className="w-full h-12 px-8 bg-primary text-on-primary rounded-xl font-bold hover:opacity-90 transition-opacity">Tambah</button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-lowest border-b border-outline-variant/30 text-body-sm font-bold text-on-surface-variant">
                      <th className="p-3">Nama Barang</th>
                      <th className="p-3 text-center">Qty</th>
                      {isAdmin && (
                        <>
                          <th className="p-3 text-right">Harga Satuan</th>
                          <th className="p-3 text-right">Subtotal</th>
                        </>
                      )}
                      <th className="p-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {poItems.length === 0 ? (
                      <tr><td colSpan={isAdmin ? "5" : "3"} className="p-4 text-center text-on-surface-variant">Belum ada barang</td></tr>
                    ) : (
                      poItems.map((item, idx) => (
                        <tr key={idx} className="border-b border-outline-variant/20">
                          <td className="p-3 font-bold">{item.nama_barang}</td>
                          <td className="p-3 text-center">{item.qty}</td>
                          {isAdmin && (
                            <>
                              <td className="p-3 text-right">{formatRp(item.unit_price)}</td>
                              <td className="p-3 text-right font-bold text-primary">{formatRp(item.qty * item.unit_price)}</td>
                            </>
                          )}
                          <td className="p-3 text-center">
                            <button onClick={() => handleRemoveProduct(idx)} className="text-error hover:text-onError hover:bg-error p-1 rounded">Hapus</button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {poItems.length > 0 && isAdmin && (
                    <tfoot>
                      <tr>
                        <td colSpan="2" className="p-3 text-right font-bold text-on-surface-variant">Total Keseluruhan:</td>
                        <td colSpan="2" className="p-3 text-right font-bold text-xl text-primary">
                          {formatRp(poItems.reduce((acc, curr) => acc + (curr.qty * curr.unit_price), 0))}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          </div>

          <div className="bg-surface p-6 rounded-2xl border border-outline-variant/30 h-fit">
            <h2 className="text-title-md font-bold mb-4">Informasi PO</h2>
            <form onSubmit={handleSubmitPO} className="space-y-4">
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
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">Cabang (Opsional)</label>
                <CustomDropdown
                  options={[{value: "", label: "Semua Cabang / Pusat"}, ...cabang.map(c => ({ value: c.id, label: c.nama_cabang }))]}
                  value={formData.cabang_id}
                  onChange={(val) => setFormData({...formData, cabang_id: val})}
                  placeholder="Semua Cabang / Pusat"
                  className="h-12 rounded-xl"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">Tgl Diharapkan Tiba</label>
                <input type="date" value={formData.expected_date} onChange={e => setFormData({...formData, expected_date: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface focus:ring-2 focus:ring-primary outline-none" />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">Catatan Tambahan</label>
                <textarea rows="3" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full p-3 rounded-xl border border-outline-variant/50 bg-surface focus:ring-2 focus:ring-primary outline-none"></textarea>
              </div>

              <button type="submit" className="w-full py-4 bg-primary text-on-primary rounded-xl font-bold hover:opacity-90 transition-opacity mt-4">
                Ajukan Purchase Order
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
