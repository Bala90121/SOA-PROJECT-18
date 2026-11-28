import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Compass,
  Car,
  ShieldCheck,
  ArrowRight,
  UserPlus,
  LogIn,
  Eye,
  EyeOff,
  Sparkles
} from 'lucide-react';
import { ErrorMessage } from '../components/ErrorMessage';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const LoginPage = () => {
  const { login, register, registerDriver } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const queryParams = new URLSearchParams(location.search);
  const initialMode = queryParams.get('mode') === 'register' ? 'REGISTER' : 'LOGIN';
  const initialRole = queryParams.get('role') === 'driver' ? 'DRIVER' : 'RIDER';

  // Mode: 'LOGIN' or 'REGISTER'
  const [authMode, setAuthMode] = useState(initialMode);
  const [activeRole, setActiveRole] = useState(initialRole);

  // Form Fields
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRoleChange = (role) => {
    setActiveRole(role);
    setError('');
  };

  const handleLoadDemo = (role) => {
    setActiveRole(role);
    setError('');
    if (role === 'RIDER') {
      setUsername('rider_john');
      setPassword('rider123');
    } else if (role === 'DRIVER') {
      setUsername('driver_raju');
      setPassword('driver123');
    } else if (role === 'ADMIN') {
      setUsername('admin');
      setPassword('admin123');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (authMode === 'REGISTER') {
        // Register custom user account
        const userEmail = email.trim() || `${username.trim()}@example.com`;
        if (activeRole === 'DRIVER') {
          await registerDriver(username.trim(), userEmail, password);
        } else {
          await register(username.trim(), userEmail, password);
        }
        success(`Account created successfully! Welcome, ${username}!`);
      }

      // Perform login
      const response = await login(username.trim(), password);
      success(`Welcome back, ${response.username}! Authenticated as ${response.role}.`);

      if (response.role === 'DRIVER') {
        navigate('/driver');
      } else if (response.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/book');
      }
    } catch (err) {
      const msg = err.message || (authMode === 'REGISTER' 
        ? 'Registration failed. Username or email may already be in use.' 
        : 'Invalid username or password. Please try again.');
      setError(msg);
      toastError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: 'calc(100vh - 200px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
      <div style={{ maxWidth: '480px', width: '100%' }}>
        <div className="card card-elevated" style={{ padding: '36px' }}>
          
          {/* Brand Header */}
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div className="brand" style={{ justifyContent: 'center', marginBottom: '12px' }}>
              <span className="brand-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" width="22" height="22">
                  <path d="M4 15l2.2-6.6A2 2 0 0 1 8.1 7h7.8a2 2 0 0 1 1.9 1.4L20 15" stroke="#030712" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                  <circle cx="7.5" cy="16.5" r="1.6" fill="#030712"/>
                  <circle cx="16.5" cy="16.5" r="1.6" fill="#030712"/>
                  <path d="M4 15h16" stroke="#030712" strokeWidth="2.2" strokeLinecap="round"/>
                </svg>
              </span>
              UrbanGlide
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, margin: '4px 0' }}>
              {authMode === 'LOGIN' ? 'Sign In to Your Portal' : 'Create Custom Account'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0 }}>
              {authMode === 'LOGIN'
                ? 'Authenticate cryptographically via API Gateway (:8080)'
                : 'Design your own credentials and onboard immediately'}
            </p>
          </div>

          {/* Mode Selector: Sign In vs Create Account */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            background: 'rgba(255, 255, 255, 0.04)',
            padding: '4px',
            borderRadius: '10px',
            marginBottom: '20px',
            border: '1px solid var(--border-subtle)'
          }}>
            <button
              type="button"
              onClick={() => { setAuthMode('LOGIN'); setError(''); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '9px 12px',
                borderRadius: '8px',
                border: 'none',
                fontWeight: 700,
                fontSize: '0.86rem',
                cursor: 'pointer',
                background: authMode === 'LOGIN' ? 'var(--accent-amber)' : 'transparent',
                color: authMode === 'LOGIN' ? '#030712' : 'var(--text-secondary)',
                transition: 'all 0.2s'
              }}
            >
              <LogIn size={15} /> Sign In
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('REGISTER'); setError(''); if (activeRole === 'ADMIN') setActiveRole('RIDER'); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '9px 12px',
                borderRadius: '8px',
                border: 'none',
                fontWeight: 700,
                fontSize: '0.86rem',
                cursor: 'pointer',
                background: authMode === 'REGISTER' ? 'var(--accent-amber)' : 'transparent',
                color: authMode === 'REGISTER' ? '#030712' : 'var(--text-secondary)',
                transition: 'all 0.2s'
              }}
            >
              <UserPlus size={15} /> Create Account
            </button>
          </div>

          {/* Role Selection Tabs */}
          <div className="tabs-nav" style={{ marginBottom: '18px' }}>
            <button
              type="button"
              onClick={() => handleRoleChange('RIDER')}
              className={`tab-btn ${activeRole === 'RIDER' ? 'active rider' : ''}`}
            >
              <Compass size={16} /> Rider
            </button>
            <button
              type="button"
              onClick={() => handleRoleChange('DRIVER')}
              className={`tab-btn ${activeRole === 'DRIVER' ? 'active driver' : ''}`}
            >
              <Car size={16} /> Driver
            </button>
            {authMode === 'LOGIN' && (
              <button
                type="button"
                onClick={() => handleRoleChange('ADMIN')}
                className={`tab-btn ${activeRole === 'ADMIN' ? 'active admin' : ''}`}
              >
                <ShieldCheck size={16} /> Admin
              </button>
            )}
          </div>

          {error && <ErrorMessage message={error} />}

          {/* Optional Demo Helpers for Sign In */}
          {authMode === 'LOGIN' && (
            <div style={{
              background: 'rgba(11, 15, 25, 0.7)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 14px',
              marginBottom: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.8rem'
            }}>
              <span style={{ color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Sparkles size={13} color="var(--accent-amber)" /> Demo Profiles:
              </span>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => handleLoadDemo('RIDER')}
                  style={{
                    background: 'rgba(56, 189, 248, 0.1)',
                    color: '#38bdf8',
                    border: '1px solid rgba(56, 189, 248, 0.3)',
                    borderRadius: '4px',
                    padding: '2px 7px',
                    fontSize: '0.72rem',
                    cursor: 'pointer'
                  }}
                >
                  Rider
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadDemo('DRIVER')}
                  style={{
                    background: 'rgba(251, 191, 36, 0.1)',
                    color: '#fbbf24',
                    border: '1px solid rgba(251, 191, 36, 0.3)',
                    borderRadius: '4px',
                    padding: '2px 7px',
                    fontSize: '0.72rem',
                    cursor: 'pointer'
                  }}
                >
                  Driver
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadDemo('ADMIN')}
                  style={{
                    background: 'rgba(168, 85, 247, 0.1)',
                    color: '#c084fc',
                    border: '1px solid rgba(168, 85, 247, 0.3)',
                    borderRadius: '4px',
                    padding: '2px 7px',
                    fontSize: '0.72rem',
                    cursor: 'pointer'
                  }}
                >
                  Admin
                </button>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">
                {authMode === 'REGISTER' ? 'Design Your Username' : 'Username'}
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="form-input"
                placeholder={authMode === 'REGISTER' ? 'e.g. my_cool_username' : 'Enter username'}
                autoComplete="username"
              />
            </div>

            {authMode === 'REGISTER' && (
              <div className="form-group">
                <label className="form-label">Email Address (Optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="form-input"
                  placeholder="e.g. you@example.com (or defaults to username@example.com)"
                  autoComplete="email"
                />
              </div>
            )}

            <div className="form-group" style={{ marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label className="form-label" style={{ margin: 0 }}>
                  {authMode === 'REGISTER' ? 'Design Your Password' : 'Password'}
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-dim)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.75rem'
                  }}
                >
                  {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                  <span>{showPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
                placeholder={authMode === 'REGISTER' ? 'Minimum 6 characters' : 'Enter password'}
                autoComplete={authMode === 'REGISTER' ? 'new-password' : 'current-password'}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`btn btn-lg ${activeRole === 'DRIVER' ? 'btn-amber' : activeRole === 'ADMIN' ? 'btn-cyan' : 'btn-primary'}`}
              style={{ width: '100%', fontWeight: 800 }}
            >
              {loading ? (
                <LoadingSpinner size={18} text={authMode === 'REGISTER' ? 'Registering with Auth Service...' : 'Authenticating...'} />
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <span>
                    {authMode === 'REGISTER' 
                      ? `Create Account & Sign In as ${activeRole}` 
                      : `Sign In as ${activeRole}`}
                  </span>
                  <ArrowRight size={18} />
                </div>
              )}
            </button>
          </form>

          {/* Footer toggle link */}
          <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            {authMode === 'LOGIN' ? (
              <>
                Want to create your own username & password?{' '}
                <button
                  type="button"
                  onClick={() => { setAuthMode('REGISTER'); setError(''); setUsername(''); setPassword(''); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--accent-amber)',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  Create Account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => { setAuthMode('LOGIN'); setError(''); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--accent-amber)',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  Sign In
                </button>
              </>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default LoginPage;
