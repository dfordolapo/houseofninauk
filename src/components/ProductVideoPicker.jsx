import React, { useEffect, useRef, useState } from 'react';
import { Video, X, LoaderCircle } from 'lucide-react';
import { uploadProductVideo, isSupabaseConfigured } from '../lib/supabase';
import {
  isWebpMedia,
  DIRECT_VIDEO_PASSTHROUGH_BYTES,
  MAX_PRODUCT_VIDEO_DURATION_SEC
} from '../lib/webpMedia';

export default function ProductVideoPicker({ video = '', onChange, onBusyChange }) {
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (onBusyChange) onBusyChange(isUploading);
  }, [isUploading, onBusyChange]);

  useEffect(() => {
    return () => {
      if (onBusyChange) onBusyChange(false);
    };
  }, [onBusyChange]);

  const handleVideoFile = async (file) => {
    if (!file || !file.type.startsWith('video/')) {
      setMessage('Please choose an MP4, MOV, or WebM video file.');
      return;
    }

    if (!isSupabaseConfigured && file.size > 15 * 1024 * 1024) {
      setMessage('Please choose a video under 15MB.');
      return;
    }

    if (isSupabaseConfigured && file.size > 50 * 1024 * 1024) {
      setMessage('Please choose a video under 50MB.');
      return;
    }

    const isDirectFastPath =
      (file.type === 'video/mp4' || file.type === 'video/webm' || /\.(mp4|webm)$/i.test(file.name || '')) &&
      file.size <= DIRECT_VIDEO_PASSTHROUGH_BYTES;

    setIsUploading(true);
    setMessage(isDirectFastPath ? 'Uploading video...' : 'Optimizing & uploading large video...');
    try {
      const result = await uploadProductVideo(file);
      if (result.data) {
        if (onChange) onChange(result.data);
        setMessage(
          isWebpMedia(result.data)
            ? 'Quick View WebP video attached.'
            : /\.webm(\?|#|$)/i.test(result.data)
              ? 'Quick View WebM video attached.'
              : 'Quick View video attached.'
        );
      } else {
        setMessage(result.error?.message || 'Could not upload video. Try an MP4 clip up to 60 seconds.');
      }
    } catch (err) {
      setMessage(err?.message || 'Could not upload video. Try an MP4 clip up to 60 seconds.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="product-admin-field">
      <label>
        Quick View Video <span>(optional, up to {MAX_PRODUCT_VIDEO_DURATION_SEC}s: Quick View button only shows if a video is added)</span>
      </label>

      <div className="product-image-url-row" style={{ marginTop: 0 }}>
        <input
          ref={fileInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/*"
          hidden
          onChange={(e) => handleVideoFile(e.target.files?.[0])}
        />
        <button
          type="button"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}
        >
          {isUploading ? <LoaderCircle size={13} className="spin-icon" /> : <Video size={13} />}
          {isUploading ? 'Uploading...' : 'Upload Video'}
        </button>
        <input
          type="text"
          value={video || ''}
          onChange={(e) => onChange && onChange(e.target.value)}
          placeholder="Paste video URL (MP4/WebM, optional)"
        />
        {video && (
          <button
            type="button"
            aria-label="Remove video"
            onClick={() => {
              if (onChange) onChange('');
              setMessage('');
            }}
          >
            <X size={13} />
          </button>
        )}
      </div>

      {message && <p className="product-picker-message">{message}</p>}

      {video && (
        <div style={{ marginTop: '8px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--color-border)', maxWidth: '220px' }}>
          {isWebpMedia(video) ? (
            <img
              src={video}
              alt="Quick View WebP preview"
              style={{ width: '100%', display: 'block', maxHeight: '160px', objectFit: 'cover', background: '#16110F' }}
            />
          ) : (
            <video
              src={video}
              controls
              muted
              playsInline
              preload="metadata"
              style={{ width: '100%', display: 'block', maxHeight: '160px', background: '#16110F' }}
            />
          )}
        </div>
      )}
    </div>
  );
}

