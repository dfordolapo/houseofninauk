import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, X, Star, LoaderCircle, Wand2 } from 'lucide-react';
import { uploadProductImages, fileToOptimizedDataUrl, isSupabaseConfigured } from '../lib/supabase';

async function dataUrlToFile(dataUrl, filename = 'stand-cover.webp') {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const ext = blob.type?.includes('png') ? 'png' : blob.type?.includes('jpeg') ? 'jpg' : 'webp';
  return new File([blob], filename.replace(/\.\w+$/, `.${ext}`), { type: blob.type || 'image/webp' });
}

function isAccessoryProduct(category = '', productName = '') {
  const cat = String(category || '').toLowerCase();
  const name = String(productName || '').toLowerCase();
  if (cat.includes('tote') || cat.includes('bag') || cat.includes('scarf') || cat.includes('scarv')) {
    return false;
  }
  if (cat.includes('accessor') || cat.includes('care')) {
    return true;
  }
  return /\b(serum|oil|spray|wax|mousse|gel|glue|remover|bottle|jar|comb|brush|bonnet|cap|clip)\b/i.test(name);
}

export default function ProductImagePicker({
  images = [],
  onChange,
  imagePositions = {},
  onChangePositions,
  onBusyChange,
  category = 'Wigs',
  productName = '',
  laceTypes = '',
  lengths = ''
}) {
  const isAccessory = isAccessoryProduct(category, productName);
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isGeneratingStand, setIsGeneratingStand] = useState(false);
  const [autoStandCover, setAutoStandCover] = useState(() => !isAccessory);
  const [message, setMessage] = useState('');
  const [urlInput, setUrlInput] = useState('');

  useEffect(() => {
    setAutoStandCover(!isAccessoryProduct(category, ''));
  }, [category]);

  const currentImages = Array.isArray(images) ? images.filter(Boolean) : [];

  const updateImages = (next) => {
    if (onChange) onChange(next);
  };

  const updatePositions = (next) => {
    if (onChangePositions) onChangePositions(next);
  };

  const detectFocusForImage = async ({ imageDataUrl, imageUrl }) => {
    try {
      const res = await fetch('/api/detect-product-focus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl, imageUrl, category })
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      return data?.source === 'gemini-vision' && data?.objectPosition ? data.objectPosition : null;
    } catch {
      return null;
    }
  };

  const cycleTilePosition = (src) => {
    const presets = ['50% 20%', '50% 50%', '50% 72%', '50% 88%'];
    const current = imagePositions?.[src] || '';
    const idx = presets.indexOf(current);
    const nextPos = presets[(idx + 1) % presets.length];
    updatePositions({ ...(imagePositions || {}), [src]: nextPos });
  };

  const getPositionLabel = (pos) => {
    if (!pos) return 'Frame';
    const y = parseInt(String(pos).split(/\s+/)[1], 10);
    if (Number.isNaN(y)) return 'Frame';
    if (y <= 32) return 'Top';
    if (y <= 60) return 'Mid';
    if (y <= 80) return 'Low';
    return 'End';
  };

  const persistGeneratedDataUrl = async (dataUrl) => {
    const file = await dataUrlToFile(dataUrl, `stand-cover-${Date.now()}.webp`);
    if (isSupabaseConfigured) {
      const result = await uploadProductImages([file]);
      if (result.data?.length) return result.data[0];
      throw new Error(result.error?.message || 'Could not upload generated cover image to cloud storage.');
    }
    return fileToOptimizedDataUrl(file);
  };

  const generateStandCoverFromSource = async ({ imageDataUrl, imageUrl, referenceImages = [] }) => {
    setIsGeneratingStand(true);
    try {
      const response = await fetch('/api/generate-stand-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl,
          imageUrl,
          referenceImages,
          category,
          productName,
          laceTypes,
          lengths
        })
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload?.imageDataUrl) {
        throw new Error(payload?.message || 'Could not generate black-stand studio image.');
      }

      return await persistGeneratedDataUrl(payload.imageDataUrl);
    } finally {
      setIsGeneratingStand(false);
    }
  };

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter(file => file.type.startsWith('image/'));
    if (files.length === 0) {
      setMessage('Please choose image files.');
      return;
    }

    setIsUploading(true);
    setMessage('');
    try {
      const uploaded = [];
      const uploadedWithPreview = [];
      const referenceDataUrls = [];

      let failedCount = 0;
      let lastUploadError = '';

      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        try {
          const optimizedDataUrl = await fileToOptimizedDataUrl(file);
          if (autoStandCover && referenceDataUrls.length < 4) {
            referenceDataUrls.push(optimizedDataUrl);
          }
          if (isSupabaseConfigured) {
            const result = await uploadProductImages([file]);
            if (result.data?.length) {
              uploaded.push(result.data[0]);
              uploadedWithPreview.push({ url: result.data[0], dataUrl: optimizedDataUrl });
              continue;
            }
            failedCount += 1;
            lastUploadError = result.error?.message || 'Cloud image upload failed.';
            continue;
          }
          uploaded.push(optimizedDataUrl);
          uploadedWithPreview.push({ url: optimizedDataUrl, dataUrl: optimizedDataUrl });
        } catch (err) {
          failedCount += 1;
          lastUploadError = err?.message || 'Image upload failed.';
        }
      }

      if (uploaded.length === 0) {
        setMessage(lastUploadError || 'Images failed to upload to cloud storage. Please try again.');
        return;
      }

      // Run Gemini Vision auto-framing in parallel for uploaded real photos (never touches stick covers)
      if (onChangePositions && uploadedWithPreview.length > 0) {
        const detected = await Promise.all(
          uploadedWithPreview.map(async ({ url, dataUrl }) => ({
            url,
            pos: await detectFocusForImage({ imageDataUrl: dataUrl })
          }))
        );
        const nextPositions = { ...(imagePositions || {}) };
        let anyDetected = false;
        detected.forEach(({ url, pos }) => {
          if (pos) {
            nextPositions[url] = pos;
            anyDetected = true;
          }
        });
        if (anyDetected) {
          updatePositions(nextPositions);
        }
      }

      let nextImages = [...currentImages, ...uploaded];

      if (autoStandCover && referenceDataUrls.length > 0) {
        try {
          const standCoverUrl = await generateStandCoverFromSource({
            imageDataUrl: referenceDataUrls[0],
            referenceImages: referenceDataUrls.slice(1)
          });
          nextImages = [standCoverUrl, ...nextImages];
          const coverLabel = isAccessory ? 'Studio plinth Cover' : 'Black-stand Cover';
          setMessage(
            failedCount > 0
              ? `${coverLabel} ready (${failedCount} image failed). Compare with your real photo(s) or click ★ on a real photo.`
              : referenceDataUrls.length > 1
                ? `${coverLabel} generated from ${referenceDataUrls.length} angles. Compare details with your real photos below.`
                : `${coverLabel} generated. Compare with your real photo below, or click ★ on your real photo to use it as Cover.`
          );
        } catch (err) {
          setMessage(err?.message || 'Uploaded images added (studio cover conversion skipped).');
        }
      } else if (failedCount > 0) {
        setMessage(`${uploaded.length} uploaded; ${failedCount} failed (${lastUploadError || 'try again'}).`);
      }

      updateImages(nextImages);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConvertTileToStand = async (src) => {
    if (isUploading || isGeneratingStand) return;
    setMessage('');
    try {
      const isDataUrl = src.startsWith('data:');
      const otherAngles = currentImages.filter(img => img && img !== src).slice(0, 3);
      const standCoverUrl = await generateStandCoverFromSource({
        ...(isDataUrl ? { imageDataUrl: src } : { imageUrl: src }),
        referenceImages: otherAngles
      });
      updateImages([standCoverUrl, ...currentImages]);
      const coverLabel = isAccessory ? 'Studio plinth Cover' : 'Black-stand studio Cover';
      setMessage(
        otherAngles.length > 0
          ? `${coverLabel} generated using ${otherAngles.length + 1} angles. Verify label/details against your real photo.`
          : `${coverLabel} generated and placed first. Verify label/details against your real photo.`
      );
    } catch (err) {
      setMessage(err?.message || 'Could not convert this image to a studio cover.');
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    handleFiles(event.dataTransfer.files);
  };

  const handleAddUrl = () => {
    const url = urlInput.trim();
    if (!url) return;
    updateImages([...currentImages, url]);
    setUrlInput('');
  };

  const busy = isUploading || isGeneratingStand;

  useEffect(() => {
    if (onBusyChange) onBusyChange(busy);
  }, [busy, onBusyChange]);

  useEffect(() => {
    return () => {
      if (onBusyChange) onBusyChange(false);
    };
  }, [onBusyChange]);

  return (
    <div className="product-image-picker">
      <div className="product-picker-header-row">
        <label className="product-picker-label">Product Images <span>(select multiple)</span></label>
        <label className="product-stand-toggle">
          <input
            type="checkbox"
            checked={autoStandCover}
            onChange={(e) => setAutoStandCover(e.target.checked)}
            disabled={busy}
          />
          <span>{isAccessory ? 'Auto-create studio Cover' : 'Auto-create black-stand Cover'}</span>
        </label>
      </div>

      <div
        className={`product-image-dropzone ${isDragging ? 'is-dragging' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !busy && fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' && !busy) fileInputRef.current?.click(); }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => handleFiles(e.target.files)}
        />
        {busy ? <LoaderCircle size={22} className="spin-icon" /> : <ImagePlus size={22} />}
        <strong>
          {isGeneratingStand
            ? (isAccessory ? 'Generating studio plinth Cover...' : 'Generating black-stand studio Cover...')
            : isUploading
              ? 'Uploading images...'
              : 'Drop images here or click to browse'}
        </strong>
        <small>
          {autoStandCover
            ? (isAccessory
                ? 'Matte-black plinth studio shot becomes Cover (#1) · uploaded image(s) follow'
                : 'Black-stand studio shot becomes Cover (#1) · uploaded image(s) follow')
            : 'JPG, PNG or WebP · choose several at once · first image is the cover'}
        </small>
      </div>

      {message && <p className="product-picker-message">{message}</p>}

      {currentImages.length > 0 && (
        <div className="product-image-grid">
          {currentImages.map((src, index) => (
            <div key={`${src.slice(0, 40)}-${index}`} className={`product-image-tile ${index === 0 ? 'is-cover' : ''}`}>
              <img
                src={src}
                alt={`Product image ${index + 1}`}
                style={imagePositions?.[src] ? { objectPosition: imagePositions[src] } : undefined}
              />
              {index === 0 && <span className="product-image-cover-chip"><Star size={9} /> Cover</span>}
              <div className="product-image-tile-actions">
                {index !== 0 && (
                  <button type="button" onClick={() => {
                    const next = [...currentImages];
                    const [picked] = next.splice(index, 1);
                    updateImages([picked, ...next]);
                  }}>Set cover</button>
                )}
                {onChangePositions && (
                  <button
                    type="button"
                    title="Cycle vertical framing (Top / Mid / Low / End)"
                    onClick={() => cycleTilePosition(src)}
                  >
                    ↕ {getPositionLabel(imagePositions?.[src])}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  title={isAccessory ? 'Generate matte-black plinth studio Cover from this image' : 'Generate black-stand studio Cover from this image'}
                  onClick={() => handleConvertTileToStand(src)}
                >
                  <Wand2 size={10} /> {isAccessory ? 'Studio' : 'Stand'}
                </button>
                <button type="button" aria-label="Remove image" onClick={() => updateImages(currentImages.filter((_, i) => i !== index))}>
                  <X size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="product-image-url-row">
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="Paste image URL (optional)"
        />
        <button type="button" onClick={handleAddUrl}>Add URL</button>
      </div>
    </div>
  );
}

