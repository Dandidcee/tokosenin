import React from 'react';

export default function LoadingDots({ className = "", size = "md" }) {
  const sizeClasses = {
    sm: "w-1.5 h-1.5",
    md: "w-2.5 h-2.5",
    lg: "w-4 h-4"
  };
  
  const s = sizeClasses[size] || sizeClasses.md;
  
  return (
    <div className={`flex items-center justify-center gap-1.5 ${className}`}>
      <div className={`${s} bg-current rounded-full animate-dot-bounce`} style={{ animationDelay: '-0.32s' }} />
      <div className={`${s} bg-current rounded-full animate-dot-bounce`} style={{ animationDelay: '-0.16s' }} />
      <div className={`${s} bg-current rounded-full animate-dot-bounce`} />
    </div>
  );
}
