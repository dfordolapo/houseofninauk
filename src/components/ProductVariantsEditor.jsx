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

export function normalizeVariantGroups(groups = []) {
  if (!Array.isArray(groups)) return [];
  return groups
    .map((group, index) => {
      const options = normalizeProductVariants(group?.options || []);
      if (options.length === 0) return null;
      const label = String(group?.label || '').trim() || `Variant ${index + 1}`;
      return { label, options };
    })
    .filter(Boolean);
}

export function getProductVariantGroups(options = {}) {
  if (!options || typeof options !== 'object') return [];
  if (Array.isArray(options.variantGroups) && options.variantGroups.length > 0) {
    return normalizeVariantGroups(options.variantGroups);
  }
  const legacy = normalizeProductVariants(options.variants || []);
  if (legacy.length > 0) {
    return [{ label: String(options.variantLabel || '').trim() || 'Variant', options: legacy }];
  }
  return [];
}

export function hasHairCustomizationOptions(product) {
  if (!product) return false;
  if (product.options?.customizable === false) return false;
  if (product.options?.customizable === true) return true;
  const cat = String(product.category || product.categoryName || '').toLowerCase();
  return cat.includes('wig');
}

export function isProductCustomizable(product) {
  if (!product) return false;
  if (hasHairCustomizationOptions(product)) return true;
  if ((product.options?.lengths?.length || 0) > 1) return true;
  if ((product.options?.laceTypes?.length || 0) > 1) return true;
  const groups = getProductVariantGroups(product.options);
  return groups.some((g) => (g.options?.length || 0) > 1);
}

const VARIANT_PRESETS = [
  {
    key: 'length',
    label: 'Length',
    options: [
      { name: '14"', price: '' },
      { name: '16"', price: '' },
      { name: '18"', price: '' }
    ]
  },
  {
    key: 'lace',
    label: 'Lace',
    options: [
      { name: '5x5 HD Closure', price: '' },
      { name: '13x4 HD Frontal', price: '' }
    ]
  },
  {
    key: 'colour',
    label: 'Colour',
    options: [
      { name: 'Natural Black', price: '' },
      { name: 'Custom Colour', price: '' }
    ]
  },
  {
    key: 'style',
    label: 'Style',
    options: [
      { name: 'Bone Straight', price: '' },
      { name: 'Body Wave', price: '' }
    ]
  }
];

export default function ProductVariantsEditor({
  variantGroups = [],
  onChangeGroups
}) {
  const groups = Array.isArray(variantGroups) ? variantGroups : [];

  const handleAddGroup = (preset = null) => {
    if (!onChangeGroups) return;
    if (preset) {
      onChangeGroups([
        ...groups,
        {
          label: preset.label,
          options: preset.options.map((o) => ({ ...o }))
        }
      ]);
      return;
    }
    onChangeGroups([...groups, { label: '', options: [{ name: '', price: '' }] }]);
  };

  const handleRemoveGroup = (groupIdx) => {
    if (!onChangeGroups) return;
    onChangeGroups(groups.filter((_, i) => i !== groupIdx));
  };

  const handleUpdateGroupLabel = (groupIdx, label) => {
    if (!onChangeGroups) return;
    onChangeGroups(groups.map((g, i) => (i === groupIdx ? { ...g, label } : g)));
  };

  const handleAddOption = (groupIdx) => {
    if (!onChangeGroups) return;
    onChangeGroups(
      groups.map((g, i) =>
        i === groupIdx
          ? { ...g, options: [...(g.options || []), { name: '', price: '' }] }
          : g
      )
    );
  };

  const handleUpdateOption = (groupIdx, optIdx, field, value) => {
    if (!onChangeGroups) return;
    onChangeGroups(
      groups.map((g, i) =>
        i === groupIdx
          ? {
              ...g,
              options: (g.options || []).map((opt, j) =>
                j === optIdx ? { ...opt, [field]: value } : opt
              )
            }
          : g
      )
    );
  };

  const handleRemoveOption = (groupIdx, optIdx) => {
    if (!onChangeGroups) return;
    onChangeGroups(
      groups
        .map((g, i) =>
          i === groupIdx
            ? { ...g, options: (g.options || []).filter((_, j) => j !== optIdx) }
            : g
        )
        .filter((g) => (g.options || []).length > 0)
    );
  };

  return (
    <div className="product-admin-field">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
        <label style={{ margin: 0 }}>
          Variants <span>(optional: set custom £ prices per Length, Lace, Colour, etc.)</span>
        </label>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: groups.length > 0 ? '8px' : '0' }}>
        {VARIANT_PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            onClick={() => handleAddGroup(preset)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              padding: '3px 8px',
              borderRadius: '999px',
              border: '1px solid var(--color-border)',
              background: '#FAF8F5',
              fontSize: '0.62rem',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              cursor: 'pointer'
            }}
          >
            <Plus size={10} />
            {preset.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => handleAddGroup(null)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '3px',
            padding: '3px 8px',
            borderRadius: '999px',
            border: '1px dashed var(--color-border)',
            background: '#FAF8F5',
            fontSize: '0.62rem',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            cursor: 'pointer'
          }}
        >
          <Plus size={10} />
          Custom
        </button>
      </div>

      {groups.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' }}>
          {groups.map((group, groupIdx) => (
            <div
              key={groupIdx}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                padding: '10px',
                borderRadius: '10px',
                border: '1px solid var(--color-border)',
                background: 'rgba(247, 243, 238, 0.45)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input
                  type="text"
                  value={group?.label || ''}
                  onChange={(e) => handleUpdateGroupLabel(groupIdx, e.target.value)}
                  placeholder="Variant type (e.g. Length, Colour, Style)"
                  style={{ flex: 1, minWidth: 0, fontSize: '0.66rem', padding: '5px 8px', background: '#FFFFFF' }}
                />
                <button
                  type="button"
                  onClick={() => handleAddOption(groupIdx)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    padding: '4px 7px',
                    borderRadius: '7px',
                    border: '1px solid var(--color-border)',
                    background: '#fff',
                    fontSize: '0.62rem',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    cursor: 'pointer'
                  }}
                >
                  <Plus size={10} />
                  Option
                </button>
                <button
                  type="button"
                  aria-label="Remove variant group"
                  onClick={() => handleRemoveGroup(groupIdx)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '26px',
                    height: '26px',
                    borderRadius: '7px',
                    border: '1px solid var(--color-border)',
                    background: '#fff',
                    flexShrink: 0,
                    cursor: 'pointer'
                  }}
                >
                  <X size={12} />
                </button>
              </div>

              {(group?.options || []).map((opt, optIdx) => (
                <div key={optIdx} style={{ display: 'grid', gridTemplateColumns: '1fr 98px auto', gap: '6px', alignItems: 'center' }}>
                  <input
                    type="text"
                    value={opt?.name || ''}
                    onChange={(e) => handleUpdateOption(groupIdx, optIdx, 'name', e.target.value)}
                    placeholder='Option (e.g. 16", Honey Blonde)'
                    style={{ fontSize: '0.66rem', padding: '5px 8px', background: '#FFFFFF' }}
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={opt?.price ?? ''}
                    onChange={(e) => handleUpdateOption(groupIdx, optIdx, 'price', e.target.value)}
                    placeholder="£ Price (opt.)"
                    style={{ fontSize: '0.66rem', padding: '5px 7px', background: '#FFFFFF' }}
                  />
                  <button
                    type="button"
                    aria-label="Remove option"
                    onClick={() => handleRemoveOption(groupIdx, optIdx)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '26px',
                      height: '26px',
                      borderRadius: '7px',
                      border: '1px solid var(--color-border)',
                      background: '#fff',
                      cursor: 'pointer'
                    }}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
