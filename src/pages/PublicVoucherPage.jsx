import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../lib/axios';
import LoadingDots from '../components/LoadingDots';

export default function PublicVoucherPage() {
  const { kode_voucher } = useParams();
  const [voucher, setVoucher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchVoucher = async () => {
      try {
        const response = await api.get(`/vouchers/public/${kode_voucher}`);
        setVoucher(response.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Voucher tidak ditemukan');
      } finally {
        setLoading(false);
      }
    };
    fetchVoucher();
  }, [kode_voucher]);

  if (loading) return <div className="h-screen flex justify-center items-center"><LoadingDots /></div>;
  if (error) return <div className="h-screen flex justify-center items-center text-error"><p>{error}</p></div>;
  if (!voucher) return null;

  const isExpired = voucher.tanggal_berakhir && new Date(voucher.tanggal_berakhir) < new Date();
  const isUsedUp = voucher.kuota && voucher.terpakai >= voucher.kuota;
  const isNonaktif = voucher.status !== 'aktif';
  
  const isValid = !isExpired && !isUsedUp && !isNonaktif;
  
  const diskonText = voucher.tipe_diskon === 'persen' 
    ? `${voucher.nilai_diskon}%` 
    : `Rp ${Number(voucher.nilai_diskon).toLocaleString('id-ID')}`;

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-sm relative">
        {/* Decorative Ticket Edges */}
        <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-8 bg-surface rounded-r-full z-10"></div>
        <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-8 bg-surface rounded-l-full z-10"></div>
        
        <div className="w-full bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/30 overflow-hidden flex flex-col">
          
          {/* Header */}
          <div className={`p-6 text-center text-on-primary relative overflow-hidden ${isValid ? 'bg-primary' : 'bg-surface-container-highest text-on-surface-variant'}`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/3"></div>
            <h1 className="text-body-lg font-bold mb-1 opacity-90">{voucher.nama_toko}</h1>
            <p className="text-display-md font-extrabold tracking-tight mb-2">Diskon {diskonText}</p>
            {voucher.pelanggan_nama && (
              <p className="text-body-sm font-medium bg-black/20 inline-block px-3 py-1 rounded-full backdrop-blur-sm">
                Eksklusif untuk {voucher.pelanggan_nama}
              </p>
            )}
          </div>

          {/* Dotted Line */}
          <div className="relative h-0 border-t-2 border-dashed border-outline-variant/30 mx-4"></div>

          {/* Voucher Details */}
          <div className="p-6 space-y-4 text-center">
            
            <div className="mb-6">
              <p className="text-label-sm text-on-surface-variant mb-2">KODE VOUCHER</p>
              <div className="bg-surface-container py-3 px-6 rounded-xl inline-block border border-outline-variant/50 border-dashed">
                <span className="text-headline-md font-mono font-bold tracking-widest text-primary">
                  {voucher.kode_voucher}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-body-sm text-on-surface-variant text-left bg-surface-container-low p-4 rounded-xl">
              <p className="font-bold text-on-surface mb-1">Syarat & Ketentuan:</p>
              <ul className="list-disc pl-4 space-y-1">
                {voucher.min_pembelian > 0 && (
                  <li>Minimal belanja Rp {Number(voucher.min_pembelian).toLocaleString('id-ID')}</li>
                )}
                {voucher.maks_diskon > 0 && voucher.tipe_diskon === 'persen' && (
                  <li>Maksimal potongan Rp {Number(voucher.maks_diskon).toLocaleString('id-ID')}</li>
                )}
                {voucher.tanggal_berakhir ? (
                  <li>Berlaku hingga {new Date(voucher.tanggal_berakhir).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</li>
                ) : (
                  <li>Tanpa batas waktu (selama kuota tersedia)</li>
                )}
              </ul>
            </div>

            {/* Status Warning */}
            {!isValid && (
              <div className="mt-4 p-3 bg-error-container text-on-error-container rounded-lg text-body-sm font-bold flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-[18px]">error</span>
                {isNonaktif ? 'Voucher sedang tidak aktif' : isExpired ? 'Voucher telah kadaluarsa' : 'Kuota voucher habis'}
              </div>
            )}
            
            {isValid && (
              <p className="text-label-sm text-primary font-bold mt-4 animate-pulse">
                Tunjukkan kode ini saat pembayaran ke Kasir
              </p>
            )}
            
          </div>
        </div>
      </div>
    </div>
  );
}
