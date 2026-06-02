import { useEffect, useState, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";
import LoadingDots from "./LoadingDots";

export default function SimpleBarcodeScannerModal({ isOpen, onClose, onScan }) {
  const [error, setError] = useState(null);
  const [isStarting, setIsStarting] = useState(true);
  const scannerRef = useRef(null);
  const isScanningRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      cleanupScanner();
      return;
    }
    
    setIsStarting(true);
    setError(null);
    isScanningRef.current = true;

    const startScanner = async () => {
      try {
        const html5QrCode = new Html5Qrcode("simple-barcode-reader");
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            if (!isScanningRef.current) return;
            isScanningRef.current = false;
            
            if (html5QrCode.pause) {
              try { html5QrCode.pause(); } catch(e){}
            }
            
            onScan(decodedText);
            onClose();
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
  }, [isOpen]);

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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-sm rounded-xl shadow-2xl overflow-hidden relative animate-in zoom-in-95 duration-200 pb-4">
        
        {/* Header */}
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-[26px]">qr_code_scanner</span>
            <h2 className="text-[18px] font-bold text-on-surface">Scan Barcode</h2>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-surface-container hover:bg-surface-container-high transition-colors text-on-surface-variant"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        
        {/* Content */}
        <div className="px-4 pb-2">
          
          {/* Camera Viewfinder */}
          <div className="relative w-full rounded-lg overflow-hidden border-2 border-primary/20 bg-surface-container-lowest aspect-square flex flex-col items-center justify-center">
            
            <div id="simple-barcode-reader" className="w-full h-full absolute inset-0 [&>video]:object-cover [&>video]:w-full [&>video]:h-full [&>#qr-shaded-region]:hidden"></div>
            
            {/* Starting Indicator */}
            {isStarting && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-surface-container-lowest">
                <LoadingDots size="lg" className="text-primary my-4 mx-auto" />
                <p className="font-semibold text-primary text-[15px]">Menghidupkan Kamera...</p>
              </div>
            )}
            
            {/* Error Message Floating */}
            {error && !isStarting && (
              <div className="absolute bottom-4 left-4 right-4 z-10 animate-in slide-in-from-bottom-2 fade-in">
                <div className="bg-error/90 text-white p-3 rounded-lg text-center shadow-lg text-[13px] font-bold border border-error">
                  {error}
                </div>
              </div>
            )}
          </div>
          
          <div className="text-center mt-5 mb-5">
            <p className="text-[15px] font-bold text-on-surface">Arahkan Barcode ke Dalam Kotak</p>
            <p className="text-[12px] text-on-surface-variant mt-1">Jauhkan HP sedikit jika kamera buram (tidak fokus).</p>
          </div>
          
        </div>
      </div>
    </div>
  );
}
