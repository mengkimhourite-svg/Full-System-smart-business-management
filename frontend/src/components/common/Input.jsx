import React, { useId } from 'react';

export default function Input({
  label,
  placeholder,
  helperText,
  error,
  required = false,
  disabled = false,
  id,
  type = 'text',
  className = '',
  ...rest
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const helperId = helperText ? `${inputId}-helper` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [helperId, errorId].filter(Boolean).join(' ') || undefined;

  const classes = ['field', error ? 'field-error' : '', className].filter(Boolean).join(' ');

  return (
    <div className={classes}>
      {label && (
        <label htmlFor={inputId} className="field-label">
          {label}
          {required && (
            <span className="field-required" aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </label>
      )}
      <input
        id={inputId}
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className="form-control"
        {...rest}
      />
      {helperText && !error && (
        <p id={helperId} className="field-helper">
          {helperText}
        </p>
      )}
      {error && (
        <p id={errorId} className="field-error-text">
          {error}
        </p>
      )}
    </div>
  );
}
