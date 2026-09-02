import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import ProfileAvatar from '../components/common/ProfileAvatar.jsx';
import Button from '../components/common/Button.jsx';
import Badge from '../components/common/Badge.jsx';
import Icon from '../components/common/Icon.jsx';
import ConfirmModal from '../components/business/ConfirmModal.jsx';
import { normalizePhone, handlePhoneInput } from '../utils/format.js';

const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
};

const PERMISSION_GROUPS = {
  'Users': ['manage_users', 'view_users', 'manage_roles', 'view_roles'],
  'Products': ['manage_products', 'view_products', 'manage_categories', 'view_categories'],
  'Sales': ['manage_sales', 'view_sales', 'manage_orders', 'view_orders'],
  'Inventory': ['manage_inventory', 'view_inventory', 'manage_suppliers', 'view_suppliers'],
  'Reports': ['view_reports', 'export_reports', 'manage_reports'],
  'Settings': ['manage_settings', 'view_settings', 'manage_branches', 'view_branches'],
};

const formatDateTime = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

function SkeletonBlock({ className }) {
  return <div className={`skeleton-block ${className || ''}`} />;
}

export default function Profile() {
  const { user, loading: authLoading, logout, updateProfile, changePassword, uploadAvatar, removeAvatar, refreshUser } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  
  // Form states
  const [isEditing, setIsEditing] = useState(false);
  const [formValues, setFormValues] = useState({
    name: '',
    username: '',
    phone: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [formSuccess, setFormSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Password states
  const [passwordValues, setPasswordValues] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);

  // Avatar state
  const [avatarFile, setAvatarFile] = useState(null);

  // Initialize form values when user data loads
  useEffect(() => {
    if (user) {
      setFormValues({
        name: user.name || '',
        username: user.username || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  // Track if form has changes
  const isDirty = useMemo(() => {
    if (!user) return false;
    return (
      formValues.name !== (user.name || '') ||
      formValues.username !== (user.username || '') ||
      formValues.phone !== (user.phone || '') ||
      avatarFile !== null
    );
  }, [formValues, user, avatarFile]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      /* cleared regardless */
    }
    navigate('/login', { replace: true });
  };

  const handleEdit = () => {
    setFormValues({
      name: user?.name || '',
      username: user?.username || '',
      phone: user?.phone || '',
    });
    setIsEditing(true);
    setFormSuccess(false);
    setFormErrors({});
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormErrors({});
    setFormSuccess(false);
    setFormValues({
      name: user?.name || '',
      username: user?.username || '',
      phone: user?.phone || '',
    });
    setAvatarFile(null);
  };

  const handleSave = async () => {
    const errors = {};
    if (!formValues.name.trim()) errors.name = 'Full name is required';
    if (!formValues.username.trim()) errors.username = 'Username is required';
    
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      // Upload avatar first if changed
      if (avatarFile) {
        await uploadAvatar(avatarFile);
        setAvatarFile(null);
      }
      
      // Update profile fields
      await updateProfile({ ...formValues, phone: normalizePhone(formValues.phone) });
      await refreshUser();
      setFormSuccess(true);
      setIsEditing(false);
      setTimeout(() => setFormSuccess(false), 3000);
    } catch (err) {
      setFormErrors({ submit: err.message || 'Failed to update profile' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAvatarUpload = async (file) => {
    if (isEditing) {
      setAvatarFile(file);
    } else {
      try {
        await uploadAvatar(file);
        await refreshUser();
      } catch (err) {
        console.error('Failed to upload avatar:', err);
      }
    }
  };

  const handleAvatarRemove = async () => {
    if (isEditing) {
      setAvatarFile(null);
    } else {
      try {
        await removeAvatar();
        await refreshUser();
      } catch (err) {
        console.error('Failed to remove avatar:', err);
      }
    }
  };

  const handlePasswordChange = async () => {
    const errors = {};
    if (!passwordValues.currentPassword) errors.currentPassword = 'Current password is required';
    if (!passwordValues.newPassword) errors.newPassword = 'New password is required';
    else if (passwordValues.newPassword.length < 8) errors.newPassword = 'Password must be at least 8 characters';
    if (passwordValues.newPassword !== passwordValues.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(errors).length > 0) {
      setPasswordErrors(errors);
      return;
    }

    setPasswordSubmitting(true);
    try {
      await changePassword(passwordValues);
      setPasswordValues({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordSuccess(true);
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err) {
      setPasswordErrors({ submit: err.message || 'Failed to change password' });
    } finally {
      setPasswordSubmitting(false);
    }
  };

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

  const passwordStrength = getPasswordStrength(passwordValues.newPassword);

  const getUserPermissions = () => {
    const permissions = user?.role?.permissions || [];
    return permissions.map(p => typeof p === 'string' ? p : p.slug);
  };

  const groupedPermissions = {};
  const userPermissions = getUserPermissions();
  
  Object.entries(PERMISSION_GROUPS).forEach(([group, perms]) => {
    const matched = perms.filter(p => userPermissions.includes(p));
    if (matched.length > 0) {
      groupedPermissions[group] = matched;
    }
  });

  const avatarPreviewUrl = useMemo(() => {
    if (avatarFile) return URL.createObjectURL(avatarFile);
    return null;
  }, [avatarFile]);

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    };
  }, [avatarPreviewUrl]);

  const displayAvatar = avatarPreviewUrl || user?.avatar_url || user?.avatar;

  // Loading skeleton
  if (authLoading) {
    return (
      <div className="profile-page">
        <PageHeader title="Profile Settings" subtitle="Manage your account information and security settings." />
        <div className="profile-layout">
          <div className="profile-sidebar">
            <div className="profile-card profile-card--avatar">
              <SkeletonBlock className="skeleton-avatar" />
              <SkeletonBlock className="skeleton-text-lg" />
              <SkeletonBlock className="skeleton-text-sm" />
              <SkeletonBlock className="skeleton-badge" />
            </div>
          </div>
          <div className="profile-content">
            <div className="profile-tabs">
              <SkeletonBlock className="skeleton-tab" />
              <SkeletonBlock className="skeleton-tab" />
              <SkeletonBlock className="skeleton-tab" />
            </div>
            <div className="profile-card">
              <SkeletonBlock className="skeleton-text-lg" />
              <SkeletonBlock className="skeleton-text-sm" />
              <div className="profile-form-grid">
                <SkeletonBlock className="skeleton-input" />
                <SkeletonBlock className="skeleton-input" />
                <SkeletonBlock className="skeleton-input" />
                <SkeletonBlock className="skeleton-input" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <PageHeader 
        title="Profile Settings" 
        subtitle="Manage your account information and security settings."
      />

      <div className="profile-layout">
        {/* Left Sidebar - Profile Card */}
        <motion.div className="profile-sidebar" {...fadeIn}>
          <div className="profile-card profile-card--avatar">
            <ProfileAvatar
              src={displayAvatar}
              name={user?.name || 'User'}
              size={120}
              onUpload={handleAvatarUpload}
              onRemove={handleAvatarRemove}
            />
            
            <div className="profile-sidebar-info">
              <h2 className="profile-sidebar-name">{user?.name || 'User'}</h2>
              <p className="profile-sidebar-email">{user?.email || 'user@example.com'}</p>
              <Badge variant="primary" className="profile-sidebar-role">
                {user?.role?.name || 'Member'}
              </Badge>
            </div>

            <div className="profile-sidebar-meta">
              <div className="profile-meta-item">
                <Icon name="calendar" size={14} />
                <span>Joined {formatDateTime(user?.created_at)}</span>
              </div>
              <div className="profile-meta-item">
                <Icon name="clock" size={14} />
                <span>Last login {formatDateTime(user?.last_login_at)}</span>
              </div>
            </div>

            <Button 
              variant="danger" 
              leftIcon={<Icon name="logout" size={16} />}
              onClick={() => setShowLogoutModal(true)}
              className="profile-logout-btn"
            >
              Sign Out
            </Button>
          </div>
        </motion.div>

        {/* Right Content */}
        <motion.div className="profile-content" {...fadeIn} transition={{ ...fadeIn.transition, delay: 0.1 }}>
          {/* Tabs */}
          <div className="profile-tabs">
            <button
              className={`profile-tab ${activeTab === 'profile' ? 'profile-tab--active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              <Icon name="customers" size={16} />
              <span>Personal Information</span>
            </button>
            <button
              className={`profile-tab ${activeTab === 'security' ? 'profile-tab--active' : ''}`}
              onClick={() => setActiveTab('security')}
            >
              <Icon name="settings" size={16} />
              <span>Security</span>
            </button>
            <button
              className={`profile-tab ${activeTab === 'permissions' ? 'profile-tab--active' : ''}`}
              onClick={() => setActiveTab('permissions')}
            >
              <Icon name="reports" size={16} />
              <span>Permissions</span>
            </button>
          </div>

          {/* Personal Information Tab */}
          {activeTab === 'profile' && (
            <motion.div 
              className="profile-card"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="profile-card-header">
                <div>
                  <h3 className="profile-card-title">Personal Information</h3>
                  <p className="profile-card-desc">Update your personal details and contact information</p>
                </div>
                {!isEditing && (
                  <Button variant="outline" onClick={handleEdit}>
                    Edit Profile
                  </Button>
                )}
              </div>

              {formSuccess && (
                <div className="profile-form-success">
                  <Icon name="check" size={16} />
                  <span>Profile updated successfully!</span>
                </div>
              )}

              {formErrors.submit && (
                <div className="profile-form-error">
                  <Icon name="alert" size={16} />
                  <span>{formErrors.submit}</span>
                </div>
              )}

              <div className="profile-form-grid">
                <div className="profile-form-field">
                  <label className="profile-form-label">Full Name</label>
                  <input
                    type="text"
                    value={formValues.name}
                    onChange={(e) => setFormValues({ ...formValues, name: e.target.value })}
                    className={`profile-form-input ${formErrors.name ? 'profile-form-input--error' : ''}`}
                    disabled={!isEditing}
                    placeholder="Enter your full name"
                  />
                  {formErrors.name && <span className="profile-form-error-text">{formErrors.name}</span>}
                </div>

                <div className="profile-form-field">
                  <label className="profile-form-label">Username</label>
                  <input
                    type="text"
                    value={formValues.username}
                    onChange={(e) => setFormValues({ ...formValues, username: e.target.value })}
                    className={`profile-form-input ${formErrors.username ? 'profile-form-input--error' : ''}`}
                    disabled={!isEditing}
                    placeholder="Enter username"
                  />
                  {formErrors.username && <span className="profile-form-error-text">{formErrors.username}</span>}
                </div>

                <div className="profile-form-field">
                  <label className="profile-form-label">Email Address</label>
                  <input
                    type="email"
                    value={user?.email || ''}
                    className="profile-form-input profile-form-input--readonly"
                    disabled
                    readOnly
                  />
                  <span className="profile-form-hint">Email cannot be changed</span>
                </div>

                <div className="profile-form-field">
                  <label className="profile-form-label">Phone Number</label>
                  <input
                    type="tel"
                    value={formValues.phone}
                    onChange={(e) => setFormValues({ ...formValues, phone: handlePhoneInput(e) })}
                    className="profile-form-input"
                    disabled={!isEditing}
                    placeholder="+855 12 345 678"
                  />
                </div>

                <div className="profile-form-field">
                  <label className="profile-form-label">Role</label>
                  <div className="profile-form-role">
                    <Badge variant="primary">{user?.role?.name || 'Member'}</Badge>
                  </div>
                  <span className="profile-form-hint">Role is assigned by administrator</span>
                </div>

                <div className="profile-form-field">
                  <label className="profile-form-label">Created Date</label>
                  <input
                    type="text"
                    value={formatDateTime(user?.created_at)}
                    className="profile-form-input profile-form-input--readonly"
                    disabled
                    readOnly
                  />
                </div>

                <div className="profile-form-field">
                  <label className="profile-form-label">Last Login</label>
                  <input
                    type="text"
                    value={formatDateTime(user?.last_login_at)}
                    className="profile-form-input profile-form-input--readonly"
                    disabled
                    readOnly
                  />
                </div>
              </div>

              {isEditing && (
                <div className="profile-form-actions">
                  <Button type="button" loading={submitting} onClick={handleSave} disabled={!isDirty}>
                    Save Changes
                  </Button>
                  <Button type="button" variant="outline" onClick={handleCancel}>
                    Cancel Changes
                  </Button>
                </div>
              )}
            </motion.div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <motion.div 
              className="profile-card"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="profile-card-header">
                <div>
                  <h3 className="profile-card-title">Change Password</h3>
                  <p className="profile-card-desc">Ensure your account stays secure with a strong password</p>
                </div>
              </div>

              {passwordSuccess && (
                <div className="profile-form-success">
                  <Icon name="check" size={16} />
                  <span>Password changed successfully!</span>
                </div>
              )}

              {passwordErrors.submit && (
                <div className="profile-form-error">
                  <Icon name="alert" size={16} />
                  <span>{passwordErrors.submit}</span>
                </div>
              )}

              <div className="profile-form-grid">
                <div className="profile-form-field">
                  <label className="profile-form-label">Current Password</label>
                  <div className="profile-password-input">
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={passwordValues.currentPassword}
                      onChange={(e) => setPasswordValues({ ...passwordValues, currentPassword: e.target.value })}
                      className={`profile-form-input ${passwordErrors.currentPassword ? 'profile-form-input--error' : ''}`}
                      placeholder="Enter current password"
                    />
                    <button
                      type="button"
                      className="profile-password-toggle"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    >
                      <Icon name={showCurrentPassword ? 'eye-off' : 'eye'} size={16} />
                    </button>
                  </div>
                  {passwordErrors.currentPassword && <span className="profile-form-error-text">{passwordErrors.currentPassword}</span>}
                </div>

                <div className="profile-form-field">
                  <label className="profile-form-label">New Password</label>
                  <div className="profile-password-input">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={passwordValues.newPassword}
                      onChange={(e) => setPasswordValues({ ...passwordValues, newPassword: e.target.value })}
                      className={`profile-form-input ${passwordErrors.newPassword ? 'profile-form-input--error' : ''}`}
                      placeholder="Enter new password"
                    />
                    <button
                      type="button"
                      className="profile-password-toggle"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                    >
                      <Icon name={showNewPassword ? 'eye-off' : 'eye'} size={16} />
                    </button>
                  </div>
                  {passwordErrors.newPassword && <span className="profile-form-error-text">{passwordErrors.newPassword}</span>}
                  
                  {passwordValues.newPassword && (
                    <div className="password-strength">
                      <div className="password-strength-bar">
                        <div 
                          className="password-strength-fill"
                          style={{ 
                            width: `${(passwordStrength.score / 5) * 100}%`,
                            backgroundColor: passwordStrength.color
                          }}
                        />
                      </div>
                      <span className="password-strength-label" style={{ color: passwordStrength.color }}>
                        {passwordStrength.label}
                      </span>
                    </div>
                  )}
                </div>

                <div className="profile-form-field">
                  <label className="profile-form-label">Confirm New Password</label>
                  <div className="profile-password-input">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={passwordValues.confirmPassword}
                      onChange={(e) => setPasswordValues({ ...passwordValues, confirmPassword: e.target.value })}
                      className={`profile-form-input ${passwordErrors.confirmPassword ? 'profile-form-input--error' : ''}`}
                      placeholder="Confirm new password"
                    />
                    <button
                      type="button"
                      className="profile-password-toggle"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      <Icon name={showConfirmPassword ? 'eye-off' : 'eye'} size={16} />
                    </button>
                  </div>
                  {passwordErrors.confirmPassword && <span className="profile-form-error-text">{passwordErrors.confirmPassword}</span>}
                </div>
              </div>

              <div className="profile-form-actions">
                <Button type="button" loading={passwordSubmitting} onClick={handlePasswordChange}>
                  Change Password
                </Button>
              </div>
            </motion.div>
          )}

          {/* Permissions Tab */}
          {activeTab === 'permissions' && (
            <motion.div 
              className="profile-card"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="profile-card-header">
                <div>
                  <h3 className="profile-card-title">Permissions</h3>
                  <p className="profile-card-desc">Your account permissions based on your assigned role</p>
                </div>
              </div>

              <div className="profile-permissions">
                {Object.keys(groupedPermissions).length === 0 ? (
                  <p className="profile-permissions-empty">No permissions assigned</p>
                ) : (
                  <div className="profile-permissions-groups">
                    {Object.entries(groupedPermissions).map(([group, perms]) => (
                      <div key={group} className="profile-permissions-group">
                        <h4 className="profile-permissions-group-title">{group}</h4>
                        <div className="profile-permissions-grid">
                          {perms.map((perm) => (
                            <span key={perm} className="profile-permission-item">
                              {perm.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>

      <ConfirmModal
        open={showLogoutModal}
        title="Sign Out"
        message="Are you sure you want to sign out? You will need to sign in again to access your account."
        confirmLabel="Sign Out"
        onCancel={() => setShowLogoutModal(false)}
        onConfirm={handleLogout}
      />
    </div>
  );
}
