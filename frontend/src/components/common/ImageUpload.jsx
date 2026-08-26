import React, { useRef, useState, useEffect } from 'react';
import Icon from './Icon.jsx';

const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE_MB = 5;

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i ? 1 : 0)} ${units[i]}`;
}

export default function ImageUpload({
  value = null,
  currentImage = null,
  onChange,
  size = 'lg',
  disabled = false,
}) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (value && value instanceof File) {
      const url = URL.createObjectURL(value);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    } else if (typeof value === 'string') {
      setPreview(value);
    } else if (currentImage) {
      setPreview(currentImage);
    } else {
      setPreview(null);
    }
  }, [value, currentImage]);

  const validateFile = (file) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Please upload JPG, JPEG, PNG, or WEBP');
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
    onChange?.(file);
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

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleRemove = (e) => {
    e.stopPropagation();
    setPreview(null);
    setError(null);
    onChange?.(null);
  };

  const handleClick = () => {
    if (!disabled) inputRef.current?.click();
  };

  const sizeClasses = {
    sm: 'image-upload--sm',
    md: 'image-upload--md',
    lg: 'image-upload--lg',
  };

  return (
    <div className="image-upload-wrapper">
      <div
        className={`
          image-upload ${sizeClasses[size] || sizeClasses.lg}
          ${isDragging ? 'image-upload--dragging' : ''}
          ${preview ? 'image-upload--has-preview' : ''}
          ${disabled ? 'image-upload--disabled' : ''}
          ${error ? 'image-upload--error' : ''}
        `}
        onClick={handleClick}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleClick();
          }
        }}
      >
        {preview ? (
          <div className="image-upload-preview">
            <img src={preview} alt="Product preview" />
            {!disabled && (
              <button
                type="button"
                className="image-upload-remove"
                onClick={handleRemove}
                aria-label="Remove image"
              >
                <Icon name="close" size={14} />
              </button>
            )}
            <div className="image-upload-overlay">
              <Icon name="upload" size={20} />
              <span>Change</span>
            </div>
          </div>
        ) : (
          <div className="image-upload-placeholder">
            <div className="image-upload-icon">
              <Icon name="upload" size={24} />
            </div>
            <div className="image-upload-text">
              <span className="image-upload-primary">Click to upload</span>
              <span className="image-upload-secondary">or drag and drop</span>
            </div>
            <div className="image-upload-hint">
              JPG, JPEG, PNG, WEBP (max {MAX_SIZE_MB}MB)
            </div>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          onChange={handleInputChange}
          className="image-upload-input"
          disabled={disabled}
        />
      </div>

      {error && (
        <div className="image-upload-error">
          <Icon name="alert" size={14} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

export function ProductImage({ src, alt, size = 48, className = '' }) {
  const [imgError, setImgError] = useState(false);

  if (!src || imgError) {
    return (
      <div
        className={`product-image-placeholder ${className}`}
        style={{ width: size, height: size }}
      >
        <Icon name="products" size={size * 0.4} />
      </div>
    );
  }

  return (
    <div
      className={`product-image-container ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src={src}
        alt={alt || 'Product'}
        className="product-image"
        onError={() => setImgError(true)}
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}
