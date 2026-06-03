import { useState, useEffect } from "react";
import api from "../lib/axios";
import CustomDropdown from "../components/CustomDropdown";

export default function PromoHargaPage() {
  const [promos, setPromos] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const initialForm = {
    name: "",
    kind: "standard_discount",
    target_type: "all",
    product_id: "",
    discount_type: "percentage",
    discount_value: "",
    is_active: true,
    qty_breaks: [],
    bundle_items: [],
    buy_get_items: []
  };

  const [formData, setFormData] = useState(initialForm);

  useEffect(() => { 
    fetchPromos(); 
    fetchProducts();
  }, []);

  const fetchPromos = async () => {
    try {
      const { data } = await api.get("/crm/pricing-rules");
      setPromos(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const { data } = await api.get("/products");
      setProducts(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggle = async (id) => {
    try {
      await api.patch(`/crm/pricing-rules/${id}/toggle`);
      fetchPromos();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Hapus promo ini?")) return;
    try {
      await api.delete(`/crm/pricing-rules/${id}`);
      fetchPromos();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    
    // Preparation based on kind
    const payload = { ...formData };
    if (payload.kind === 'bundle_price') {
      payload.discount_type = 'fixed_price';
    } else if (payload.kind === 'buy_x_get_y') {
      payload.discount_type = 'fixed_amount';
      payload.discount_value = 0;
    }

    try {
      await api.post("/crm/pricing-rules", payload);
      setShowModal(false);
      setFormData(initialForm);
      fetchPromos();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Gagal menyimpan");
    } finally {
      setSubmitting(false);
    }
  };

  // Helper for dynamic arrays
  const addArrayItem = (field, item) => setFormData({ ...formData, [field]: [...formData[field], item] });
  const removeArrayItem = (field, index) => setFormData({ ...formData, [field]: formData[field].filter((_, i) => i !== index) });
  const updateArrayItem = (field, index, key, value) => {
    const newArr = [...formData[field]];
    newArr[index][key] = value;
    setFormData({ ...formData, [field]: newArr });
  };

  if (loading) return <div className="p-8 text-center text-on-surface">Memuat data Promo...</div>;

  return (
    <main className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-8 space-y-6 min-h-[100dvh]">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-on-surface">Promo & Pricing Rules</h1>
          <p className="text-body-lg text-on-surface-variant">Atur diskon otomatis, harga grosir bertingkat, bundle, dan Buy X Get Y.</p>
        </div>
        <button
          onClick={() => { setFormData(initialForm); setShowModal(true); }}
          className="h-12 bg-primary text-on-primary px-6 rounded-xl font-bold hover:bg-primary/90 transition-colors flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          Buat Aturan Harga
        </button>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant/20 bg-surface-container-low/50">
                <th className="p-4 font-semibold text-on-surface text-label-lg w-16">No</th>
                <th className="p-4 font-semibold text-on-surface text-label-lg">Nama Promo</th>
                <th className="p-4 font-semibold text-on-surface text-label-lg">Tipe</th>
                <th className="p-4 font-semibold text-on-surface text-label-lg">Target</th>
                <th className="p-4 font-semibold text-on-surface text-label-lg">Potongan</th>
                <th className="p-4 font-semibold text-on-surface text-label-lg">Status</th>
                <th className="p-4 font-semibold text-on-surface text-label-lg text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10 text-body-md">
              {promos.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-on-surface-variant">Belum ada promo aktif.</td>
                </tr>
              ) : (
                promos.map((p, i) => (
                  <tr key={p.id} className="hover:bg-surface-container-low/30 transition-colors">
                    <td className="p-4 text-on-surface-variant">{i + 1}</td>
                    <td className="p-4 font-medium text-on-surface">{p.name}</td>
                    <td className="p-4 text-on-surface-variant capitalize">{p.kind.replace(/_/g, ' ')}</td>
                    <td className="p-4 text-on-surface-variant capitalize">{p.target_type}</td>
                    <td className="p-4 text-on-surface-variant">
                      {p.kind === 'bundle_price' ? `Harga: Rp ${Number(p.discount_value).toLocaleString('id-ID')}` 
                      : p.kind === 'buy_x_get_y' ? 'Barang Gratis'
                      : p.kind === 'qty_break' ? 'Grosir Bertingkat'
                      : p.discount_type === 'percentage' ? `${p.discount_value}%` : `Rp ${Number(p.discount_value).toLocaleString('id-ID')}`}
                    </td>
                    <td className="p-4">
                      <button onClick={() => handleToggle(p.id)} className={`px-3 py-1 rounded-full text-xs font-semibold ${p.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {p.is_active ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </td>
                    <td className="p-4 text-right">
                      <button onClick={() => handleDelete(p.id)} className="w-8 h-8 rounded-full text-error hover:bg-error/10 inline-flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface-container-lowest w-full max-w-2xl rounded-2xl shadow-xl overflow-hidden animate-in zoom-in-95 max-h-[90vh] flex flex-col">
            <div className="p-6 bg-primary text-on-primary flex justify-between items-center shrink-0">
              <div className="flex items-center gap-sm">
                <span className="material-symbols-outlined text-3xl">local_offer</span>
                <h2 className="text-title-lg font-bold">Buat Aturan Harga / Promo</h2>
              </div>
              <button onClick={() => setShowModal(false)} className="text-on-primary hover:text-white/80 transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              <form id="promoForm" onSubmit={handleSubmit} className="space-y-6">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-label-md font-medium text-on-surface mb-1">Nama Promo / Aturan</label>
                    <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full h-12 px-4 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface" placeholder="Cth: Grosir Kopi / Bundel Sarapan" />
                  </div>
                  <div>
                    <label className="block text-label-md font-medium text-on-surface mb-1">Tipe Aturan</label>
                    <CustomDropdown 
                      value={formData.kind} 
                      onChange={val => setFormData({...formData, kind: val})}
                      searchable={false}
                      className="h-12 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface"
                      options={[
                        { label: "Diskon Standar", value: "standard_discount" },
                        { label: "Harga Grosir (Qty Break)", value: "qty_break" },
                        { label: "Harga Paket (Bundle)", value: "bundle_price" },
                        { label: "Beli X Gratis Y", value: "buy_x_get_y" }
                      ]}
                    />
                  </div>
                </div>

                {['standard_discount', 'qty_break'].includes(formData.kind) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-surface-container-low rounded-xl">
                    <div>
                      <label className="block text-label-md font-medium text-on-surface mb-1">Target Produk</label>
                      <CustomDropdown 
                        value={formData.target_type} 
                        onChange={val => setFormData({...formData, target_type: val})}
                        searchable={false}
                        className="h-12 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface"
                        options={[
                          { label: "Semua Produk", value: "all" },
                          { label: "Produk Spesifik", value: "product" }
                        ]}
                      />
                    </div>
                    {formData.target_type === 'product' && (
                      <div>
                        <label className="block text-label-md font-medium text-on-surface mb-1">Pilih Produk</label>
                        <CustomDropdown 
                          value={formData.product_id} 
                          onChange={val => setFormData({...formData, product_id: val})}
                          className="h-12 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface"
                          options={products.map(p => ({ label: p.nama_barang, value: p.id }))}
                        />
                      </div>
                    )}
                  </div>
                )}

                {formData.kind === 'standard_discount' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-label-md font-medium text-on-surface mb-1">Jenis Potongan</label>
                      <CustomDropdown 
                        value={formData.discount_type} 
                        onChange={val => setFormData({...formData, discount_type: val})}
                        searchable={false}
                        className="h-12 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface"
                        options={[
                          { label: "Persen (%)", value: "percentage" },
                          { label: "Potongan Harga (Rp)", value: "fixed_amount" },
                          { label: "Harga Jadi (Rp)", value: "fixed_price" }
                        ]}
                      />
                    </div>
                    <div>
                      <label className="block text-label-md font-medium text-on-surface mb-1">Nilai Potongan</label>
                      <input required type="number" min="0" value={formData.discount_value} onChange={e => setFormData({...formData, discount_value: e.target.value})} className="w-full h-12 px-4 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface" />
                    </div>
                  </div>
                )}

                {formData.kind === 'qty_break' && (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="block text-label-md font-medium text-on-surface">Aturan Kuantitas (Grosir)</label>
                      <button type="button" onClick={() => addArrayItem('qty_breaks', { min_qty: 2, discount_type: 'fixed_price', discount_value: 0 })} className="text-primary text-sm font-semibold">+ Tambah Tingkat</button>
                    </div>
                    {formData.qty_breaks.map((qb, i) => (
                      <div key={i} className="flex gap-2 items-center bg-surface-container-low p-3 rounded-lg border border-outline-variant/30">
                        <div className="flex-1">
                          <label className="text-xs text-on-surface-variant">Min Beli</label>
                          <input type="number" min="1" required value={qb.min_qty} onChange={e => updateArrayItem('qty_breaks', i, 'min_qty', e.target.value)} className="w-full h-10 px-3 rounded bg-surface-container border border-outline-variant/30" />
                        </div>
                        <div className="flex-1">
                          <label className="text-xs text-on-surface-variant">Diskon/Harga Jadi</label>
                          <input type="number" min="0" required value={qb.discount_value} onChange={e => updateArrayItem('qty_breaks', i, 'discount_value', e.target.value)} className="w-full h-10 px-3 rounded bg-surface-container border border-outline-variant/30" />
                        </div>
                        <button type="button" onClick={() => removeArrayItem('qty_breaks', i)} className="mt-4 w-10 h-10 flex items-center justify-center text-error bg-error/10 rounded"><span className="material-symbols-outlined text-[18px]">delete</span></button>
                      </div>
                    ))}
                    {formData.qty_breaks.length === 0 && <p className="text-sm text-on-surface-variant italic">Belum ada aturan grosir. Klik Tambah.</p>}
                  </div>
                )}

                {formData.kind === 'bundle_price' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-label-md font-medium text-on-surface mb-1">Harga Paket Total (Rp)</label>
                      <input required type="number" min="0" value={formData.discount_value} onChange={e => setFormData({...formData, discount_value: e.target.value})} className="w-full h-12 px-4 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface" placeholder="Cth: 50000" />
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="block text-label-md font-medium text-on-surface">Produk dalam Paket</label>
                        <button type="button" onClick={() => addArrayItem('bundle_items', { product_id: '', quantity: 1 })} className="text-primary text-sm font-semibold">+ Tambah Produk</button>
                      </div>
                      {formData.bundle_items.map((bi, i) => (
                        <div key={i} className="flex gap-2 items-center bg-surface-container-low p-3 rounded-lg border border-outline-variant/30">
                          <div className="flex-[2]">
                            <label className="text-xs text-on-surface-variant mb-1 block">Produk</label>
                            <CustomDropdown 
                              value={bi.product_id} 
                              onChange={val => updateArrayItem('bundle_items', i, 'product_id', val)}
                              className="h-10 rounded bg-surface-container border border-outline-variant/30"
                              options={products.map(p => ({ label: p.nama_barang, value: p.id }))}
                            />
                          </div>
                          <div className="flex-1">
                            <label className="text-xs text-on-surface-variant">Qty</label>
                            <input type="number" min="1" required value={bi.quantity} onChange={e => updateArrayItem('bundle_items', i, 'quantity', e.target.value)} className="w-full h-10 px-3 rounded bg-surface-container border border-outline-variant/30" />
                          </div>
                          <button type="button" onClick={() => removeArrayItem('bundle_items', i)} className="mt-4 w-10 h-10 flex items-center justify-center text-error bg-error/10 rounded"><span className="material-symbols-outlined text-[18px]">delete</span></button>
                        </div>
                      ))}
                      {formData.bundle_items.length < 2 && <p className="text-sm text-error italic">Paket bundle minimal butuh 2 jenis barang.</p>}
                    </div>
                  </div>
                )}

                {formData.kind === 'buy_x_get_y' && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="block text-label-md font-medium text-on-surface">Syarat Beli (Buy X) & Gratis (Get Y)</label>
                        <button type="button" onClick={() => addArrayItem('buy_get_items', { product_id: '', role: 'buy', quantity: 1 })} className="text-primary text-sm font-semibold">+ Tambah Barang</button>
                      </div>
                      {formData.buy_get_items.map((bgi, i) => (
                        <div key={i} className="flex gap-2 items-center bg-surface-container-low p-3 rounded-lg border border-outline-variant/30">
                          <div className="flex-1">
                            <label className="text-xs text-on-surface-variant mb-1 block">Tipe (Role)</label>
                            <CustomDropdown 
                              value={bgi.role} 
                              onChange={val => updateArrayItem('buy_get_items', i, 'role', val)}
                              searchable={false}
                              className="h-10 rounded bg-surface-container border border-outline-variant/30 font-semibold text-primary"
                              options={[
                                { label: "SYARAT BELI", value: "buy" },
                                { label: "HADIAH GRATIS", value: "get" }
                              ]}
                            />
                          </div>
                          <div className="flex-[2]">
                            <label className="text-xs text-on-surface-variant mb-1 block">Produk</label>
                            <CustomDropdown 
                              value={bgi.product_id} 
                              onChange={val => updateArrayItem('buy_get_items', i, 'product_id', val)}
                              className="h-10 rounded bg-surface-container border border-outline-variant/30"
                              options={products.map(p => ({ label: p.nama_barang, value: p.id }))}
                            />
                          </div>
                          <div className="w-20">
                            <label className="text-xs text-on-surface-variant">Qty</label>
                            <input type="number" min="1" required value={bgi.quantity} onChange={e => updateArrayItem('buy_get_items', i, 'quantity', e.target.value)} className="w-full h-10 px-3 rounded bg-surface-container border border-outline-variant/30" />
                          </div>
                          <button type="button" onClick={() => removeArrayItem('buy_get_items', i)} className="mt-4 w-10 h-10 flex items-center justify-center text-error bg-error/10 rounded"><span className="material-symbols-outlined text-[18px]">delete</span></button>
                        </div>
                      ))}
                      {formData.buy_get_items.length < 2 && <p className="text-sm text-error italic">Minimal butuh 1 Syarat Beli dan 1 Hadiah.</p>}
                    </div>
                  </div>
                )}

              </form>
            </div>
            
            <div className="p-6 border-t border-outline-variant/20 flex gap-3">
              <button type="button" onClick={() => setShowModal(false)} className="flex-1 h-12 rounded-lg font-medium bg-surface-container text-on-surface">Batal</button>
              <button form="promoForm" type="submit" disabled={submitting} className="flex-1 h-12 rounded-lg font-medium bg-primary text-on-primary">
                {submitting ? 'Menyimpan...' : 'Simpan Promo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
