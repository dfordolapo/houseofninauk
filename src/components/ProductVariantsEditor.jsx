import React from 'react';
import { Plus, X } from 'lucide-react';

export function normalizeProductVariants(variants = []) {
  if (!Array.isArray(variants)) return [];
  return variants
    .map((item) => {
      if (typeof item === 'string') {
        const name = item.trim();
        return name ? { name, price: null } : null;
      }
      const name = String(item?.name || '').trim();
      if (!name) return null;
      const rawPrice = item?.price;
      const parsedPrice = rawPrice === '' || rawPrice === null || rawPrice === undefined ? null : Number(rawPrice);
      return {
        name,
        price: parsedPrice !== null && Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : null
      };
    })
    .filter(Boolean);
}

export default function ProductVariantsEditor({
  variantLabel = '',
  variants = [],
  onChangeLabel,
  onChangeVariants
}) {
  const rows = Array.isArray(variants) ? variants : [];

  const handleAddRow = () => {
    if (onChangeVariants) {
      onChangeVariants([...rows, { name: '', price: '' }]);
    }
  };

  const handleUpdateRow = (idx, field, value) => {
    if (!onChangeVariants) return;
    const next = rows.map((row, i) => (i === idx ? { ...row, [field]: value } : row));
    onChangeVariants(next);
  };

  const handleRemoveRow = (idx) => {
    if (!onChangeVariants) return;
    onChangeVariants(rows.filter((_, i) => i !== idx));
  };

  return (
    <div className="product-admin-field">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
        <label style={{ margin: 0 }}>
          Variants <span>(optional — e.g. Colour, Style, or custom price)</span>
        </label>
        <button
          type="button"
          onClick={handleAddRow}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '4px 10px',
            borderRadius: '999px',
            border: '1px solid var(--color-border)',
            background: '#fff',
            fontSize: '0.68rem',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            flexShrink: 0,
            cursor: 'pointer'
          }}
        >
          <Plus size={12} />
          Add
        </button>
      </div>

      {rows.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px', padding: '10px', borderRadius: '10px', border: '1px solid var(--color-border)', background: 'rgba(247, 243, 238, 0.45)' }}>
          <div>
            <input
              type="text"
              value={variantLabel || ''}
              onChange={(e) => onChangeLabel && onChangeLabel(e.target.value)}
              placeholder="Variant label (e.g. Colour, Style, Size — defaults to Variant)"
              style={{ width: '100%' }}
            />
          </div>

          {rows.map((row, idx) => (
            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 125px auto', gap: '6px', alignItems: 'center' }}>
              <input
                type="text"
                value={row?.name || ''}
                onChange={(e) => handleUpdateRow(idx, 'name', e.target.value)}
                placeholder="Option name (e.g. Honey Blonde)"
              />
              <input
                type="number"
                step="0.01"
                min="0"
                value={row?.price ?? ''}
                onChange={(e) => handleUpdateRow(idx, 'price', e.target.value)}
                placeholder="£ Price (opt.)"
              />
              <button
                type="button"
                aria-label="Remove variant"
                onClick={() => handleRemoveRow(idx)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '28px',
                  height: '28px',
                  borderRadius: '7px',
                  border: '1px solid var(--color-border)',
                  background: '#fff',
                  cursor: 'pointer'
                }}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
