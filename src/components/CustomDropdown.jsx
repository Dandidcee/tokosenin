import { useState, useRef, useEffect } from "react";

export default function CustomDropdown({ options, value, onChange, placeholder = "Pilih opsi", className = "h-14 rounded-xl" }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  return (
    <div className="relative z-10 w-full" ref={dropdownRef}>
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`${className} w-full px-md border flex items-center justify-between cursor-pointer transition-all ${
          isOpen
            ? "border-primary bg-primary-container/10 ring-2 ring-primary/20"
            : "border-outline-variant/30 bg-surface hover:border-primary/50 hover:bg-surface-container"
        }`}
      >
        <span className={`text-body-md ${selectedOption ? "text-on-surface" : "text-on-surface-variant opacity-70"}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span
          className="material-symbols-outlined text-outline transition-transform duration-200"
          style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0deg)" }}
        >
          expand_more
        </span>
      </div>

      {isOpen && (
        <div className="absolute top-[100%] left-0 w-full mt-xs bg-surface-container-lowest rounded-lg border border-outline-variant/30 shadow-lg z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="max-h-[240px] overflow-y-auto p-xs space-y-[2px]">
            {options.map((opt) => {
              const active = String(value) === String(opt.value);
              return (
                <div
                  key={opt.value}
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`flex items-center justify-between px-sm py-sm rounded-lg cursor-pointer transition-colors ${
                    active
                      ? "bg-primary text-on-primary font-bold"
                      : "hover:bg-primary/10 text-on-surface"
                  }`}
                >
                  <span className="text-body-md">{opt.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
