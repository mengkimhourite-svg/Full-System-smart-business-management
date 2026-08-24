import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Input from '../../components/common/Input.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Typography from '../../components/common/Typography.jsx';
import Icon from '../../components/common/Icon.jsx';
import { ApiError } from '../../services/http.js';
import { homePathFor } from '../../utils/rbac.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function errorMessageFor(err) {
  if (err instanceof ApiError) {
    switch (err.status) {
      case 401:
        return 'Invalid email or password.';
      case 403:
        return 'Account access denied. Please contact an administrator.';
      case 422:
        return err.message || 'Please check your input and try again.';
      case 429:
        return 'Too many attempts. Please wait a moment and try again.';
      case 0:
        return 'Network error — could not reach the server.';
      default:
        return 'Something went wrong. Please try again later.';
    }
  }
  return 'Something went wrong. Please try again.';
}

export default function CustomerLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Please enter both your email and password.');
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const user = await login({ email: email.trim(), password });
      const from = location.state?.from?.pathname;
      navigate(from && from.startsWith('/store') ? from : homePathFor(user?.role?.slug), { replace: true });
    } catch (err) {
      setError(errorMessageFor(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="store-auth">
      <div className="store-auth-card">
        <div className="store-auth-brand">
          <span className="store-auth-logo">
            <Icon name="ai" size={22} />
          </span>
          <Typography variant="h2">Smart Business</Typography>
        </div>
        <Typography variant="body" color="muted">
          Sign in to your customer account
        </Typography>

        {error && (
          <Alert variant="danger" className="login-alert" role="alert">
            {error}
          </Alert>
        )}

        <form className="store-auth-form" onSubmit={handleSubmit} noValidate>
          <Input
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            disabled={loading}
          />
          <div style={{ position: 'relative' }}>
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              disabled={loading}
            />
            <button
              type="button"
              className="login-password-toggle"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((v) => !v)}
              disabled={loading}
            >
              <Icon name={showPassword ? 'eye-off' : 'eye'} size={18} />
            </button>
          </div>
          <Button type="submit" loading={loading} className="login-submit" disabled={loading}>
            Sign in
          </Button>
        </form>

        <button type="button" className="store-auth-back" onClick={() => navigate('/store')}>
          ← Back to store
        </button>
      </div>
    </div>
  );
}
