import React, { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import { useTranslation } from 'react-i18next';

const LENGTH = 6;

// Email verification (OTP) screen. The UI is fully interactive; submission is
// client-side only because the backend verification endpoint is not yet
// available. Replace the submit handler with a real API call when it ships.
export default function Verifecation() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [otp, setOtp] = useState(Array(LENGTH).fill(''));
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const refs = useRef([]);

  const setDigit = (index, value) => {
    const v = value.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[index] = v;
    setOtp(next);
    setError('');
    if (v && index < LENGTH - 1) refs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, LENGTH);
    if (!pasted) return;
    const next = Array(LENGTH).fill('');
    for (let i = 0; i < pasted.length; i += 1) next[i] = pasted[i];
    setOtp(next);
    refs.current[Math.min(pasted.length, LENGTH - 1)]?.focus();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (otp.join('').length !== LENGTH) {
      setError(t('auth.errorCodeRequired'));
      return;
    }
    setDone(true);
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <span className="login-logo">
            <Icon name="ai" size={24} />
          </span>
          <Typography variant="h2">Smart Business</Typography>
        </div>

        {done ? (
          <>
            <Typography variant="h3" align="center">
              {t('auth.verificationSubmitted')}
            </Typography>
            <Typography variant="body" color="muted" align="center">
              {t('auth.verificationSubmittedMessage')}
            </Typography>
            <Button
              variant="primary"
              className="login-submit"
              onClick={() => navigate('/login', { replace: true })}
            >
              {t('auth.backToSignIn')}
            </Button>
          </>
        ) : (
          <>
            <Typography variant="h3" align="center">
              {t('auth.verifyYourEmail')}
            </Typography>
            <Typography variant="body" color="muted" align="center">
              {t('auth.verifyEmailMessage')}
            </Typography>

            {error && (
              <Alert variant="danger" className="login-alert" role="alert">
                {error}
              </Alert>
            )}

            <form className="login-form" onSubmit={handleSubmit}>
              <div
                style={{
                  display: 'flex',
                  gap: 'var(--space-2)',
                  justifyContent: 'center',
                  marginTop: 'var(--space-2)',
                }}
              >
                {otp.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => (refs.current[i] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    className="otp-input"
                    value={digit}
                    onChange={(e) => setDigit(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    onPaste={handlePaste}
                    aria-label={t('auth.digit', { n: i + 1 })}
                  />
                ))}
              </div>
              <Button type="submit" className="login-submit">
                {t('auth.verify')}
              </Button>
            </form>

            <Typography variant="body" color="muted" align="center" className="login-alt-link">
              <Link to="/login" className="login-link">
                {t('auth.backToSignIn')}
              </Link>
            </Typography>
          </>
        )}
      </div>
    </div>
  );
}
