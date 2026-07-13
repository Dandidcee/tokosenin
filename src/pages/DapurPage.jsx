import { useState, useEffect } from "react";
import api from "../lib/axios";

export default function DapurPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000); // Auto refresh every 10s
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = async () => {
    try {
      // Ambil transaksi hari ini
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const { data } = await api.get(`/transactions?from=${today.toISOString()}`);
      
      // Filter hanya yang menunggu atau diproses, dan memiliki nomor meja (biasanya pesanan resto)
      const activeOrders = data.filter(t => 
        (t.order_status === 'menunggu' || t.order_status === 'diproses') &&
        t.payment_status === 'success' // Atau bisa juga menampilkan yang pending jika kasir bayar belakangan
      ).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      
      setOrders(activeOrders);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Gagal memuat pesanan dapur.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await api.put(`/transactions/${id}/status`, { status });
      fetchOrders();
    } catch (err) {
      alert("Gagal mengupdate status pesanan.");
    }
  };

  if (loading && orders.length === 0) return <div className="p-8 text-center">Memuat pesanan dapur...</div>;

  return (
    <div className="pt-20 pb-8 lg:ml-[var(--sidebar-width,280px)] px-4 md:px-8 h-screen flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-headline-md font-bold text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[32px]">soup_kitchen</span>
          Pesanan Dapur
        </h2>
        <div className="flex gap-4">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-error"></span> Menunggu
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-tertiary"></span> Diproses
          </div>
        </div>
      </div>

      {error && <div className="bg-error/10 text-error p-4 rounded-lg mb-4">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 overflow-y-auto pb-8 flex-1">
        {orders.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center text-on-surface-variant h-64 border-2 border-dashed border-outline-variant/50 rounded-xl">
            <span className="material-symbols-outlined text-[64px] mb-4 opacity-50">check_circle</span>
            <p className="text-title-lg">Dapur Kosong</p>
            <p className="text-body-md">Tidak ada pesanan yang perlu dimasak saat ini.</p>
          </div>
        ) : (
          orders.map(order => (
            <div key={order.id} className={`bg-surface-container-lowest rounded-lg shadow-sm border-t-4 overflow-hidden flex flex-col ${order.order_status === 'diproses' ? 'border-tertiary' : 'border-error'}`}>
              <div className="p-4 bg-surface-container-low border-b border-outline-variant/20 flex justify-between items-center">
                <div>
                  <p className="font-bold text-title-lg text-on-surface">Meja {order.no_meja || '-'}</p>
                  <p className="text-label-sm text-on-surface-variant">{order.order_number}</p>
                </div>
                <div className="text-right">
                  <p className="text-label-md font-medium">{new Date(order.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</p>
                  <p className={`text-label-sm px-2 py-0.5 rounded-full mt-1 ${order.order_status === 'diproses' ? 'bg-tertiary/20 text-tertiary' : 'bg-error/20 text-error'}`}>
                    {order.order_status.toUpperCase()}
                  </p>
                </div>
              </div>
              <div className="p-4 flex-1">
                <ul className="space-y-3">
                  {order.items && typeof order.items === 'string' ? JSON.parse(order.items).map((item, idx) => (
                    <li key={idx} className="flex gap-3">
                      <span className="font-bold text-primary min-w-[24px]">{item.qty}x</span>
                      <div>
                        <p className="font-medium text-body-lg text-on-surface leading-tight">{item.nama || item.nama_barang || item.name}</p>
                        {item.catatan && (
                          <p className="text-body-sm text-error mt-1 italic flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px]">edit_note</span> {item.catatan}
                          </p>
                        )}
                      </div>
                    </li>
                  )) : (order.items || []).map((item, idx) => (
                    <li key={idx} className="flex gap-3">
                      <span className="font-bold text-primary min-w-[24px]">{item.qty}x</span>
                      <div>
                        <p className="font-medium text-body-lg text-on-surface leading-tight">{item.nama || item.nama_barang || item.name}</p>
                        {item.catatan && (
                          <p className="text-body-sm text-error mt-1 italic flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px]">edit_note</span> {item.catatan}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
                {order.catatan && (
                  <div className="mt-4 p-3 bg-surface-container rounded-lg border border-outline-variant/30">
                    <p className="text-label-sm font-bold text-on-surface-variant mb-1">Catatan Struk:</p>
                    <p className="text-body-sm text-on-surface">{order.catatan}</p>
                  </div>
                )}
              </div>
              <div className="p-4 bg-surface-container-lowest border-t border-outline-variant/20 flex gap-2">
                {order.order_status === 'menunggu' && (
                  <button 
                    onClick={() => handleUpdateStatus(order.id, 'diproses')}
                    className="flex-1 py-3 rounded-lg bg-tertiary text-on-tertiary font-bold hover:bg-tertiary/90 transition-colors"
                  >
                    Mulai Masak
                  </button>
                )}
                <button 
                  onClick={() => handleUpdateStatus(order.id, 'selesai')}
                  className="flex-1 py-3 rounded-lg bg-primary text-on-primary font-bold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined">done_all</span>
                  Selesai
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
