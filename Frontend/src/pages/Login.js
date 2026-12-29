import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { loginUser } from '../services/authService';

function Login({ onLogin }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(
    location.state?.registered === true
  );

  // Validate input and send login request
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setRegistered(false);

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    if (
      email.trim().length > 100 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      setError('Please enter a valid email address.');
      return;
    }

    if (
      password.length < 8 ||
      new TextEncoder().encode(password).length > 72
    ) {
      setError('Please enter a valid password (at least 8 characters, max 72 bytes).');
      return;
    }

    setLoading(true);

    try {
      const data = await loginUser(email, password);

      // Store authentication in the shared App state
      onLogin({ token: data.token, user: data.user });

      navigate('/', { replace: true });
    } catch (err) {
      if (err.response?.status === 429) {
        setError('Too many login attempts. Please try again later.');
      } else {
        setError(
          err.response?.data?.message ||
          'Unable to log in. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-12 col-sm-10 col-md-7 col-lg-5">
          <div className="card border-0 shadow-sm rounded-3">
            <div className="card-body p-4 p-md-5">
              <h2 className="fw-bold text-center mb-2">Login</h2>
              <p className="text-muted text-center mb-4">
                Welcome back to Sportic Store
              </p>

              {registered && (
                <div className="alert alert-success" role="status">
                  Account created successfully. Please log in.
                </div>
              )}

              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label htmlFor="loginEmail" className="form-label fw-bold">
                    Email
                  </label>
                  <input
                    id="loginEmail"
                    type="email"
                    className="form-control"
                    placeholder="Enter your email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={loading}
                  />
                </div>

                <div className="mb-4">
                  <label htmlFor="loginPassword" className="form-label fw-bold">
                    Password
                  </label>
                  <input
                    id="loginPassword"
                    type="password"
                    className="form-control"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={loading}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-warning w-100 fw-bold py-2"
                  disabled={loading}
                >
                  {loading ? 'Logging in...' : 'Login'}
                </button>
              </form>

              <p className="text-center mt-4 mb-2">
                Don't have an account?{' '}
                <Link to="/register" className="fw-bold text-dark">
                  Register
                </Link>
              </p>

              <div className="text-center">
                <Link to="/shop" className="text-muted small">
                  Continue as a guest
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
