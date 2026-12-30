import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

function Navbar({ user, onLogout }) {
  const navigate = useNavigate();

  // Clear the current session and return to the home page.
  const handleLogout = () => {
    onLogout();
    navigate('/', { replace: true });
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark shadow-sm sticky-top">
      <div className="container">
        <Link className="navbar-brand fw-bold fs-4 text-warning" to="/">
          Sportic Store
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
          aria-controls="navbarNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav ms-auto mb-2 mb-lg-0 align-items-lg-center">
            <li className="nav-item">
              <Link className="nav-link" to="/">Home</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/shop">Shop</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/about">About Us</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/cart">Cart</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/contact">Contact Us</Link>
            </li>

            {/* Authentication links for guests */}
            {!user ? (
              <>
                <li className="nav-item">
                  <Link className="nav-link text-warning fw-bold" to="/login">
                    Login
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link" to="/register">Register</Link>
                </li>
              </>
            ) : (
              <>
                {/* Only admins can see the admin dashboard link */}
                {user.role === 'admin' && (
                  <li className="nav-item">
                    <Link className="nav-link" to="/admin">
                      Dashboard
                    </Link>
                  </li>
                )}

                {/* Customers can view their own orders */}
                {user.role === 'customer' && (
                  <li className="nav-item">
                    <Link className="nav-link" to="/customer">
                      My Orders
                    </Link>
                  </li>
                )}

                {/* Display the role of the signed-in user */}
                <li className="nav-item">
                  <span className="navbar-text text-warning fw-bold px-lg-2">
                    {user.role === 'admin' ? 'Admin' : 'Customer'}
                  </span>
                </li>
                <li className="nav-item mt-2 mt-lg-0">
                  <button
                    type="button"
                    className="btn btn-outline-warning btn-sm ms-lg-2"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
