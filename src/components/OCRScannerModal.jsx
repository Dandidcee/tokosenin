import { useEffect, useRef, useState } from "react";
import Tesseract from "tesseract.js";
import LoadingDots from "../components/LoadingDots";

export default function OCRScannerModal({ isOpen, onClose, onScan }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isOpen]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" } 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      setError("Gagal mengakses kamera: " + err.message);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const handleCapture = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    setLoading(true);
    setError(null);
    
    const canvas = canvasRef.current;
    const video = videoRef.current;
    
    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Draw current video frame to canvas
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Get image data URL
    const imageData = canvas.toDataURL("image/png");
    
    try {
      const result = await Tesseract.recognize(imageData, 'eng', {
        logger: m => console.log(m)
      });
      
      const text = result.data.text.trim();
      if (text) {
        onScan(text);
        onClose();
      } else {
        setError("Tidak ada teks yang terdeteksi. Coba lagi.");
      }
    } catch (err) {
      setError("Gagal membaca teks: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-surface w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 relative">
        <div className="bg-primary text-on-primary p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-2xl">document_scanner</span>
            <h2 className="text-title-lg font-bold">Scan Label / Teks (OCR)</h2>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-on-primary/10 transition-colors disabled:opacity-50"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        
        <div className="p-4 bg-surface-container-lowest">
          <p className="text-body-md text-on-surface-variant text-center mb-4">
            Arahkan kamera ke label nama produk, lalu ambil gambar.
          </p>
          
          <div className="w-full bg-black rounded-lg overflow-hidden border-2 border-primary/30 relative aspect-video flex items-center justify-center">
            <video ref={videoRef} className="w-full h-full object-cover" />
            <canvas ref={canvasRef} className="hidden" />
            
            {loading && (
              <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white">
                <LoadingDots size="sm" />
                <span className="text-label-sm">Memproses gambar...</span>
              </div>
            )}
          </div>
          
          {error && <p className="mt-4 text-error text-center text-label-sm">{error}</p>}
          
          <button
            onClick={handleCapture}
            disabled={loading}
            className="w-full mt-4 h-12 bg-primary text-on-primary rounded-lg font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            <span className="material-symbols-outlined">photo_camera</span>
            Ambil Gambar & Proses
          </button>
        </div>
      </div>
    </div>
  );
}
