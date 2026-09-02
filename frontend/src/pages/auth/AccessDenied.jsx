import React from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/common/Button.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTranslation } from 'react-i18next';

export default function AccessDenied() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { t } = useTranslation();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="auth-particles">
        <div className="auth-orb auth-orb--blue" />
        <div className="auth-orb auth-orb--violet" />
        <div className="auth-orb auth-orb--pink" />
      </div>
      <div className="auth-card" style={{ position: 'relative', zIndex: 2, maxWidth: 460, textAlign: 'center' }}>
        <div className="auth-card-logo" style={{ margin: '0 auto 16px' }}>
          <Icon name="ai" size={22} />
        </div>
        <div className="auth-error-icon auth-error-icon--danger" style={{ margin: '0 auto 20px' }}>
          <Icon name="close" size={44} />
        </div>
        <Typography variant="h3" align="center">
          {t('auth.accessDeniedTitle')}
        </Typography>
        <Typography variant="body" color="muted" align="center">
          {t('auth.accessDeniedMessage')}
        </Typography>

        <div style={{ display: 'flex', gap: 12, marginTop: 24, justifyContent: 'center' }}>
          <Button
            variant="primary"
            className="auth-submit"
            onClick={() => navigate('/dashboard', { replace: true })}
            style={{ flex: 1 }}
          >
            {t('auth.backToDashboard')}
          </Button>
          <Button variant="ghost" className="auth-submit" onClick={handleLogout} style={{ flex: 1, background: 'var(--color-surface)' }}>
            {t('common.logout')}
          </Button>
        </div>
      </div>
    </div>
  );
}
