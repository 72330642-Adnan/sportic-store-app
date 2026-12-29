import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createOrder } from '../services/orderService';
import { getProductImage } from '../services/productService';

// Products with different sizes must have separate cart lines.
function sameItem(first, second) {
  return first.id === second.id &&
    first.selectedSize === second.selectedSize;
}

function Cart({ cartItems, setCartItems, auth, onLogout }) {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  // Calculate the estimated total in cents to avoid rounding errors.
  const calculateTotal = () => {
    return cartItems.reduce(
      (total, item) => total + Math.round(Number(item.price) * 100) * item.quantity,
      0
    ) / 100;
  };

  // Remove only the selected product and size.
  const removeItem = (selectedItem) => {
    setCartItems(previous =>
      previous.filter(item => !sameItem(item, selectedItem))
    );
  };

  // Increase quantity (maximum 100 per item).
  const increaseQuantity = (selectedItem) => {
    setCartItems(previous => previous.map(item =>
      sameItem(item, selectedItem) && item.quantity < 100
        ? { ...item, quantity: item.quantity + 1 }
        : item
    ));
  };

  // Decrease quantity (minimum 1).
  const decreaseQuantity = (selectedItem) => {
    setCartItems(previous => previous.map(item =>
      sameItem(item, selectedItem) && item.quantity > 1
        ? { ...item, quantity: item.quantity - 1 }
        : item
    ));
  };

  // Send the cart to the backend to create a real order.
  const handleCheckout = async () => {
    if (submitting || cartItems.length === 0) return;

    setError('');
    setReceipt(null);

    if (!auth?.token) {
      navigate('/login');
      return;
    }

    if (auth.user?.role !== 'customer') {
      setError('Only customers can place orders.');
      return;
    }

    // The server identifies the customer and calculates the actual price.
    const items = cartItems.map(item => ({
      product_id: Number(item.id),
      quantity: item.quantity,
      selected_size: String(item.selectedSize ?? '').trim()
    }));

    if (
      items.length > 100 ||
      items.some(item =>
        !Number.isInteger(item.product_id) ||
        item.product_id <= 0 ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 100 ||
        !item.selected_size ||
        item.selected_size.length > 30
      )
    ) {
      setError('Check product sizes and quantities before checking out (maximum 100 items per product and size, and 100 cart lines).');
      return;
    }

    setSubmitting(true);

    try {
      const order = await createOrder(items, auth.token);

      setReceipt(order);

      // Remove purchased quantities only after the server confirms success.
      setCartItems(previous => previous.map(item => {
        const purchased = items.find(
          line => line.product_id === Number(item.id) &&
            line.selected_size === item.selectedSize
        );

        return purchased
          ? { ...item, quantity: item.quantity - purchased.quantity }
          : item;
      }).filter(item => item.quantity > 0));

    } catch (err) {
      const status = err.response?.status;

      if (status === 401) {
        onLogout();
        setError('Your session expired. Please log in again.');
      } else if (status === 429) {
        setError('Too many order requests. Please try again later.');
      } else if (!status || status >= 500) {
        setError('We could not confirm your order. Check with the store before trying again.');
      } else {
        setError(err.response?.data?.message || 'Failed to place order.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container my-5">
      <h2 className="fw-bold mb-4 text-center">Your Shopping Cart</h2>

      {error && (
        <div className="alert alert-danger" role="alert">{error}</div>
      )}

      {receipt && (
        <div className="alert alert-success" role="status">
          <h5 className="fw-bold">Order #{receipt.id} created successfully!</h5>
          <p className="mb-1">
            Order total: ${Number(receipt.total_price).toFixed(2)}
          </p>
          <p className="mb-1">Status: Pending</p>
          {receipt.notification_status === 'accepted' && (
            <small>Confirmation email accepted for sending.</small>
          )}
          {receipt.notification_status === 'failed' && (
            <small className="text-dark">
              Your order was saved, but the confirmation email could not be sent.
            </small>
          )}
          {receipt.notification_status === 'skipped' && (
            <small>No confirmation email was sent for this account.</small>
          )}
        </div>
      )}

      {cartItems.length === 0 ? (
        <div className="card p-5 text-center shadow-sm">
          <p className="lead text-muted">Your cart is currently empty.</p>
          <div>
            <Link to="/shop" className="btn btn-warning fw-bold">Go to Shop</Link>
          </div>
        </div>
      ) : (
        <div className="row">
          <div className="col-md-8 mb-4">
            <div className="card shadow-sm p-3">
              {cartItems.map(item => (
                <div
                  key={JSON.stringify([item.id, item.selectedSize])}
                  className="row align-items-center py-3 border-bottom"
                >
                  <div className="col-3 col-md-2">
                    <img
                      src={getProductImage(item.image || '')}
                      alt={item.name}
                      className="img-fluid rounded"
                    />
                  </div>

                  <div className="col-9 col-md-4">
                    <h5 className="mb-1 fw-bold">{item.name}</h5>
                    <p className="text-muted mb-0">${Number(item.price).toFixed(2)}</p>
                    <small className="text-muted">Size: {item.selectedSize}</small>
                  </div>

                  <div className="col-6 col-md-3 mt-2 mt-md-0 text-center">
                    <div className="btn-group btn-group-sm">
                      <button
                        className="btn btn-outline-secondary"
                        disabled={submitting || item.quantity <= 1}
                        onClick={() => decreaseQuantity(item)}
                        aria-label="Decrease quantity"
                      >
                        -
                      </button>
                      <span className="btn btn-light disabled text-dark fw-bold px-3">
                        {item.quantity}
                      </span>
                      <button
                        className="btn btn-outline-secondary"
                        disabled={submitting || item.quantity >= 100}
                        onClick={() => increaseQuantity(item)}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="col-6 col-md-3 text-end mt-2 mt-md-0">
                    <p className="fw-bold mb-2">
                      ${(Number(item.price) * item.quantity).toFixed(2)}
                    </p>
                    <button
                      className="btn btn-outline-danger btn-sm"
                      disabled={submitting}
                      onClick={() => removeItem(item)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="col-md-4">
            <div className="card shadow-sm p-4">
              <h4 className="fw-bold mb-3">Order Summary</h4>
              <hr />
              <div className="d-flex justify-content-between fs-5 fw-bold mb-2">
                <span>Estimated Total:</span>
                <span className="text-success">${calculateTotal().toFixed(2)}</span>
              </div>
              <p className="small text-muted mb-3">
                Final prices are calculated by the server.
              </p>

              {!auth ? (
                <Link to="/login" className="btn btn-success w-100 py-2">
                  Login to Checkout
                </Link>
              ) : auth.user?.role === 'customer' ? (
                <button
                  className="btn btn-success w-100 py-2"
                  disabled={submitting}
                  onClick={handleCheckout}
                >
                  {submitting ? 'Placing Order...' : 'Checkout'}
                </button>
              ) : (
                <p className="text-muted mb-0">Only customers can place orders.</p>
              )}

              <Link to="/shop" className="btn btn-outline-secondary w-100 mt-2">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Cart;
