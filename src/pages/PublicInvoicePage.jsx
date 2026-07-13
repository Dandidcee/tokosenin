import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../lib/axios';
import LoadingDots from '../components/LoadingDots';
import { loadSnapScript } from '../services/midtransService';

export default function PublicInvoicePage() {
  const { order_number } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        const response = await api.get(`/transactions/public/${order_number}`);
        setInvoice(response.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Gagal memuat invoice');
      } finally {
        setLoading(false);
      }
    };
    fetchInvoice();
  }, [order_number]);

  const handlePay = async () => {
    setPaying(true);
    try {
      const response = await api.post('/midtrans/public-token', { order_id: invoice.order_number });

      // Pastikan script Snap dimuat dulu (halaman publik tidak memuatnya otomatis)
      let snap = window.snap;
      try {
        snap = await loadSnapScript();
      } catch {
        snap = window.snap;
      }
      if (!snap) {
        alert('Midtrans gagal dimuat. Coba refresh halaman.');
        return;
      }

      snap.pay(response.data.token, {
        onSuccess: function (result) {
          alert('Pembayaran berhasil!');
          window.location.reload();
        },
        onPending: function (result) {
          alert('Menunggu pembayaran Anda!');
          window.location.reload();
        },
        onError: function (result) {
          alert('Pembayaran gagal!');
        },
        onClose: function () {
          alert('Anda menutup pop-up tanpa menyelesaikan pembayaran');
        }
      });
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal membuat tagihan online');
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <div className="h-screen flex justify-center items-center"><LoadingDots /></div>;
  if (error) return <div className="h-screen flex justify-center items-center text-error"><p>{error}</p></div>;
  if (!invoice) return null;

  const isLunas = invoice.payment_status === 'success';

  return (
    <div className="min-h-screen bg-surface flex justify-center p-4">
      <div className="w-full max-w-md bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden flex flex-col h-max my-8">
        
        {/* Header */}
        <div className={`p-6 text-center ${isLunas ? 'bg-green-500/10' : 'bg-primary/10'}`}>
          <h1 className="text-display-sm font-bold text-on-surface mb-1">{invoice.nama_toko}</h1>
          <p className="text-body-md text-on-surface-variant">Cabang: {invoice.cabang}</p>
        </div>

        {/* Status Badge */}
        <div className="flex justify-center -mt-4">
          <span className={`px-4 py-1.5 rounded-full text-label-md font-bold shadow-sm border ${
            isLunas 
              ? 'bg-green-100 text-green-700 border-green-200' 
              : 'bg-orange-100 text-orange-700 border-orange-200'
          }`}>
            {isLunas ? 'LUNAS' : 'BELUM LUNAS (PIUTANG)'}
          </span>
        </div>

        {/* Invoice Info */}
        <div className="p-6 space-y-4">
          <div className="flex justify-between items-center pb-4 border-b border-outline-variant/30">
            <div>
              <p className="text-label-sm text-on-surface-variant">No. Tagihan</p>
              <p className="text-body-md font-bold text-on-surface">{invoice.order_number}</p>
            </div>
            <div className="text-right">
              <p className="text-label-sm text-on-surface-variant">Tanggal</p>
              <p className="text-body-md font-bold text-on-surface">
                {new Date(invoice.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </div>
          </div>

          <div className="pb-4 border-b border-outline-variant/30">
            <p className="text-label-sm text-on-surface-variant mb-1">Pelanggan</p>
            <p className="text-body-lg font-bold text-on-surface">{invoice.pelanggan?.nama || 'Walk-in Customer'}</p>
            {invoice.pelanggan?.no_hp && <p className="text-body-md text-on-surface-variant">{invoice.pelanggan.no_hp}</p>}
          </div>

          {/* Items */}
          <div className="space-y-3 pb-4 border-b border-outline-variant/30">
            <h3 className="text-label-md font-bold text-on-surface">Rincian Pesanan</h3>
            {invoice.items?.map((item, idx) => (
              <div key={idx} className="flex justify-between items-start">
                <div>
                  <p className="text-body-md text-on-surface">{item.nama}</p>
                  <p className="text-body-sm text-on-surface-variant">{item.qty} x Rp {item.harga?.toLocaleString('id-ID')}</p>
                </div>
                <p className="text-body-md font-medium text-on-surface">Rp {(item.qty * item.harga).toLocaleString('id-ID')}</p>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="space-y-2 pb-4">
            <div className="flex justify-between text-body-md text-on-surface-variant">
              <span>Subtotal</span>
              <span>Rp {Number(invoice.subtotal).toLocaleString('id-ID')}</span>
            </div>
            {Number(invoice.pajak) > 0 && (
              <div className="flex justify-between text-body-md text-on-surface-variant">
                <span>Pajak</span>
                <span>Rp {Number(invoice.pajak).toLocaleString('id-ID')}</span>
              </div>
            )}
            {Number(invoice.biaya_layanan) > 0 && (
              <div className="flex justify-between text-body-md text-on-surface-variant">
                <span>Layanan</span>
                <span>Rp {Number(invoice.biaya_layanan).toLocaleString('id-ID')}</span>
              </div>
            )}
            {Number(invoice.diskon) > 0 && (
              <div className="flex justify-between text-body-md text-green-600">
                <span>Diskon</span>
                <span>- Rp {Number(invoice.diskon).toLocaleString('id-ID')}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2 mt-2 border-t border-outline-variant/30">
              <span className="text-title-md font-bold text-on-surface">Total Tagihan</span>
              <span className="text-title-lg font-bold text-primary">Rp {Number(invoice.total_harga).toLocaleString('id-ID')}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2">
            {!isLunas ? (
              <button 
                onClick={handlePay}
                disabled={paying}
                className="w-full bg-primary text-on-primary py-3 rounded-xl font-bold hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center gap-2"
              >
                {paying ? (
                  <><LoadingDots /> Memproses...</>
                ) : (
                  <>
                    <span className="material-symbols-outlined">payments</span>
                    Bayar Sekarang
                  </>
                )}
              </button>
            ) : (
              <div className="text-center p-4 bg-surface-container rounded-xl">
                <span className="material-symbols-outlined text-green-500 text-4xl mb-2">check_circle</span>
                <p className="text-title-sm font-bold text-on-surface">Pembayaran Berhasil</p>
                <p className="text-body-sm text-on-surface-variant mt-1">Terima kasih atas pembayaran Anda.</p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
