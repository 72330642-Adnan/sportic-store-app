import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  getOrders,
  getOrderById,
  updateOrderStatus
} from '../services/orderService';

// Format prices as US dollars
function formatMoney(value) {
  return Number(value).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD'
  });
}

// Use the same status colors as the admin dashboard
function statusColor(status) {
  if (status === 'completed') return 'bg-success';
  if (status === 'cancelled') return 'bg-danger';
  if (status === 'pending') return 'bg-warning text-dark';
  return 'bg-secondary';
}

function ManageOrders({ token, onLogout }) {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [detailsError, setDetailsError] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [success, setSuccess] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Load all orders from the backend
  useEffect(() => {
    const controller = new AbortController();

    async function loadOrders() {
      setLoading(true);
      setError('');

      try {
        const data = await getOrders(token, controller.signal);

        if (!controller.signal.aborted) {
          setOrders(data);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        if (err.response?.status === 401) {
          setSessionExpired(true);
        }

        setError(err.response?.data?.message || 'Unable to load orders.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadOrders();

    return () => controller.abort();
  }, [token, refreshKey]);

  // Load the selected order and its products
  useEffect(() => {
    setDetails(null);
    setDetailsError('');

    if (selectedId === null) {
      setDetailsLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadDetails() {
      setDetailsLoading(true);

      try {
        const data = await getOrderById(selectedId, token, controller.signal);

        if (!controller.signal.aborted) {
          setDetails(data);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        if (err.response?.status === 401) {
          setSessionExpired(true);
        }

        setDetailsError(
          err.response?.data?.message || 'Unable to load order details.'
        );
      } finally {
        if (!controller.signal.aborted) setDetailsLoading(false);
      }
    }

    loadDetails();

    return () => controller.abort();
  }, [selectedId, token, refreshKey]);

  // Update only pending orders. The backend enforces the same rule.
  const handleStatusChange = async (order, status) => {
    if (saving || loading || sessionExpired || order.status !== 'pending') return;

    const action = status === 'completed' ? 'Complete' : 'Cancel';

    if (!window.confirm(
      `${action} order #${order.id}? This status change cannot be undone.`
    )) return;

    setSaving(true);
    setSuccess('');
    setUpdateError('');

    try {
      const result = await updateOrderStatus(order.id, status, token);
      let message = `Order #${order.id} marked as ${status}.`;

      if (result.notification_status === 'accepted') {
        message += ' Email accepted for sending.';
      } else if (result.notification_status === 'failed') {
        message += ' The order was updated, but email could not be sent.';
      } else if (result.notification_status === 'skipped') {
        message += ' No email was sent.';
      }

      setSuccess(message);
    } catch (err) {
      const statusCode = err.response?.status;

      if (statusCode === 401) {
        setSessionExpired(true);
        setUpdateError('Your session expired. Please log in again.');
      } else if (!statusCode || statusCode >= 500) {
        setUpdateError('Unable to confirm the update. Check the current order status before trying again.');
      } else {
        setUpdateError(err.response?.data?.message || 'Unable to update order.');
      }
    } finally {
      // Reload database values after every update attempt.
      setRefreshKey(previous => previous + 1);
      setSaving(false);
    }
  };

  const handleLoginAgain = () => {
    onLogout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="container py-5">
      <div className="bg-dark text-white rounded-3 p-4 mb-4 d-flex flex-wrap gap-3 justify-content-between align-items-center">
        <h1 className="h3 text-warning fw-bold mb-0">Manage Orders</h1>
        <Link to="/admin" className="btn btn-outline-light">
          Back to Dashboard
        </Link>
      </div>

      {success && <div className="alert alert-success" role="status">{success}</div>}
      {updateError && <div className="alert alert-danger" role="alert">{updateError}</div>}
      {sessionExpired && (
        <div className="alert alert-warning">
          Your session is no longer valid.
          <button className="btn btn-sm btn-warning fw-bold ms-2" onClick={handleLoginAgain}>
            Login again
          </button>
        </div>
      )}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3 p-md-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h5 fw-bold mb-0">Orders ({orders.length})</h2>
            <button
              className="btn btn-sm btn-outline-secondary"
              disabled={loading || saving || sessionExpired}
              onClick={() => setRefreshKey(previous => previous + 1)}
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="text-muted" role="status">Loading orders...</p>
          ) : error ? (
            <div className="alert alert-danger mb-0" role="alert">{error}</div>
          ) : orders.length === 0 ? (
            <p className="text-muted mb-0">No orders found.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(order => (
                    <tr key={order.id}>
                      <td>#{order.id}</td>
                      <td>{order.customer_name}</td>
                      <td className="text-nowrap">
                        {new Date(order.order_date).toLocaleDateString('en-GB')}
                      </td>
                      <td className="text-nowrap">{formatMoney(order.total_price)}</td>
                      <td>
                        <span className={`badge text-capitalize ${statusColor(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-2">
                          <button
                            className="btn btn-sm btn-outline-dark"
                            disabled={saving || sessionExpired}
                            onClick={() => setSelectedId(order.id)}
                          >
                            View
                          </button>
                          {order.status === 'pending' && (
                            <>
                              <button
                                className="btn btn-sm btn-outline-success"
                                disabled={saving || sessionExpired}
                                onClick={() => handleStatusChange(order, 'completed')}
                              >
                                Complete
                              </button>
                              <button
                                className="btn btn-sm btn-outline-danger"
                                disabled={saving || sessionExpired}
                                onClick={() => handleStatusChange(order, 'cancelled')}
                              >
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {saving && <p className="text-muted mt-3 mb-0" role="status">Updating order...</p>}
        </div>
      </div>

      {/* Display the products belonging to the selected order */}
      {selectedId !== null && (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-3 p-md-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 fw-bold mb-0">Order #{selectedId} Details</h2>
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setSelectedId(null)}
              >
                Close
              </button>
            </div>

            {detailsLoading ? (
              <p className="text-muted" role="status">Loading order details...</p>
            ) : detailsError ? (
              <div className="alert alert-danger" role="alert">{detailsError}</div>
            ) : details && details.id === selectedId ? (
              <>
                <p className="mb-1"><strong>Customer:</strong> {details.customer_name}</p>
                <p className="mb-3">
                  <strong>Status: </strong>
                  <span className={`badge text-capitalize ${statusColor(details.status)}`}>
                    {details.status}
                  </span>
                </p>
                <div className="table-responsive">
                  <table className="table align-middle">
                    <thead className="table-light">
                      <tr>
                        <th>Product</th>
                        <th>Size</th>
                        <th>Quantity</th>
                        <th>Unit Price</th>
                        <th>Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.items.map((item, index) => (
                        <tr key={index}>
                          <td>{item.product_name}</td>
                          <td>{item.selected_size}</td>
                          <td>{item.quantity}</td>
                          <td>{formatMoney(item.unit_price)}</td>
                          <td>{formatMoney(Number(item.unit_price) * item.quantity)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-end fw-bold mb-0">
                  Total: {formatMoney(details.total_price)}
                </p>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageOrders;
