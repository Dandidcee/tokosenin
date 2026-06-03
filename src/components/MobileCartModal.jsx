import { rupiah } from "../config";
import { useEffect, useRef, useState } from "react";

const QUICK_AMOUNTS = [20000, 50000, 100000];

export default function MobileCartModal({
  isOpen,
  onClose,
  cart,
  onRemoveItem,
  metode,
  onChangeMetode,
  jumlahUang,
  onChangeJumlahUang,
  namaBank,
  onChangeNamaBank,
  bankList,
  totalCart,
  totalSetelahDiskon,
  diskonGlobalRp,
  diskonPoinRp,
  diskonVoucherRp,
  bayar,
  kembalian,
  onSubmit,
  toast,
  onUangPas,
  formatRupiah,
  isAdmin,
  adminCabangId,
  adminKasirId,
  pembayaranTunaiAktif,
  pembayaranMidtransAktif,
  pembayaranQrisAktif,
  pembayaranTransferAktif,
  qrisImageUrl,
  modeCabangAktif,
  pengaturan,
  pelangganList = [],
  selectedPelanggan,
  setSelectedPelanggan,
  poinBisaDipakai,
  gunakanPoin,
  setGunakanPoin,
  voucherInput,
  setVoucherInput,
  voucherError,
  setVoucherError,
  appliedVoucher,
  handleApplyVoucher,
  handleRemoveVoucher,
  voucherLoading,
  tipePesanan,
  setTipePesanan,
  noMeja,
  setNoMeja,
  dueDate,
  setDueDate
}) {
  const modalRef = useRef(null);
  const inputRef = useRef(null);
  const pelangganDropdownRef = useRef(null);
  const [pelangganOpen, setPelangganOpen] = useState(false);
  const [pelangganSearch, setPelangganSearch] = useState("");

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Scroll to input when focused (for keyboard visibility)
  const handleInputFocus = () => {
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 300); // Delay to wait for keyboard animation
  };

  if (!isOpen) return null;

  const handleUangChange = (e) => {
    const rawValue = e.target.value.replace(/\./g, "");
    if (rawValue === "" || /^\d+$/.test(rawValue)) {
      onChangeJumlahUang(rawValue);
    }
  };

  const handleQuickAmount = (amount) => {
    onChangeJumlahUang(String(amount));
  };

  return (
    <div className="fixed inset-0 z-[100] xl:hidden flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      {/* Modal Content - Centered */}
      <div 
        ref={modalRef}
        className="bg-surface w-full max-w-md rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="p-md flex items-center justify-between shrink-0 border-b border-outline-variant/20 bg-surface-container-lowest">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-primary text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>shopping_cart</span>
            <div>
              <h2 className="text-title-lg md:text-headline-md font-bold text-on-surface">Keranjang</h2>
              <p className="text-label-sm text-on-surface-variant font-medium">{cart.length} item</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-md space-y-md bg-surface-container-lowest" style={{ WebkitOverflowScrolling: 'touch' }}>
          {/* Cart Items */}
          <div className="space-y-sm">
            {cart.map((item, idx) => {
              const isWeightOrVolume = ["kg", "gram", "liter", "ml"].includes(item.satuan);
              const displayQty = isWeightOrVolume && item.qty % 1 !== 0 
                ? item.qty.toFixed(3).replace(/\.?0+$/, '') 
                : item.qty;
              return (
                <div key={idx} className="bg-surface-container-lowest p-sm rounded-xl flex items-center gap-sm border border-outline-variant/20 shadow-sm">
                  <div className="flex-1 min-w-0 pl-1">
                    <p className="text-label-md font-bold text-on-surface truncate">{item.nama}</p>
                    <p className="text-label-sm text-on-surface-variant mt-0.5">
                      {rupiah(item.harga)} <span className="opacity-50">×</span> {displayQty} {item.satuan}
                    </p>
                  {item.catatan && (
                    <p className="text-label-sm text-primary mt-xs italic">"{item.catatan}"</p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-xs">
                  <p className="text-label-md font-bold text-primary whitespace-nowrap">{rupiah(item.subtotal)}</p>
                  <button
                    onClick={() => onRemoveItem(idx)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface transition-all active:scale-95 border border-outline-variant/30"
                    title="Hapus item"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>delete</span>
                  </button>
                </div>
              </div>
            );
          })}
          </div>

            {/* Tipe Pesanan & No Meja */}
            {(pengaturan?.app_mode === 'resto' || pengaturan?.app_mode === 'cafe') && (
              <div className="bg-surface-container-low p-sm rounded-lg border border-outline-variant/30 flex space-x-2">
                <div className="flex-1">
                  <label className="block text-label-sm font-semibold text-on-surface-variant mb-2 ml-1">Tipe Pesanan</label>
                  <select
                    value={tipePesanan}
                    onChange={(e) => setTipePesanan(e.target.value)}
                    className="h-10 w-full rounded-lg px-2 border border-outline-variant/50 bg-surface-container-lowest text-label-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface"
                  >
                    <option value="dine-in">Dine In</option>
                    <option value="takeaway">Takeaway</option>
                  </select>
                </div>
                {tipePesanan === 'dine-in' && (
                  <div className="w-[100px]">
                    <label className="block text-label-sm font-semibold text-on-surface-variant mb-2 ml-1">No Meja</label>
                    <input
                      type="text"
                      value={noMeja}
                      onChange={(e) => setNoMeja(e.target.value)}
                      placeholder="Cth: 12"
                      className="h-10 w-full px-2 rounded-lg border border-outline-variant/50 bg-surface-container-lowest text-label-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Pilih Pelanggan (jika Mode Member aktif) */}
            {pengaturan?.mode_member_aktif && (
              <div className="relative" ref={pelangganDropdownRef}>
                <label className="block text-label-sm font-semibold text-on-surface-variant mb-2">Pelanggan / Member</label>
                <div
                  onClick={() => setPelangganOpen(!pelangganOpen)}
                  className="h-11 w-full px-md rounded-lg border border-[#bfc9c1] bg-surface-container-low flex items-center justify-between cursor-pointer hover:border-primary/50 transition-all"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="material-symbols-outlined text-on-surface-variant text-[18px]">person</span>
                    <span className={`text-label-md truncate ${selectedPelanggan ? 'text-on-surface font-medium' : 'text-on-surface-variant'}`}>
                      {selectedPelanggan ? `${selectedPelanggan.nama} (${Number(selectedPelanggan.point).toLocaleString('id-ID')} poin)` : 'Pilih Pelanggan'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {selectedPelanggan && (
                      <button type="button" onClick={(e) => { 
                        e.stopPropagation(); 
                        setSelectedPelanggan(null); 
                        setGunakanPoin(false); 
                        if (metode === 'Tempo') onChangeMetode('tunai');
                      }}
                        className="w-7 h-7 rounded-md bg-surface-container-high text-on-surface-variant flex items-center justify-center hover:bg-error-container hover:text-on-error-container transition-all shadow-sm">
                        <span className="material-symbols-outlined text-[16px]">close</span>
                      </button>
                    )}
                    <span className="material-symbols-outlined text-outline text-[20px] ml-1" style={{ transform: pelangganOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>expand_more</span>
                  </div>
                </div>
                {pelangganOpen && (
                  <div className="absolute top-[100%] left-0 w-full mt-1 bg-surface-container-lowest rounded-lg border border-outline-variant/30 shadow-lg z-20 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="p-2 border-b border-outline-variant/20">
                      <input
                        type="text" placeholder="Cari nama / HP..." value={pelangganSearch}
                        onChange={(e) => setPelangganSearch(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-outline-variant/50 bg-surface-container-low text-label-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface"
                        autoFocus onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                    <div className="max-h-40 overflow-y-auto p-1">
                      {pelangganList
                        .filter(p => !pelangganSearch || p.nama?.toLowerCase().includes(pelangganSearch.toLowerCase()) || p.no_hp?.includes(pelangganSearch))
                        .map(p => (
                          <div key={p.id}
                            onClick={() => { setSelectedPelanggan(p); setPelangganOpen(false); setPelangganSearch(""); }}
                            className="flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer hover:bg-primary-container/30 text-on-surface transition-colors"
                          >
                            <div>
                              <p className="text-label-md font-medium">{p.nama}</p>
                              <p className="text-label-sm text-on-surface-variant">{p.no_hp || '-'}</p>
                            </div>
                            <span className={`text-label-sm font-bold px-2 py-0.5 rounded-md border ${
                              Number(p.point) > 0 
                                ? 'bg-primary-container text-on-primary-container border-transparent' 
                                : 'bg-surface-container-highest text-on-surface-variant border-outline-variant/30'
                            }`}>
                              {Number(p.point).toLocaleString('id-ID')} poin
                            </span>
                          </div>
                        ))
                      }
                      {pelangganList.length === 0 && <p className="text-center p-3 text-label-sm text-on-surface-variant">Belum ada data pelanggan</p>}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Gunakan Poin */}
            {pengaturan?.mode_member_aktif && pengaturan?.member_bisa_tukar_diskon && selectedPelanggan && Number(selectedPelanggan.point) > 0 && (
              <div className="flex items-center justify-between p-sm rounded-lg bg-tertiary-container/20 border border-tertiary/20 mb-2">
                <div>
                  <p className="text-label-md font-medium text-on-surface">Gunakan Poin</p>
                  <p className="text-label-sm text-on-surface-variant">Tukar {poinBisaDipakai} poin → hemat {rupiah(poinBisaDipakai * (pengaturan?.member_rasio_tukar_poin || 0))}</p>
                </div>
                <button type="button" onClick={() => setGunakanPoin(!gunakanPoin)}
                  className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${ gunakanPoin ? 'bg-tertiary' : 'bg-outline/40'}`}>
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-200 ${gunakanPoin ? 'left-6' : 'left-0.5'}`}></span>
                </button>
              </div>
            )}

            {/* Voucher Promo */}
            <div className="bg-surface-container-low p-sm rounded-lg border border-outline-variant/30 mb-2">
              <label className="block text-label-sm font-semibold text-on-surface-variant mb-2">Voucher Promo</label>
              {!appliedVoucher ? (
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="Masukkan kode voucher" 
                    value={voucherInput}
                    onChange={(e) => {
                      setVoucherInput(e.target.value.toUpperCase());
                      if (voucherError) setVoucherError("");
                    }}
                    className="flex-1 h-10 px-3 rounded-lg border border-outline-variant/50 bg-surface-container-lowest text-label-md focus:outline-none focus:ring-2 focus:ring-primary uppercase"
                  />
                  <button 
                    type="button" 
                    onClick={handleApplyVoucher}
                    disabled={!voucherInput?.trim() || voucherLoading}
                    className="h-10 px-4 bg-secondary text-on-secondary rounded-lg text-label-sm font-bold hover:bg-secondary/90 disabled:opacity-50 transition-all flex items-center gap-1"
                  >
                    {voucherLoading ? (
                       <span className="w-4 h-4 border-2 border-on-secondary border-t-transparent rounded-full animate-spin"></span>
                    ) : "Terapkan"}
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between p-2 bg-primary-container/20 border border-primary/20 rounded-lg">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[20px]">local_offer</span>
                    <div>
                      <p className="text-label-md font-bold text-primary">{appliedVoucher.voucher.kode_voucher}</p>
                      <p className="text-label-sm text-on-surface-variant">Potongan {rupiah(appliedVoucher.diskon_rp)}</p>
                    </div>
                  </div>
                  <button type="button" onClick={handleRemoveVoucher} className="w-8 h-8 flex items-center justify-center text-error hover:bg-error-container/50 rounded-md transition-colors">
                    <span className="material-symbols-outlined text-[18px]">close</span>
                  </button>
                </div>
              )}
              {voucherError && <p className="text-error text-label-sm mt-1 ml-1">{voucherError}</p>}
            </div>

            {/* Bayar Belakangan Toggle (Piutang) */}
            {selectedPelanggan && (
              <div className="flex items-center justify-between p-4 bg-surface-container-lowest border border-outline-variant/30 rounded-xl mb-4 hover:bg-surface-container-low transition-colors">
                <div>
                  <h4 className="text-label-md font-bold text-on-surface">Bayar Belakangan (Nota Barang)</h4>
                  <p className="text-label-sm text-on-surface-variant mt-1">Tidak perlu bayar sekarang, catat sebagai piutang.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="sr-only peer" 
                    checked={metode === 'Tempo'} 
                    onChange={(e) => onChangeMetode(e.target.checked ? 'Tempo' : 'tunai')} 
                  />
                  <div className="w-11 h-6 bg-surface-container-highest peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>
            )}

          {/* Metode Pembayaran */}
          <div className="space-y-sm">
            {(() => {
              const methods = [
                ...(pembayaranTunaiAktif ? [{ id: "tunai", label: "Tunai", icon: "payments" }] : []),
                ...(pembayaranMidtransAktif ? [{ id: "midtrans", label: "Midtrans", icon: "credit_card" }] : []),
                ...(pembayaranQrisAktif ? [{ id: "qris_manual", label: "QRIS", icon: "qr_code_scanner" }] : []),
                ...(pembayaranTransferAktif ? [{ id: "transfer", label: "Transfer", icon: "account_balance" }] : []),
              ];

              if (methods.length === 0) {
                return (
                  <div className="py-md text-center text-error bg-error-container/20 rounded-lg border border-error-container">
                    Metode pembayaran belum dikonfigurasi.
                  </div>
                );
              }

              const gridClass = methods.length === 1 ? "grid-cols-1" :
                                methods.length === 2 ? "grid-cols-2" :
                                methods.length === 3 ? "grid-cols-3" :
                                "grid-cols-2 md:grid-cols-4";

              return (
                <div className={`grid gap-sm ${gridClass}`}>
                  {methods.map(({ id, label, icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeMetode(id)}
                      className={`relative flex flex-col items-center justify-center gap-xs py-sm rounded-lg border-2 font-semibold transition-all duration-200 active:scale-95 ${
                        metode === id
                          ? "bg-primary border-primary text-on-primary shadow-md scale-[1.02]"
                          : "bg-surface-container-lowest border-outline-variant/40 text-on-surface-variant"
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[24px]"
                        style={{ fontVariationSettings: metode === id ? "'FILL' 1" : "'FILL' 0" }}
                      >
                        {icon}
                      </span>
                      <span className="text-label-sm">{label}</span>
                      {metode === id && (
                        <span className="absolute top-1 right-1 w-2 h-2 bg-on-primary rounded-full"></span>
                      )}
                    </button>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Dynamic Payment Fields */}
          <div className="min-h-[80px]">
            {metode === 'Tempo' && selectedPelanggan && (
              <div className="p-4 bg-surface-container-low border border-primary/20 rounded-xl shadow-inner space-y-4 animate-in slide-in-from-top-4 duration-300">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary text-[24px]">event_upcoming</span>
                  <div className="flex-1">
                    <label className="text-label-md font-bold text-on-surface block mb-1">Tanggal Jatuh Tempo *</label>
                    <p className="text-label-sm text-on-surface-variant mb-2">Batas akhir pembayaran piutang (Default: 30 Hari)</p>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className="h-12 w-full px-3 rounded-lg border border-primary/40 bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface"
                      required
                    />
                  </div>
                </div>
                <div className="flex items-start gap-3 pt-2 border-t border-outline-variant/20">
                  <span className="material-symbols-outlined text-secondary text-[24px]">payments</span>
                  <div className="flex-1" ref={inputRef}>
                    <label className="text-label-md font-bold text-on-surface block mb-1">Down Payment / DP <span className="font-normal text-on-surface-variant">(Opsional)</span></label>
                    <p className="text-label-sm text-on-surface-variant mb-2">Jumlah DP jika ada (Sisanya menjadi piutang)</p>
                    <div className="relative">
                      <span className="absolute left-md top-1/2 -translate-y-1/2 text-body-md text-on-surface-variant font-medium">Rp</span>
                      <input 
                        type="text" 
                        inputMode="numeric"
                        value={formatRupiah(jumlahUang)} 
                        onChange={handleUangChange}
                        onFocus={handleInputFocus}
                        className="h-12 w-full pl-12 pr-4 rounded-lg border border-secondary/40 bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-secondary text-on-surface font-medium"
                        placeholder="0" 
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {metode === "tunai" && (
              <div className="space-y-sm animate-in fade-in slide-in-from-top-1 duration-200" ref={inputRef}>
                <label className="text-label-md text-on-surface-variant block font-semibold">Uang Dibayar</label>
                <div className="relative">
                  <span className="absolute left-md top-1/2 -translate-y-1/2 text-body-md text-on-surface-variant font-medium">Rp</span>
                  <input 
                    type="text" 
                    inputMode="numeric"
                    value={formatRupiah(jumlahUang)} 
                    onChange={handleUangChange}
                    onFocus={handleInputFocus}
                    className="h-12 w-full pl-12 pr-20 rounded-lg border border-[#bfc9c1] bg-surface-container-low text-body-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface font-medium"
                    placeholder="0" 
                  />
                  <button 
                    type="button" 
                    onClick={onUangPas} 
                    className={`absolute right-1 top-1/2 -translate-y-1/2 px-sm py-[4px] text-label-sm font-bold rounded-md transition-colors ${
                      String(jumlahUang) === String(totalSetelahDiskon || totalCart)
                        ? "bg-primary text-white shadow-sm"
                        : "bg-secondary/10 text-secondary hover:bg-primary hover:text-white"
                    }`}
                  >
                    Uang Pas
                  </button>
                </div>
                {/* Quick Amounts */}
                <div className="flex gap-sm">
                  {QUICK_AMOUNTS.map((amt) => {
                    const isSelected = String(jumlahUang) === String(amt);
                    return (
                      <button 
                        key={amt} 
                        type="button" 
                        onClick={() => handleQuickAmount(amt)} 
                        className={`flex-1 py-[6px] text-label-sm font-bold rounded-lg transition-colors ${
                          isSelected 
                            ? "bg-primary text-white shadow-sm" 
                            : "border border-outline-variant/30 bg-surface-container-low text-on-surface hover:bg-primary hover:text-white hover:border-primary"
                        }`}
                      >
                        {rupiah(amt).replace("Rp ", "")}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {metode === "transfer" && (
              <div className="space-y-sm animate-in fade-in slide-in-from-top-1 duration-200">
                <label className="text-label-md text-on-surface-variant block font-semibold">Bank Tujuan</label>
                <select 
                  value={namaBank} 
                  onChange={(e) => onChangeNamaBank(e.target.value)} 
                  className="h-12 w-full rounded-lg border border-[#bfc9c1] bg-surface-container-low text-body-md px-md focus:outline-none focus:ring-2 focus:ring-primary text-on-surface"
                >
                  {bankList.length === 0 ? (
                    <option value="">Loading...</option>
                  ) : (
                    bankList.map((bank, idx) => (
                      <option key={idx} value={bank.nama_bank}>
                        {bank.nama_bank} - {bank.nomor_rekening} A/N {bank.atas_nama}
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}

            {metode === "qris_manual" && (
              <div className="space-y-sm animate-in fade-in slide-in-from-top-1 duration-200 text-center">
                <p className="text-label-md text-on-surface-variant">Silakan minta pelanggan scan QRIS berikut:</p>
                {qrisImageUrl ? (
                  <div className="flex justify-center p-md bg-white rounded-lg mx-auto border border-outline-variant/30 max-w-[200px]">
                    <img src={qrisImageUrl} alt="QRIS" className="max-w-full h-auto" />
                  </div>
                ) : (
                  <div className="p-md bg-error-container text-on-error-container rounded-lg text-label-md border border-error/20">
                    Admin belum mengunggah gambar QRIS. Hubungi admin.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Toast */}
          {toast && (
            <div className={`p-sm rounded-lg text-label-md text-center shadow-sm animate-in fade-in slide-in-from-bottom-2 ${
              toast.type === "error" ? "bg-error text-on-error" : "bg-secondary text-on-secondary"
            }`}>
              {toast.msg}
            </div>
          )}
        </div>

        {/* Footer - Total & Checkout */}
        <div className="p-md pb-6 bg-surface border-t-2 border-outline-variant/30 space-y-sm shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] shrink-0">
          {/* Totals */}
          <div className="space-y-xs">
            <div className="flex justify-between items-center text-label-sm text-on-surface-variant">
              <span>Subtotal</span>
              <span className="font-semibold">{rupiah(totalCart)}</span>
            </div>
            {diskonGlobalRp > 0 && (
              <div className="flex justify-between items-center text-label-sm text-secondary">
                <span>Diskon Global</span>
                <span className="font-semibold">- {rupiah(diskonGlobalRp)}</span>
              </div>
            )}
            {diskonPoinRp > 0 && (
              <div className="flex justify-between items-center text-label-sm text-tertiary">
                <span>Tukar Poin</span>
                <span className="font-semibold">- {rupiah(diskonPoinRp)}</span>
              </div>
            )}
            {diskonVoucherRp > 0 && (
              <div className="flex justify-between items-center text-label-sm text-primary">
                <span>Voucher Promo</span>
                <span className="font-semibold">- {rupiah(diskonVoucherRp)}</span>
              </div>
            )}
            {metode === "tunai" && (
              <div className="flex justify-between items-center text-label-sm text-on-surface-variant">
                <span>Uang Diterima</span>
                <span className={`font-semibold ${bayar < (totalSetelahDiskon || totalCart) ? "text-error" : ""}`}>{rupiah(bayar)}</span>
              </div>
            )}
            <div className="border-t border-dashed border-outline-variant/40 pt-xs flex justify-between items-center">
              <span className="text-label-lg font-bold text-on-surface">TOTAL</span>
              <span className="text-headline-sm font-bold text-primary">
                {rupiah(totalSetelahDiskon || totalCart)}
              </span>
            </div>
            {metode === "tunai" && kembalian !== null && kembalian >= 0 && (
              <div className="flex justify-between items-center mt-1">
                <span className="text-label-md font-bold text-secondary">Kembalian</span>
                <span className="text-title-md font-bold text-on-secondary bg-secondary px-2 py-1 rounded-md">
                  {rupiah(kembalian)}
                </span>
              </div>
            )}
          </div>

          {/* Checkout Button */}
          <button
            type="button"
            onClick={() => {
              console.log('Mobile checkout clicked');
              // Close mobile modal first
              onClose();
              // Then trigger submit with synthetic event
              const syntheticEvent = {
                preventDefault: () => {},
              };
              onSubmit(syntheticEvent);
            }}
            disabled={
              cart.length === 0 || 
              (isAdmin && ((modeCabangAktif && !adminCabangId) || !adminKasirId)) ||
              (metode === "tunai" && (!jumlahUang || bayar < (totalSetelahDiskon || totalCart))) ||
              (metode === "transfer" && !namaBank)
            }
            className={`w-full h-12 rounded-lg text-label-md font-bold flex items-center justify-center gap-xs shadow-lg transition-all ${
              cart.length === 0 || 
              (isAdmin && ((modeCabangAktif && !adminCabangId) || !adminKasirId)) ||
              (metode === "tunai" && (!jumlahUang || bayar < (totalSetelahDiskon || totalCart))) ||
              (metode === "transfer" && !namaBank)
                ? "bg-surface-container-high text-on-surface-variant cursor-not-allowed opacity-70"
                : "bg-primary text-on-primary hover:shadow-xl hover:opacity-90 active:scale-95"
            }`}
          >
            {(isAdmin && ((modeCabangAktif && !adminCabangId) || !adminKasirId)) ? (
              <>
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
                Pilih {modeCabangAktif ? "Cabang & " : ""}Kasir
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                Proses Pembayaran
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
