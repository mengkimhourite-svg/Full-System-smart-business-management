import React, { useState } from 'react';
import Input from './Input.jsx';
import Button from './Button.jsx';
import Icon from './Icon.jsx';
import { validateRequired, validateMinLength } from '../../utils/validation.js';

const getPasswordStrength = (password) => {
  if (!password) return { score: 0, label: '', color: '' };
  
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  if (score <= 2) return { score, label: 'Weak', color: 'var(--color-danger)' };
  if (score <= 3) return { score, label: 'Fair', color: 'var(--color-warning)' };
  if (score <= 4) return { score, label: 'Good', color: 'var(--color-info)' };
  return { score, label: 'Strong', color: 'var(--color-success)' };
};

export default function ChangePassword({ onSubmit }) {
  const [values, setValues] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const strength = getPasswordStrength(values.newPassword);

  const setField = (key, val) => {
    setValues((v) => ({ ...v, [key]: val }));
    setErrors((e) => ({ ...e, [key]: null }));
    setSuccess(false);
  };

  const validate = () => {
    const e = {};
    e.currentPassword = validateRequired(values.currentPassword, 'Current password');
    e.newPassword = validateRequired(values.newPassword, 'New password') || validateMinLength(values.newPassword, 8, 'New password');
    e.confirmPassword = values.newPassword !== values.confirmPassword ? 'Passwords do not match' : null;
    return Object.fromEntries(Object.entries(e).filter(([, v]) => v));
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;

    setSubmitting(true);
    try {
      await onSubmit?.({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      setValues({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setErrors({ submit: err.message || 'Failed to change password' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="profile-form" onSubmit={handleSubmit}>
      {success && (
        <div className="profile-form-success">
          <Icon name="check" size={16} />
          <span>Password changed successfully!</span>
        </div>
      )}

      {errors.submit && (
        <div className="profile-form-error">
          <Icon name="alert" size={16} />
          <span>{errors.submit}</span>
        </div>
      )}

      <div className="profile-form-grid">
        <div className="profile-form-field">
          <label className="profile-form-label">Current Password</label>
          <div className="profile-password-input">
            <input
              type={showCurrent ? 'text' : 'password'}
              value={values.currentPassword}
              onChange={(e) => setField('currentPassword', e.target.value)}
              className={`profile-form-input ${errors.currentPassword ? 'profile-form-input--error' : ''}`}
              placeholder="Enter current password"
            />
            <button
              type="button"
              className="profile-password-toggle"
              onClick={() => setShowCurrent(!showCurrent)}
              tabIndex={-1}
            >
              <Icon name={showCurrent ? 'eye-off' : 'eye'} size={16} />
            </button>
          </div>
          {errors.currentPassword && <span className="profile-form-error-text">{errors.currentPassword}</span>}
        </div>

        <div className="profile-form-field">
          <label className="profile-form-label">New Password</label>
          <div className="profile-password-input">
            <input
              type={showNew ? 'text' : 'password'}
              value={values.newPassword}
              onChange={(e) => setField('newPassword', e.target.value)}
              className={`profile-form-input ${errors.newPassword ? 'profile-form-input--error' : ''}`}
              placeholder="Enter new password"
            />
            <button
              type="button"
              className="profile-password-toggle"
              onClick={() => setShowNew(!showNew)}
              tabIndex={-1}
            >
              <Icon name={showNew ? 'eye-off' : 'eye'} size={16} />
            </button>
          </div>
          {errors.newPassword && <span className="profile-form-error-text">{errors.newPassword}</span>}
          
          {values.newPassword && (
            <div className="password-strength">
              <div className="password-strength-bar">
                <div 
                  className="password-strength-fill"
                  style={{ 
                    width: `${(strength.score / 5) * 100}%`,
                    backgroundColor: strength.color
                  }}
                />
              </div>
              <span className="password-strength-label" style={{ color: strength.color }}>
                {strength.label}
              </span>
            </div>
          )}
        </div>

        <div className="profile-form-field">
          <label className="profile-form-label">Confirm New Password</label>
          <div className="profile-password-input">
            <input
              type={showConfirm ? 'text' : 'password'}
              value={values.confirmPassword}
              onChange={(e) => setField('confirmPassword', e.target.value)}
              className={`profile-form-input ${errors.confirmPassword ? 'profile-form-input--error' : ''}`}
              placeholder="Confirm new password"
            />
            <button
              type="button"
              className="profile-password-toggle"
              onClick={() => setShowConfirm(!showConfirm)}
              tabIndex={-1}
            >
              <Icon name={showConfirm ? 'eye-off' : 'eye'} size={16} />
            </button>
          </div>
          {errors.confirmPassword && <span className="profile-form-error-text">{errors.confirmPassword}</span>}
        </div>
      </div>

      <div className="profile-form-actions">
        <Button type="submit" loading={submitting}>
          Change Password
        </Button>
      </div>
    </form>
  );
}
