import React, { useId } from 'react';

export default function Select({
  label,
  options = [],
  placeholder,
  error,
  required = false,
  disabled = false,
  id,
  className = '',
  ...rest
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = error ? `${selectId}-error` : undefined;
  const describedBy = error ? errorId : rest['aria-describedby'];

  const normalized = options.map((o) =>
    typeof o === 'string' ? { value: o, label: o } : o
  );

  const classes = ['field', 'select-field', error ? 'field-error' : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes}>
      {label && (
        <label htmlFor={selectId} className="field-label">
          {label}
          {required && (
            <span className="field-required" aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </label>
      )}
      <div className="select-wrap">
        <select
          id={selectId}
          disabled={disabled}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className="form-control"
          {...rest}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {normalized.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p id={errorId} className="field-error-text">
          {error}
        </p>
      )}
    </div>
  );
}
