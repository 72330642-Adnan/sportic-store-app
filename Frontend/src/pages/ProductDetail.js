import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getProductById, getProductImage } from '../services/productService';

function ProductDetail({ addToCart }) {
  const { id } = useParams();

  const [product, setProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load the selected product from the backend
  useEffect(() => {
    const controller = new AbortController();

    setProduct(null);
    setSelectedSize('');
    setLoading(true);
    setError('');

    async function loadProduct() {
      try {
        const data = await getProductById(id, controller.signal);

        if (!controller.signal.aborted) {
          setProduct(data);
          setSelectedSize(data.sizes[0] || '');
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          if (err.response?.status === 404) {
            setError('Product Not Found');
          } else if (err.response?.status === 400) {
            setError('Invalid Product ID');
          } else {
            setError('Unable to load product. Please try again.');
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => controller.abort();
  }, [id]);

  // Loading state
  if (loading) {
    return (
      <div className="container my-5 text-center">
        <p className="text-muted" role="status">Loading product...</p>
      </div>
    );
  }

  // Error or product not found
  if (error || !product) {
    return (
      <div className="container my-5 text-center">
        <h2 role="alert">{error || 'Product Not Found'}</h2>
        <Link to="/shop" className="btn btn-primary mt-3">Back to Shop</Link>
      </div>
    );
  }

  // Add the selected product and size to the cart
  const handleAddToCart = () => {
    if (!addToCart || !product.sizes.includes(selectedSize)) {
      return;
    }

    addToCart({
      ...product,
      selectedSize: selectedSize
    });

    alert(`${product.name} (Size: ${selectedSize}) has been added to your cart!`);
  };

  return (
    <div className="container my-5">
      <div className="row align-items-center">
        <div className="col-md-6 mb-4 mb-md-0 text-center">
          <img
            src={getProductImage(product.image)}
            alt={product.name}
            className="img-fluid rounded border p-3 shadow-sm"
            style={{ maxHeight: '400px', objectFit: 'cover' }}
          />
        </div>

        <div className="col-md-6">
          <span className="badge bg-secondary mb-2 text-uppercase">
            {product.category}
          </span>

          <h2 className="fw-bold mb-3">{product.name}</h2>
          <h3 className="text-success fw-bold mb-4">${product.price.toFixed(2)}</h3>
          <p className="lead text-muted mb-4">{product.description}</p>

          {/* Select an available size from the database */}
          <div className="mb-4">
            <label htmlFor="product-size" className="form-label fw-bold">
              Select Size:
            </label>

            <select
              id="product-size"
              className="form-select"
              value={selectedSize}
              onChange={(e) => setSelectedSize(e.target.value)}
              disabled={product.sizes.length === 0}
            >
              {product.sizes.length === 0 && (
                <option value="">No sizes available</option>
              )}

              {product.sizes.map((size, index) => (
                <option key={index} value={size}>{size}</option>
              ))}
            </select>
          </div>

          <div className="d-flex flex-wrap gap-3">
            <button
              type="button"
              className="btn btn-success btn-lg"
              disabled={!addToCart || !product.sizes.includes(selectedSize)}
              onClick={handleAddToCart}
            >
              Add to Cart
            </button>

            <Link to="/shop" className="btn btn-outline-secondary btn-lg">
              Back to Shop
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductDetail;
