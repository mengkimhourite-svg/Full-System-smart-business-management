import React, { useState, useRef } from 'react';
import Icon from './Icon.jsx';

const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE_MB = 5;

export default function ProfileAvatar({ 
  src, 
  name = '', 
  size = 120, 
  onUpload, 
  onRemove,
  disabled = false 
}) {
  const [preview, setPreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const initial = name.charAt(0).toUpperCase() || 'U';

  const validateFile = (file) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Please upload JPG, PNG, or WEBP');
      return false;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`Image must be less than ${MAX_SIZE_MB}MB`);
      return false;
    }
    setError(null);
    return true;
  };

  const handleFile = (file) => {
    if (!file || !validateFile(file)) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    onUpload?.(file);
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleRemove = () => {
    setPreview(null);
    setError(null);
    onRemove?.();
  };

  const currentSrc = preview || src;

  return (
    <div className="profile-avatar-section">
      <div
        className={`profile-avatar-wrapper ${isDragging ? 'profile-avatar-wrapper--dragging' : ''}`}
        style={{ width: size, height: size }}
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        {currentSrc ? (
          <img src={currentSrc} alt={name} className="profile-avatar-img" />
        ) : (
          <div className="profile-avatar-initial" style={{ width: size, height: size }}>
            <span style={{ fontSize: size * 0.4 }}>{initial}</span>
          </div>
        )}

        {!disabled && (
          <div 
            className="profile-avatar-overlay"
            onClick={() => inputRef.current?.click()}
          >
            <Icon name="upload" size={24} />
            <span>Change Photo</span>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          onChange={handleInputChange}
          className="profile-avatar-input"
        />
      </div>

      <div className="profile-avatar-actions">
        <button 
          type="button" 
          className="profile-avatar-btn profile-avatar-btn--upload"
          onClick={() => inputRef.current?.click()}
        >
          <Icon name="upload" size={14} />
          <span>Upload Photo</span>
        </button>
        {currentSrc && (
          <button 
            type="button" 
            className="profile-avatar-btn profile-avatar-btn--remove"
            onClick={handleRemove}
          >
            <Icon name="delete" size={14} />
            <span>Remove Photo</span>
          </button>
        )}
      </div>

      {error && (
        <div className="profile-avatar-error">
          <Icon name="alert" size={14} />
          <span>{error}</span>
        </div>
      )}

      <div className="profile-avatar-hint">
        JPG, PNG, or WEBP. Max {MAX_SIZE_MB}MB.
      </div>
    </div>
  );
}
