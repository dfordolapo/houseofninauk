import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function AdminSelect({
  value,
  options = [],
  onChange,
  placeholder = 'Select option',
  style = {}
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('touchstart', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('touchstart', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const normalized = options.map((opt) =>
    typeof opt === 'string' ? { label: opt, value: opt } : opt
  );
  const selected = normalized.find((opt) => opt.value === value);

  return (
    <div ref={rootRef} style={{ position: 'relative', width: '100%', ...style }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          padding: '6px 9px',
          border: open
            ? '1px solid var(--color-primary, var(--color-deep-espresso, #16110F))'
            : '1px solid var(--color-border, rgba(90, 70, 50, 0.2))',
          borderRadius: '7px',
          background: '#FAF8F5',
          color: 'var(--color-text, var(--color-deep-espresso, #16110F))',
          fontSize: '0.68rem',
          fontWeight: 500,
          fontFamily: 'inherit',
          lineHeight: 1.35,
          textAlign: 'left',
          cursor: 'pointer',
          boxSizing: 'border-box'
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          size={13}
          style={{
            flexShrink: 0,
            color: 'var(--color-text-secondary, var(--color-espresso-muted, #54443E))',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.16s ease'
          }}
        />
      </button>

      {open && (
        <div
          role="listbox"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 10050,
            background: '#FAF8F5',
            border: '1px solid var(--color-border, rgba(90, 70, 50, 0.2))',
            borderRadius: '9px',
            boxShadow: '0 10px 26px rgba(28, 22, 20, 0.14)',
            padding: '4px',
            maxHeight: '210px',
            overflowY: 'auto'
          }}
        >
          {normalized.map((opt) => {
            const isActive = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => {
                  if (onChange) onChange(opt.value);
                  setOpen(false);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  padding: '6px 8px',
                  border: 'none',
                  borderRadius: '6px',
                  background: isActive
                    ? 'var(--color-primary, var(--color-deep-espresso, #16110F))'
                    : 'transparent',
                  color: isActive
                    ? '#FAF8F5'
                    : 'var(--color-text, var(--color-deep-espresso, #16110F))',
                  fontSize: '0.68rem',
                  fontWeight: isActive ? 600 : 500,
                  fontFamily: 'inherit',
                  textAlign: 'left',
                  cursor: 'pointer'
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {opt.label}
                </span>
                {isActive && <Check size={12} color="#FAF8F5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
