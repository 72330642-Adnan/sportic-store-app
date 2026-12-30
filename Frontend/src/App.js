import React, { useEffect, useState } from 'react';
import './App.css';
import {
  BrowserRouter,
  HashRouter,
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
import ManageOrders from './pages/ManageOrders';
import CustomerDashboard from './pages/CustomerDashboard';

// Use HashRouter for production deployment.
const Router = process.env.NODE_ENV === 'production'
  ? HashRouter
  : BrowserRouter;
  
const SESSION_KEY = 'sporticAuth';
const CART_KEY = 'sporticCart';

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


// Restore the cart after refreshing the current tab.
function readCart() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(CART_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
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
  const [cartItems, setCartItems] = useState(readCart);

  // Keep the cart when the user refreshes or logs in.
  useEffect(() => {
    try {
      sessionStorage.setItem(CART_KEY, JSON.stringify(cartItems));
    } catch {
      // The cart can still work in memory.
    }
  }, [cartItems]);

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

  // Keep different sizes of the same product as separate cart items.
  const addToCart = (product) => {
    const selectedSize = String(product.selectedSize ?? '').trim();

    if (!selectedSize) return;

    setCartItems((previousItems) => {
      const sameItem = (item) =>
        item.id === product.id && item.selectedSize === selectedSize;

      if (previousItems.some(sameItem)) {
        return previousItems.map((item) =>
          sameItem(item)
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previousItems, { ...product, selectedSize, quantity: 1 }];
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
          element={
            <Cart
              cartItems={cartItems}
              setCartItems={setCartItems}
              auth={auth}
              onLogout={handleLogout}
            />
          }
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
        {/* Protected order management */}
        <Route
          path="/admin/orders"
          element={
            <RequireRole auth={auth} role="admin">
              <ManageOrders token={auth?.token} onLogout={handleLogout} />
            </RequireRole>
          }
        />
        {/* Protected customer dashboard */}
        <Route
          path="/customer"
          element={
            <RequireRole auth={auth} role="customer">
              <CustomerDashboard token={auth?.token} onLogout={handleLogout} />
            </RequireRole>
          }
        />
      </Routes>

      <Footer />
    </Router>
  );
}

export default App;
