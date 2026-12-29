import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getCustomerDashboard } from '../services/dashboardService';
import { getOrders, getOrderById } from '../services/orderService';

// Format database prices as US dollars
function formatMoney(value) {
  return Number(value).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD'
  });
}

// Use the same order status colors as the admin dashboard
function statusColor(status) {
  if (status === 'completed') return 'bg-success';
  if (status === 'cancelled') return 'bg-danger';
  if (status === 'pending') return 'bg-warning text-dark';
  return 'bg-secondary';
}

function CustomerDashboard({ token, onLogout }) {
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState('');
  const [detailsError, setDetailsError] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);

  // Load statistics and the customer's order history.
  // The backend uses the authenticated user ID.
  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      setLoading(true);
      setError('');
      setSessionExpired(false);
      setDashboard(null);
      setOrders([]);
      setSelectedId(null);

      try {
        const [stats, orderList] = await Promise.all([
          getCustomerDashboard(token, controller.signal),
          getOrders(token, controller.signal)
        ]);

        if (!controller.signal.aborted) {
          setDashboard(stats);
          setOrders(orderList);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        if (err.response?.status === 401) {
          setSessionExpired(true);
          setError('Your session expired. Please log in again.');
        } else {
          setError(err.response?.data?.message || 'Unable to load your orders.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadDashboard();

    return () => controller.abort();
  }, [token]);

  // Load details for one of the customer's own orders.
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
  }, [selectedId, token]);

  const handleLoginAgain = () => {
    onLogout();
    navigate('/login', { replace: true });
  };

  const statistics = dashboard ? [
    { label: 'Total Orders', value: dashboard.total_orders },
    { label: 'Pending Orders', value: dashboard.pending_orders, color: 'text-warning' },
    { label: 'Completed Orders', value: dashboard.completed_orders, color: 'text-success' },
    { label: 'Cancelled Orders', value: dashboard.cancelled_orders, color: 'text-danger' },
    {
      label: 'Total Spent',
      value: formatMoney(dashboard.total_spent),
      color: 'text-success',
      note: 'Completed orders only'
    }
  ] : [];

  return (
    <div className="container py-5">
      <div className="bg-dark text-white rounded-3 p-4 mb-4 d-flex flex-wrap gap-3 justify-content-between align-items-center">
        <div>
          <h1 className="h3 text-warning fw-bold mb-1">Customer Dashboard</h1>
          <p className="mb-0 text-white-50">My Orders</p>
        </div>
        <Link to="/shop" className="btn btn-warning fw-bold">
          Continue Shopping
        </Link>
      </div>

      {sessionExpired && (
        <div className="alert alert-warning" role="alert">
          Your session is no longer valid.
          <button
            className="btn btn-sm btn-warning fw-bold ms-2"
            onClick={handleLoginAgain}
          >
            Login again
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-muted text-center" role="status">Loading dashboard...</p>
      ) : error ? (
        <div className="alert alert-danger" role="alert">{error}</div>
      ) : dashboard && (
        <>
          {/* Customer statistics */}
          <div className="row g-3 mb-4">
            {statistics.map(stat => (
              <div className="col-6 col-md-4 col-xl" key={stat.label}>
                <div className="card h-100 border-0 shadow-sm">
                  <div className="card-body p-3">
                    <h2 className="h6 text-muted mb-2">{stat.label}</h2>
                    <p className={`fs-4 fw-bold text-break mb-0 ${stat.color || 'text-dark'}`}>
                      {stat.value}
                    </p>
                    {stat.note && <small className="text-muted">{stat.note}</small>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* All orders belonging to the current customer */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-3 p-md-4">
              <h2 className="h5 fw-bold mb-3">My Orders ({orders.length})</h2>

              {orders.length === 0 ? (
                <div className="text-center py-3">
                  <p className="text-muted">You have not placed any orders yet.</p>
                  <Link to="/shop" className="btn btn-outline-dark">Go to Shop</Link>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th scope="col">Order ID</th>
                        <th scope="col">Date</th>
                        <th scope="col">Total</th>
                        <th scope="col">Status</th>
                        <th scope="col">Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map(order => (
                        <tr key={order.id}>
                          <td>#{order.id}</td>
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
                            <button
                              className="btn btn-sm btn-outline-dark"
                              disabled={sessionExpired}
                              onClick={() => setSelectedId(order.id)}
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Selected order products and quantities */}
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
                    <div className="mb-3">
                      <strong>Status: </strong>
                      <span className={`badge text-capitalize ${statusColor(details.status)}`}>
                        {details.status}
                      </span>
                    </div>
                    <div className="table-responsive">
                      <table className="table align-middle">
                        <thead className="table-light">
                          <tr>
                            <th scope="col">Product</th>
                            <th scope="col">Size</th>
                            <th scope="col">Quantity</th>
                            <th scope="col">Unit Price</th>
                            <th scope="col">Subtotal</th>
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
        </>
      )}
    </div>
  );
}

export default CustomerDashboard;
