import React, { useEffect, useState } from 'react';
import './App.css';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Link
} from 'react-router-dom';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Shop from './pages/Shop';
import About from './pages/About';
import Cart from './pages/Cart';
import Contact from './pages/Contact';
import ProductDetail from './pages/ProductDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import ManageProducts from './pages/ManageProducts';

const SESSION_KEY = 'sporticAuth';

// Read the token expiration for frontend session management only.
// The backend verifies the token and enforces user permissions.
function getTokenExpiry(token) {
  try {
    const payload = JSON.parse(
      atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
    );

    return Number.isFinite(payload.exp) ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

// Restore the session when the current browser tab is refreshed.
function readSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY));

    if (
      saved?.token &&
      saved?.user &&
      getTokenExpiry(saved.token) > Date.now()
    ) {
      return saved;
    }
  } catch {
    // Continue as a guest if the saved session cannot be read.
  }

  return null;
}


// Protect pages according to the user's role.
// The backend independently enforces the actual API permissions.
function RequireRole({ auth, role, children }) {
  if (!auth) {
    return <Navigate to="/login" replace />;
  }

  if (auth.user?.role !== role) {
    return (
      <div className="container py-5 text-center">
        <h2 className="fw-bold">Access Denied</h2>
        <p className="text-muted text-capitalize">{role} access required.</p>
        <Link to="/" className="btn btn-dark">Back to Home</Link>
      </div>
    );
  }

  return children;
}

function App() {
  // Shared authentication and cart state
  const [auth, setAuth] = useState(readSession);
  const [cartItems, setCartItems] = useState([]);

  // Keep the authentication session synchronized.
  useEffect(() => {
    try {
      if (auth) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(auth));
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // The current session can still work in memory.
    }
  }, [auth]);

  // Sign out automatically when the token expires.
  useEffect(() => {
    if (!auth) return;

    const remainingTime = getTokenExpiry(auth.token) - Date.now();

    if (remainingTime <= 0) {
      setAuth(null);
      return;
    }

    const timer = setTimeout(() => setAuth(null), remainingTime);

    return () => clearTimeout(timer);
  }, [auth]);

  const handleLogin = (session) => {
    setAuth(session);
  };

  const handleLogout = () => {
    setAuth(null);
  };

  // Preserve the existing cart behavior.
  const addToCart = (product) => {
    setCartItems((previousItems) => {
      const existingItem = previousItems.find(
        (item) => item.id === product.id
      );

      if (existingItem) {
        return previousItems.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previousItems, { ...product, quantity: 1 }];
    });
  };

  return (
    <Router>
      <Navbar user={auth?.user} onLogout={handleLogout} />

      <Routes>
        <Route path="/" element={<Home addToCart={addToCart} />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/about" element={<About />} />
        <Route
          path="/cart"
          element={<Cart cartItems={cartItems} setCartItems={setCartItems} />}
        />
        <Route path="/contact" element={<Contact />} />
        <Route
          path="/product/:id"
          element={<ProductDetail addToCart={addToCart} />}
        />

        {/* Authentication pages */}
        <Route
          path="/login"
          element={
            auth ? <Navigate to="/" replace /> : <Login onLogin={handleLogin} />
          }
        />
        <Route
          path="/register"
          element={auth ? <Navigate to="/" replace /> : <Register />}
        />

        {/* Protected admin dashboard */}
        <Route
          path="/admin"
          element={
            <RequireRole auth={auth} role="admin">
              <AdminDashboard token={auth?.token} onLogout={handleLogout} />
            </RequireRole>
          }
        />
        {/* Protected product management */}
        <Route
          path="/admin/products"
          element={
            <RequireRole auth={auth} role="admin">
              <ManageProducts token={auth?.token} onLogout={handleLogout} />
            </RequireRole>
          }
        />
      </Routes>

      <Footer />
    </Router>
  );
}

export default App;
