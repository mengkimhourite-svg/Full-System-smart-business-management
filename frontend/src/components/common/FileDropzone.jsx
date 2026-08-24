import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from './Icon.jsx';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i ? 1 : 0)} ${units[i]}`;
}

let uid = 0;

/**
 * Reusable drag & drop file upload zone.
 *
 * - Click-to-browse fallback (hidden <input type="file">).
 * - Per-file preview (image thumbnails), name, size, progress, success/error.
 * - No backend required: progress is simulated locally so the component works
 *   without a real upload endpoint. Pass `onUpload(file) => Promise` to use a
 *   real API; resolve = success, reject = error.
 *
 * Keeps the existing form flow intact: files are managed internally and an
 * optional `onChange(files)` callback fires when the selection changes.
 */
export default function FileDropzone({
  accept = 'image/*',
  multiple = false,
  maxSizeMB = 10,
  onUpload,
  onChange,
  hint = 'Drag & drop files here, or click to browse',
}) {
  const { t } = useTranslation();
  const [files, setFiles] = useState([]);
  const [dragover, setDragover] = useState(false);
  const inputRef = useRef(null);

  const update = (next) => {
    setFiles(next);
    onChange?.(next.map((f) => f.file));
  };

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList);
    const next = multiple ? [...files] : [];
    incoming.forEach((file) => {
      const id = `f${++uid}`;
      const isImage = file.type.startsWith('image/');
      const entry = {
        id,
        file,
        name: file.name,
        size: file.size,
        preview: isImage ? URL.createObjectURL(file) : null,
        progress: 0,
        status: 'uploading',
        error: null,
      };
      const tooBig = file.size > maxSizeMB * 1024 * 1024;
      const wrongType = accept !== '*' && !file.type.match(accept.replace('*', '.*'));
      if (tooBig || wrongType) {
        entry.status = 'error';
        entry.error = tooBig ? `Over ${maxSizeMB}MB` : 'Unsupported type';
        next.push(entry);
        return;
      }
      next.push(entry);
      runUpload(entry, next);
    });
    if (!multiple && next.length > 1) {
      // keep only the most recent valid entry
      const last = next.filter((f) => f.status !== 'error').slice(-1);
      const cleaned = next.filter((f) => f.id === last[0]?.id);
      update(cleaned);
    } else {
      update(next);
    }
  };

  const runUpload = (entry, snapshot) => {
    const finish = (status, error) => {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === entry.id ? { ...f, status, error, progress: status === 'success' ? 100 : f.progress } : f
        )
      );
      onChange?.(snapshot.map((f) => f.file));
    };
    if (onUpload) {
      onUpload(entry.file).then(() => finish('success')).catch((e) => finish('error', e?.message || 'Upload failed'));
      return;
    }
    // Simulated progress when no real endpoint is provided.
    let p = 0;
    const timer = setInterval(() => {
      p += 12 + Math.random() * 18;
      if (p >= 100) {
        clearInterval(timer);
        p = 100;
        setFiles((prev) => prev.map((f) => (f.id === entry.id ? { ...f, progress: 100 } : f)));
        finish('success');
      } else {
        setFiles((prev) => prev.map((f) => (f.id === entry.id ? { ...f, progress: Math.round(p) } : f)));
      }
    }, 180);
  };

  const removeFile = (id) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.preview) URL.revokeObjectURL(target.preview);
      const next = prev.filter((f) => f.id !== id);
      onChange?.(next.map((f) => f.file));
      return next;
    });
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragover(false);
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
  };

  return (
    <div>
      <div
        className={`dropzone${dragover ? ' is-dragover' : ''}`}
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragover(true);
        }}
        onDragLeave={() => setDragover(false)}
        onDrop={onDrop}
      >
        <span className="dropzone-icon">
          <Icon name="upload" size={28} />
        </span>
        <span>{hint}</span>
        <span className="dropzone-hint">
          {accept !== '*' ? `Accepted: ${accept}` : 'Any file type'} · up to {maxSizeMB}MB
        </span>
        <input
          ref={inputRef}
          className="dropzone-input"
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            if (e.target.files?.length) addFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {files.length > 0 && (
        <div className="dropzone-files">
          {files.map((f) => (
            <div className="dropzone-file" key={f.id}>
              <span className="dropzone-preview">
                {f.preview ? (
                  <img
                    src={f.preview}
                    alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                  />
                ) : (
                  <Icon name="products" size={20} />
                )}
              </span>
              <div className="dropzone-file-body">
                <div className="dropzone-file-name">{f.name}</div>
                <div className="dropzone-file-meta">
                  <span>{formatBytes(f.size)}</span>
                  {f.status === 'success' && (
                    <span className="dropzone-status is-success">
                      <Icon name="check" size={14} /> {t('common.done')}
                    </span>
                  )}
                  {f.status === 'error' && (
                    <span className="dropzone-status is-error">
                      <Icon name="alert" size={14} /> {f.error}
                    </span>
                  )}
                  {f.status === 'uploading' && <span>Uploading…</span>}
                </div>
                {f.status === 'uploading' && (
                  <div className="dropzone-progress">
                    <div className="dropzone-progress-bar" style={{ width: `${f.progress}%` }} />
                  </div>
                )}
                {f.status === 'success' && (
                  <div className="dropzone-progress">
                    <div className="dropzone-progress-bar is-success" style={{ width: '100%' }} />
                  </div>
                )}
                {f.status === 'error' && (
                  <div className="dropzone-progress">
                    <div className="dropzone-progress-bar is-error" style={{ width: '100%' }} />
                  </div>
                )}
              </div>
              <button
                type="button"
                className="dropzone-file-remove"
                aria-label={`${t('common.remove')} ${f.name}`}
                onClick={() => removeFile(f.id)}
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
