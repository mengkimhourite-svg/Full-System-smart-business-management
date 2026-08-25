import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import Card from '../components/common/Card.jsx';
import Button from '../components/common/Button.jsx';
import Badge from '../components/common/Badge.jsx';
import Icon from '../components/common/Icon.jsx';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const permissions = user?.role?.permissions || [];
  const permissionLabels = permissions.map((p) => (typeof p === 'string' ? p : p.slug));

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      /* cleared regardless */
    }
    navigate('/login', { replace: true });
  };

  return (
    <div>
      <PageHeader title={t('title')}  />

      <div className="profile-page">
        <Card className="profile-card">
          <div className="profile-card-head">
            <span className="profile-avatar profile-avatar--lg" aria-hidden="true">
              {(user?.name || 'U').charAt(0).toUpperCase()}
            </span>
            <div>
              <div className="profile-card-name">{user?.name || t('user')}</div>
              <div className="profile-card-role">{user?.role?.name || user?.role?.slug || t('member')}</div>
            </div>
          </div>
          <dl className="profile-fields">
            <div>
              <dt>{t('email')}</dt>
              <dd>{user?.email || '—'}</dd>
            </div>
            <div>
              <dt>{t('role')}</dt>
              <dd>
                <Badge variant="secondary">{user?.role?.name || '—'}</Badge>
              </dd>
            </div>
            {user?.branch && (
              <div>
                <dt>{t('branch')}</dt>
                <dd>{user.branch}</dd>
              </div>
            )}
          </dl>
          <Button variant="outline" leftIcon={<Icon name="logout" size={18} />} onClick={handleLogout}>
            {t('signOut')}
          </Button>
        </Card>

        <Card title={t('permissions')} description={t('permissionsDesc')}>
          {permissionLabels.length === 0 ? (
            <p className="muted">{t('noPermissions')}</p>
          ) : (
            <div className="permission-grid">
              {permissionLabels.map((p) => (
                <span key={p} className="permission-item">
                  {p}
                </span>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
