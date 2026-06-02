import { useEffect, useState, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";
import LoadingDots from "../components/LoadingDots";

export default function BarcodeScannerModal({ isOpen, onClose, products, onAddToCart }) {
  const [error, setError] = useState(null);
  const [isStarting, setIsStarting] = useState(true);
  const [foundProduct, setFoundProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const scannerRef = useRef(null);
  const isScanningRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      cleanupScanner();
      return;
    }
    
    setFoundProduct(null);
    setQty(1);
    setIsStarting(true);
    setError(null);
    isScanningRef.current = true;

    const startScanner = async () => {
      try {
        const html5QrCode = new Html5Qrcode("barcode-reader-custom");
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            if (!isScanningRef.current) return;
            
            // Handle scan
            const found = products?.find(p => p.sku_id === decodedText || String(p.id) === decodedText || (p.nama_barang || p.nama) === decodedText);
            if (found) {
              setFoundProduct(found);
              setQty(1);
              isScanningRef.current = false; // pause processing further frames
              
              if (html5QrCode.pause) {
                try { html5QrCode.pause(); } catch(e){}
              }
            } else {
              setError(`Barcode "${decodedText}" tidak ditemukan`);
              setTimeout(() => setError(null), 3000);
            }
          },
          (errorMessage) => {
            // ignore parse errors
          }
        );
        setIsStarting(false);
      } catch (err) {
        setError("Gagal mengakses kamera. Pastikan izin kamera diberikan pada browser Anda.");
        setIsStarting(false);
      }
    };

    // Delay start to allow DOM rendering
    setTimeout(startScanner, 150);

    return () => {
      cleanupScanner();
    };
  }, [isOpen, products]);

  const cleanupScanner = () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          scannerRef.current.stop().catch(() => {}).finally(() => {
            scannerRef.current.clear();
            scannerRef.current = null;
          });
        } else {
          scannerRef.current.clear();
          scannerRef.current = null;
        }
      } catch(e) {}
    }
  };

  const resumeScanning = () => {
    setFoundProduct(null);
    setQty(1);
    setError(null);
    isScanningRef.current = true;
    if (scannerRef.current && scannerRef.current.resume) {
      try { scannerRef.current.resume(); } catch(e){}
    }
  };

  const handleAdd = () => {
    if (foundProduct) {
      const success = onAddToCart(foundProduct, qty);
      if (success) {
        resumeScanning(); // Otomatis lanjut scan produk berikutnya
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-sm rounded-xl shadow-2xl overflow-hidden relative animate-in zoom-in-95 duration-200 pb-4">
        
        {/* Header */}
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Menggunakan icon qr_code_scanner tapi dengan warna teal/hijau agar mirip */}
            <span className="material-symbols-outlined text-[#006874] text-[26px]">qr_code_scanner</span>
            <h2 className="text-[18px] font-bold text-[#191c1d]">Scan Barcode</h2>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-[#f3f4f5] hover:bg-[#e1e3e4] transition-colors text-[#404943]"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        
        {/* Content */}
        <div className="px-4 pb-2">
          
          {/* Camera Viewfinder */}
          <div className="relative w-full rounded-lg overflow-hidden border-2 border-[#b1f0ce] bg-[#edeeef] aspect-square flex flex-col items-center justify-center">
            
            <div id="barcode-reader-custom" className="w-full h-full absolute inset-0 [&>video]:object-cover [&>video]:w-full [&>video]:h-full [&>#qr-shaded-region]:hidden"></div>
            
            {/* Overlay Produk Ditemukan */}
            {foundProduct && (
              <div className="absolute top-6 left-1/2 -translate-x-1/2 z-10 animate-in zoom-in duration-300">
                <div className="bg-[#0f5238] text-white pl-3 pr-5 py-2 rounded-full flex items-center gap-3 shadow-lg">
                  <div className="w-7 h-7 bg-white rounded-full flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[#0f5238] text-[18px] font-bold">check</span>
                  </div>
                  <span className="font-bold text-[14px] leading-tight text-left">
                    Produk<br/>ditemukan
                  </span>
                </div>
              </div>
            )}

            {/* Starting Indicator */}
            {isStarting && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#edeeef]">
                <LoadingDots size="lg" className="text-primary my-4 mx-auto" />
                <p className="font-semibold text-[#0f5238] text-[15px]">Menghidupkan Kamera...</p>
              </div>
            )}
            
            {/* Error Message Floating */}
            {error && !isStarting && (
              <div className="absolute bottom-4 left-4 right-4 z-10 animate-in slide-in-from-bottom-2 fade-in">
                <div className="bg-[#808080] text-white p-3 rounded-lg text-center shadow-lg text-[13px] font-bold border border-[#707070]">
                  {error}
                </div>
              </div>
            )}
          </div>
          
          <div className="text-center mt-5 mb-5">
            <p className="text-[15px] font-bold text-[#191c1d]">Arahkan Barcode ke Dalam Kotak</p>
            <p className="text-[12px] text-[#707973] mt-1">Jauhkan HP sedikit jika kamera buram (tidak fokus).</p>
          </div>
          
          {/* Found Product UI */}
          {foundProduct && (
            <div className="animate-in slide-in-from-bottom-4 fade-in duration-300">
              <div className="bg-[#f3f4f5] rounded-lg p-3 flex items-center justify-between mb-3">
                <div className="flex-1 min-w-0 pr-2">
                  <p className="text-[15px] font-bold text-[#191c1d] truncate">
                    {foundProduct.nama_barang || foundProduct.nama}
                  </p>
                </div>
                
                {/* Qty Controls */}
                <div className="flex items-center gap-1 bg-white rounded-lg p-1 shadow-sm border border-[#e1e3e4]">
                  <button 
                    onClick={() => setQty(Math.max(1, qty - 1))}
                    className="w-8 h-8 flex items-center justify-center text-[#404943] hover:bg-[#f3f4f5] rounded transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">remove</span>
                  </button>
                  <span className="font-bold text-[14px] min-w-[36px] text-center bg-[#b1f0ce] text-[#002114] px-1 py-1.5 rounded-md">
                    x{qty}
                  </span>
                  <button 
                    onClick={() => setQty(qty + 1)}
                    className="w-8 h-8 flex items-center justify-center text-[#404943] hover:bg-[#f3f4f5] rounded transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                  </button>
                </div>
              </div>
              
              <button
                onClick={handleAdd}
                className="w-full h-[52px] bg-[#0f5238] text-white rounded-lg font-bold flex items-center justify-center gap-2 shadow-md hover:bg-[#0e6c4a] transition-all active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-[20px]">add_shopping_cart</span>
                Tambahkan ke Keranjang ({qty})
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
