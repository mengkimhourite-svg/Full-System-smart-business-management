import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Typography from '../../components/common/Typography.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Icon from '../../components/common/Icon.jsx';
import { useTranslation } from 'react-i18next';

export default function SessionExpired() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [done, setDone] = useState(false);

  const handleLogin = () => {
    setDone(true);
    navigate('/login', { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="auth-particles">
        <div className="auth-orb auth-orb--blue" />
        <div className="auth-orb auth-orb--cyan" />
        <div className="auth-orb auth-orb--violet" />
      </div>
      <div className="auth-card auth-card--narrow" style={{ position: 'relative', zIndex: 2 }}>
        <div className="auth-error-icon auth-error-icon--warning">
          <Icon name="logout" size={44} />
        </div>
        <Typography variant="h3" align="center">
          {t('auth.sessionExpired')}
        </Typography>
        <Typography variant="body" color="muted" align="center">
          {t('auth.sessionExpiredMessage')}
        </Typography>
        {done && (
          <Alert variant="info" className="auth-alert" role="status">
            {t('auth.redirectingToSignIn')}
          </Alert>
        )}
        <Button variant="primary" className="auth-submit" onClick={handleLogin} style={{ marginTop: 16 }}>
          {t('auth.signInAgain')}
        </Button>
        <Typography variant="body" color="muted" align="center" style={{ marginTop: 16 }}>
          <Link to="/" className="auth-link">
            {t('auth.goHome')}
          </Link>
        </Typography>
      </div>
    </div>
  );
}
