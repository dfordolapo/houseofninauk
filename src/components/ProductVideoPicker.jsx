import React, { useRef, useState } from 'react';
import { Video, X, LoaderCircle } from 'lucide-react';
import { uploadProductVideo, isSupabaseConfigured } from '../lib/supabase';

export default function ProductVideoPicker({ video = '', onChange }) {
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [message, setMessage] = useState('');

  const handleVideoFile = async (file) => {
    if (!file || !file.type.startsWith('video/')) {
      setMessage('Please choose an MP4 or WebM video file.');
      return;
    }

    if (!isSupabaseConfigured && file.size > 4 * 1024 * 1024) {
      setMessage('Local storage supports videos up to 4MB (or paste a video URL, or connect Supabase Storage).');
      return;
    }

    setIsUploading(true);
    setMessage('');
    try {
      const result = await uploadProductVideo(file);
      if (result.data) {
        if (onChange) onChange(result.data);
        setMessage('Quick View video attached.');
      } else {
        setMessage(result.error?.message || 'Could not upload video.');
      }
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="product-admin-field">
      <label>
        Quick View Video <span>(optional — Quick View button only shows if a video is added)</span>
      </label>

      <div className="product-image-url-row" style={{ marginTop: 0 }}>
        <input
          ref={fileInputRef}
          type="file"
          accept="video/mp4,video/webm,video/*"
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
          placeholder="Or paste MP4 / WebM video URL"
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
          <video
            src={video}
            controls
            muted
            playsInline
            style={{ width: '100%', display: 'block', maxHeight: '160px', background: '#16110F' }}
          />
        </div>
      )}
    </div>
  );
}
