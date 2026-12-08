import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, X, Star, LoaderCircle, Wand2 } from 'lucide-react';
import { uploadProductImages, fileToOptimizedDataUrl, isSupabaseConfigured } from '../lib/supabase';

async function dataUrlToFile(dataUrl, filename = 'stand-cover.webp') {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const ext = blob.type?.includes('png') ? 'png' : blob.type?.includes('jpeg') ? 'jpg' : 'webp';
  return new File([blob], filename.replace(/\.\w+$/, `.${ext}`), { type: blob.type || 'image/webp' });
}

export default function ProductImagePicker({
  images = [],
  onChange,
  onBusyChange,
  category = 'Wigs',
  productName = '',
  laceTypes = '',
  lengths = ''
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isGeneratingStand, setIsGeneratingStand] = useState(false);
  const [autoStandCover, setAutoStandCover] = useState(true);
  const [message, setMessage] = useState('');
  const [urlInput, setUrlInput] = useState('');

  const currentImages = Array.isArray(images) ? images.filter(Boolean) : [];

  const updateImages = (next) => {
    if (onChange) onChange(next);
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
      const referenceDataUrls = [];

      let failedCount = 0;
      let lastUploadError = '';

      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        try {
          let optimizedDataUrl = null;
          if (autoStandCover && referenceDataUrls.length < 4) {
            optimizedDataUrl = await fileToOptimizedDataUrl(file);
            referenceDataUrls.push(optimizedDataUrl);
          }
          if (isSupabaseConfigured) {
            const result = await uploadProductImages([file]);
            if (result.data?.length) {
              uploaded.push(result.data[0]);
              continue;
            }
            failedCount += 1;
            lastUploadError = result.error?.message || 'Cloud image upload failed.';
            continue;
          }
          uploaded.push(optimizedDataUrl || await fileToOptimizedDataUrl(file));
        } catch (err) {
          failedCount += 1;
          lastUploadError = err?.message || 'Image upload failed.';
        }
      }

      if (uploaded.length === 0) {
        setMessage(lastUploadError || 'Images failed to upload to cloud storage. Please try again.');
        return;
      }

      let nextImages = [...currentImages, ...uploaded];

      if (autoStandCover && referenceDataUrls.length > 0) {
        try {
          const standCoverUrl = await generateStandCoverFromSource({
            imageDataUrl: referenceDataUrls[0],
            referenceImages: referenceDataUrls.slice(1)
          });
          nextImages = [standCoverUrl, ...nextImages];
          setMessage(
            failedCount > 0
              ? `Black-stand Cover ready (${failedCount} image failed). Compare with your real photo(s) or click ★ on a real photo.`
              : referenceDataUrls.length > 1
                ? `Black-stand Cover generated from ${referenceDataUrls.length} angles. Compare fullness/closure with your real photos below.`
                : 'Black-stand Cover generated. Compare with your real photo below, or click ★ on your real photo to use it as Cover.'
          );
        } catch (err) {
          setMessage(err?.message || 'Uploaded images added (black-stand conversion skipped).');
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
      setMessage(
        otherAngles.length > 0
          ? `Black-stand studio Cover generated using ${otherAngles.length + 1} angles.`
          : 'Black-stand studio Cover generated and placed first.'
      );
    } catch (err) {
      setMessage(err?.message || 'Could not convert this image to a black-stand cover.');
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
          <span>Auto-create black-stand Cover</span>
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
            ? 'Generating black-stand studio Cover...'
            : isUploading
              ? 'Uploading images...'
              : 'Drop images here or click to browse'}
        </strong>
        <small>
          {autoStandCover
            ? 'Black-stand studio shot becomes Cover (#1) · uploaded image(s) follow'
            : 'JPG, PNG or WebP · choose several at once · first image is the cover'}
        </small>
      </div>

      {message && <p className="product-picker-message">{message}</p>}

      {currentImages.length > 0 && (
        <div className="product-image-grid">
          {currentImages.map((src, index) => (
            <div key={`${src.slice(0, 40)}-${index}`} className={`product-image-tile ${index === 0 ? 'is-cover' : ''}`}>
              <img src={src} alt={`Product image ${index + 1}`} />
              {index === 0 && <span className="product-image-cover-chip"><Star size={9} /> Cover</span>}
              <div className="product-image-tile-actions">
                {index !== 0 && (
                  <button type="button" onClick={() => {
                    const next = [...currentImages];
                    const [picked] = next.splice(index, 1);
                    updateImages([picked, ...next]);
                  }}>Set cover</button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  title="Generate black-stand studio Cover from this image"
                  onClick={() => handleConvertTileToStand(src)}
                >
                  <Wand2 size={10} /> Stand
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

