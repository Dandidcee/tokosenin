import { useState, useRef, useEffect } from "react";

export default function CustomDropdown({ options = [], value, onChange, placeholder = "Pilih opsi", className = "h-14 rounded-xl", searchable = true, disabled = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && searchable && inputRef.current) {
      // Small delay to allow fade-in animation to start before focusing
      setTimeout(() => inputRef.current?.focus(), 50);
    }
    if (!isOpen) {
      // Reset search when closed
      setTimeout(() => setSearchQuery(""), 200);
    }
  }, [isOpen, searchable]);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));
  const filteredOptions = searchable 
    ? options.filter(opt => String(opt.label).toLowerCase().includes(searchQuery.toLowerCase()))
    : options;

  return (
    <div className={`relative w-full ${isOpen ? 'z-50' : 'z-10'} ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`} ref={dropdownRef}>
      <div
        onClick={() => { if (!disabled) setIsOpen(!isOpen); }}
        className={`${className} w-full px-md border flex items-center justify-between transition-all ${
          disabled ? 'bg-surface-container-highest border-outline-variant/50' :
          isOpen
            ? "border-primary bg-surface-container-low ring-2 ring-primary/20 cursor-pointer"
            : "border-outline-variant/40 bg-surface-container-low hover:border-primary/50 hover:bg-surface-container cursor-pointer"
        }`}
      >
        <span className={`text-body-md ${selectedOption ? "text-on-surface" : "text-on-surface-variant opacity-70"} truncate pr-2`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span
          className="material-symbols-outlined text-on-surface-variant transition-transform duration-200 shrink-0"
          style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0deg)" }}
        >
          expand_more
        </span>
      </div>

      {isOpen && (
        <div className="absolute top-[100%] left-0 w-full mt-xs bg-surface-container-lowest rounded-lg border border-outline-variant/30 shadow-lg z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          
          {searchable && (
            <div className="p-2 border-b border-outline-variant/20 bg-surface-container-lowest sticky top-0 z-10">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-2 top-1.5 text-[18px] text-on-surface-variant">search</span>
                <input 
                  ref={inputRef}
                  type="text" 
                  className="w-full bg-surface-container px-8 py-1.5 rounded-md text-body-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary border border-transparent focus:border-primary placeholder:text-on-surface-variant/60"
                  placeholder="Cari..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            </div>
          )}

          <div className="max-h-[240px] overflow-y-auto p-xs space-y-[2px]">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => {
                const active = String(value) === String(opt.value);
                return (
                  <div
                    key={opt.value}
                    onClick={(e) => {
                      e.stopPropagation();
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-md cursor-pointer transition-colors ${
                      active
                        ? "bg-primary-container/20 text-primary font-semibold"
                        : "hover:bg-surface-container text-on-surface"
                    }`}
                  >
                    <span className="text-body-md truncate">{opt.label}</span>
                    {active && <span className="material-symbols-outlined text-[18px] text-primary shrink-0">check</span>}
                  </div>
                );
              })
            ) : (
              <div className="py-4 text-center text-body-sm text-on-surface-variant">
                Tidak ditemukan
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
