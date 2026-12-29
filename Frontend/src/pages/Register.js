import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser } from '../services/authService';

function Register() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Validate input before sending the registration request
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Please complete all fields.');
      return;
    }

    if (fullName.trim().length > 100) {
      setError('Full name must not exceed 100 characters.');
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
      setError('Password must contain at least 8 characters and no more than 72 bytes.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      // New accounts receive the customer role on the backend
      await registerUser(fullName, email, password);

      // Redirect to login after successful registration
      navigate('/login', {
        replace: true,
        state: {
          registered: true,
          email: email.trim().toLowerCase()
        }
      });
    } catch (err) {
      if (err.response?.status === 429) {
        setError('Too many registration attempts. Please try again later.');
      } else {
        setError(
          err.response?.data?.message ||
          'Unable to register. Please try again.'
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
              <h2 className="fw-bold text-center mb-2">Create Account</h2>
              <p className="text-muted text-center mb-4">
                Join Sportic Store
              </p>

              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label htmlFor="registerName" className="form-label fw-bold">
                    Full Name
                  </label>
                  <input
                    id="registerName"
                    type="text"
                    className="form-control"
                    placeholder="Enter your full name"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    disabled={loading}
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="registerEmail" className="form-label fw-bold">
                    Email
                  </label>
                  <input
                    id="registerEmail"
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

                <div className="mb-3">
                  <label htmlFor="registerPassword" className="form-label fw-bold">
                    Password
                  </label>
                  <input
                    id="registerPassword"
                    type="password"
                    className="form-control"
                    placeholder="Enter your password"
                    autoComplete="new-password"
                    aria-describedby="passwordHelp"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={loading}
                  />
                  <small id="passwordHelp" className="form-text text-muted">
                    At least 8 characters, maximum 72 bytes.
                  </small>
                </div>

                <div className="mb-4">
                  <label htmlFor="confirmPassword" className="form-label fw-bold">
                    Confirm Password
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    className="form-control"
                    placeholder="Confirm your password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    disabled={loading}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-warning w-100 fw-bold py-2"
                  disabled={loading}
                >
                  {loading ? 'Creating account...' : 'Register'}
                </button>
              </form>

              <p className="text-center mt-4 mb-2">
                Already have an account?{' '}
                <Link to="/login" className="fw-bold text-dark">
                  Login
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

export default Register;
