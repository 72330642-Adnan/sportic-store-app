import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getProducts, getProductImage } from '../services/productService';

function Home({ addToCart }) {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load products from the backend
  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      try {
        const data = await getProducts(controller.signal);

        if (!controller.signal.aborted) {
          setProducts(data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError('Unable to load products. Please refresh the page.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => controller.abort();
  }, []);

  // Select featured products from the database
  const shoeItem = products.find(p => p.category === 'shoes');
  const topItem = products.find(p => p.category === 'jackets' || p.category === 't-shirts');
  const bottomItem = products.find(p => p.category === 'pants' || p.category === 'shorts');

  const featuredProducts = [shoeItem, topItem, bottomItem].filter(Boolean);

  // Categories and their matching database values
  const categories = [
    { id: 1, name: 'Shoes', icon: '👟', value: 'shoes' },
    { id: 2, name: 'Jackets', icon: '🧥', value: 'jackets' },
    { id: 3, name: 'T-Shirts', icon: '👕', value: 't-shirts' },
    { id: 4, name: 'Shorts', icon: '🩳', value: 'shorts' },
    { id: 5, name: 'Pants', icon: '👖', value: 'pants' },
    { id: 6, name: 'Gym Accessories', icon: '🎒', value: 'accessories' }
  ];

  // Count products in each category
  const getCategoryCount = (category) => {
    return products.filter(product => product.category === category).length;
  };

  return (
    <div className="home-page pb-5">

      {/* 1. HERO BANNER */}
      <div
        className="text-white py-5 mb-5 shadow"
        style={{
          background: `linear-gradient(to right, rgba(0, 0, 0, 0.85), rgba(0, 0, 0, 0.5)), url('${getProductImage('/images/hero-banner.jpeg')}') center/cover no-repeat`,
          minHeight: '400px',
          display: 'flex',
          alignItems: 'center'
        }}
      >
        <div className="container py-3 py-md-4">
          <div className="row">
            <div className="col-12 col-md-8 col-lg-7 text-center text-md-start">
              <span className="badge bg-warning text-dark mb-3 px-3 py-2 fw-bold text-uppercase" style={{ letterSpacing: '1px' }}>
                OFFICIAL STORE 2026
              </span>

              <h1 className="display-5 display-md-4 fw-bold mb-3" style={{ lineHeight: '1.2' }}>
                Upgrade Your Performance.<br />
                <span className="text-warning">Elevate Your style.</span>
              </h1>

              <p className="lead text-white-50 mb-4 fs-6 fs-md-5" style={{ maxWidth: '540px' }}>
                Discover premium sportswear designed for comfort, performance, and everyday training.
              </p>

              <div className="d-flex flex-column flex-sm-row gap-3 justify-content-center justify-content-md-start">
                <Link to="/shop" className="btn btn-warning btn-lg fw-bold px-4">
                  Shop Now
                </Link>
                <Link to="/about" className="btn btn-outline-light btn-lg px-4">
                  About Us
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container">

        {/* Loading and error messages */}
        {loading && (
          <p className="text-center text-muted" role="status">Loading products...</p>
        )}

        {error && (
          <div className="alert alert-danger" role="alert">{error}</div>
        )}

        {/* 2. POPULAR CATEGORIES */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h3 className="fw-bold mb-0 fs-4 fs-md-3">Popular Categories</h3>
          <Link to="/shop" className="text-warning text-decoration-none fw-bold small">
            View All &rarr;
          </Link>
        </div>

        <div className="row g-3 mb-5">
          {categories.map((cat) => (
            <div key={cat.id} className="col-6 col-sm-4 col-md-4">
              <div className="card h-100 text-center border-0 shadow-sm bg-light py-3">
                <div className="card-body p-2 p-md-3">
                  <div className="fs-1 mb-2">{cat.icon}</div>
                  <h6 className="fw-bold text-dark mb-1 fs-6">{cat.name}</h6>
                  <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                    {loading || error ? '—' : `${getCategoryCount(cat.value)} Items`}
                  </small>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 3. FEATURED PRODUCTS */}
        <div className="mb-5">
          <div className="d-flex align-items-center justify-content-between mb-4">
            <div>
              <h3 className="fw-bold mb-1 fs-4 fs-md-3">
                Featured Products <span className="badge bg-danger ms-2 fs-6">TOP PICKS</span>
              </h3>
              <p className="text-muted small mb-0">Explore selected athletic items from our collection</p>
            </div>
          </div>

          {!loading && !error && featuredProducts.length === 0 && (
            <p className="text-center text-muted">No featured products available.</p>
          )}

          {!loading && !error && (
            <div className="row g-4">
              {featuredProducts.map((product) => {
                // Quick add uses the first available size from the database
                const defaultSize = product.sizes[0] || '';

                return (
                  <div key={product.id} className="col-12 col-sm-6 col-md-4">
                    <div className="card h-100 border-0 shadow-sm position-relative">
                      <span
                        className="position-absolute top-0 end-0 bg-danger text-white fw-bold px-3 py-1 small shadow-sm"
                        style={{ borderBottomLeftRadius: '8px', borderTopRightRadius: '4px', zIndex: 1 }}
                      >
                        FEATURED
                      </span>

                      <img
                        src={getProductImage(product.image)}
                        className="card-img-top"
                        alt={product.name}
                        style={{ height: '220px', objectFit: 'cover' }}
                      />

                      <div className="card-body d-flex flex-column">
                        <span className="badge bg-secondary mb-2 align-self-start" style={{ fontSize: '0.7rem' }}>
                          {product.category}
                        </span>
                        <h5 className="card-title fw-bold mb-1 fs-6 fs-md-5">{product.name}</h5>
                        <p className="card-text text-muted small flex-grow-1">{product.description}</p>

                        {defaultSize && (
                          <small className="text-muted">Quick add size: {defaultSize}</small>
                        )}

                        <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mt-3 pt-2 border-top">
                          <span className="fs-5 fw-bold text-danger">${product.price.toFixed(2)}</span>

                          <div className="d-flex gap-2">
                            <Link to={`/product/${product.id}`} className="btn btn-sm btn-outline-secondary">
                              Details
                            </Link>
                            <button
                              type="button"
                              className="btn btn-sm btn-warning fw-bold"
                              disabled={!defaultSize || !addToCart}
                              onClick={() => {
                                if (addToCart && defaultSize) {
                                  addToCart({ ...product, selectedSize: defaultSize });
                                  navigate('/cart');
                                }
                              }}
                            >
                              + Cart
                            </button>
                          </div>
                        </div>

                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 4. FEATURES BADGES */}
        <div className="row g-4 text-center py-4 bg-dark text-white rounded-3 shadow-sm mx-0">
          <div className="col-12 col-md-4">
            <div className="d-flex align-items-center justify-content-center justify-content-md-start gap-3 px-3">
              <span className="fs-2 text-warning">🚀</span>
              <div className="text-start">
                <h6 className="fw-bold mb-0">Fast Delivery</h6>
                <small className="text-white-50">Orders delivered in 2-4 days</small>
              </div>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="d-flex align-items-center justify-content-center justify-content-md-start gap-3 px-3">
              <span className="fs-2 text-warning">⭐</span>
              <div className="text-start">
                <h6 className="fw-bold mb-0">High Quality</h6>
                <small className="text-white-50">Tested for top performance</small>
              </div>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="d-flex align-items-center justify-content-center justify-content-md-start gap-3 px-3">
              <span className="fs-2 text-warning">🎧</span>
              <div className="text-start">
                <h6 className="fw-bold mb-0">24/7 Support</h6>
                <small className="text-white-50">Always ready to assist you</small>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default Home;
