import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function FeatureGate({ isLocked, children, featureName, requiredTier = 'Standard' }) {
  const [showTooltip, setShowTooltip] = useState(false);
  const navigate = useNavigate();

  if (!isLocked) {
    return <>{children}</>;
  }

  return (
    <div 
      className="relative inline-block"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      onClickCapture={(e) => {
        e.stopPropagation();
        e.preventDefault();
        setShowTooltip(true);
      }}
    >
      <div className="opacity-50 pointer-events-none grayscale transition-all duration-300">
        {children}
      </div>
      
      {/* Tooltip */}
      {showTooltip && (
        <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 bg-surface-container-highest border border-outline-variant/30 rounded-xl shadow-xl p-4 animate-in fade-in slide-in-from-bottom-2 duration-200 cursor-auto">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-error-container text-on-error-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-sm">lock</span>
            </div>
            <div>
              <h4 className="text-label-md font-bold text-on-surface mb-1">Fitur Terkunci</h4>
              <p className="text-body-sm text-on-surface-variant mb-3">
                Fitur <b>{featureName}</b> khusus untuk paket lisensi <b>{requiredTier}</b> ke atas.
              </p>
              <button 
                onClick={(e) => { e.stopPropagation(); navigate('/lisensi'); }}
                className="w-full py-1.5 bg-primary text-on-primary rounded-lg text-label-sm font-bold hover:shadow-md transition-all active:scale-95"
              >
                Upgrade Lisensi
              </button>
            </div>
          </div>
          {/* Arrow */}
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-[1px] border-8 border-transparent border-t-surface-container-highest"></div>
        </div>
      )}
    </div>
  );
}
