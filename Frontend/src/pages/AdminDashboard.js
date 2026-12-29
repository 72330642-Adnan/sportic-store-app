import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getAdminDashboard } from '../services/dashboardService';

// Format database prices as US dollars
function formatMoney(value) {
  const amount = Number(value);

  if (value == null || !Number.isFinite(amount)) return '—';

  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD'
  });
}

// Choose a Bootstrap color based on order status
function statusColor(status) {
  if (status === 'completed') return 'bg-success';
  if (status === 'cancelled') return 'bg-danger';
  if (status === 'pending') return 'bg-warning text-dark';
  return 'bg-secondary';
}

function AdminDashboard({ token, onLogout }) {
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);

  // Load dashboard data from the protected backend endpoint
  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      setLoading(true);
      setError('');
      setDashboard(null);
      setSessionExpired(false);

      try {
        const data = await getAdminDashboard(token, controller.signal);

        if (!controller.signal.aborted) {
          setDashboard(data);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        if (err.response?.status === 401) {
          setSessionExpired(true);
          setError('Your session is no longer valid. Please log in again.');
        } else if (err.response?.status === 403) {
          setError('Admin access required.');
        } else {
          setError(
            err.response?.data?.message ||
            'Unable to load the dashboard. Please try again.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => controller.abort();
  }, [token]);

  const handleLoginAgain = () => {
    onLogout();
    navigate('/login', { replace: true });
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <p className="text-muted" role="status">Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger" role="alert">{error}</div>
        {sessionExpired ? (
          <button className="btn btn-warning fw-bold" onClick={handleLoginAgain}>
            Login again
          </button>
        ) : (
          <Link to="/" className="btn btn-dark">Back to Home</Link>
        )}
      </div>
    );
  }

  if (!dashboard) return null;

  // All statistics come from the database, not hardcoded values
  const statistics = [
    { label: 'Total Products', value: dashboard.total_products },
    { label: 'Total Customers', value: dashboard.total_customers },
    { label: 'Total Orders', value: dashboard.total_orders },
    { label: 'Pending Orders', value: dashboard.pending_orders, color: 'text-warning' },
    { label: 'Completed Orders', value: dashboard.completed_orders, color: 'text-success' },
    { label: 'Cancelled Orders', value: dashboard.cancelled_orders, color: 'text-danger' },
    {
      label: 'Total Revenue',
      value: formatMoney(dashboard.total_revenue),
      color: 'text-success',
      note: 'Completed orders only'
    }
  ];

  const recentOrders = Array.isArray(dashboard.recent_orders)
    ? dashboard.recent_orders
    : [];

  return (
    <div className="container py-5">
      <div className="bg-dark text-white rounded-3 p-4 mb-4 d-flex flex-wrap gap-3 justify-content-between align-items-center">
        <div>
          <h1 className="h3 text-warning fw-bold mb-1">Admin Dashboard</h1>
          <p className="mb-0 text-white-50">Sportic Store overview</p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <Link to="/admin/products" className="btn btn-warning fw-bold">
            Manage Products
          </Link>
          <Link to="/admin/orders" className="btn btn-warning fw-bold">
            Manage Orders
          </Link>
        </div>
      </div>

      {/* Dashboard statistics */}
      <div className="row g-3 mb-4">
        {statistics.map((stat) => (
          <div className="col-6 col-md-4 col-xl-3" key={stat.label}>
            <div className="card h-100 border-0 shadow-sm">
              <div className="card-body p-3 p-md-4">
                <h2 className="h6 text-muted mb-2">{stat.label}</h2>
                <p className={`fs-4 fw-bold text-break mb-0 ${stat.color || 'text-dark'}`}>
                  {stat.value ?? '—'}
                </p>
                {stat.note && (
                  <small className="text-muted">{stat.note}</small>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Latest five orders returned by the backend */}
      <div className="card border-0 shadow-sm rounded-3">
        <div className="card-body p-3 p-md-4">
          <h2 className="h5 fw-bold mb-3">Recent Orders</h2>

          {recentOrders.length === 0 ? (
            <p className="text-muted mb-0">No orders found.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th scope="col">Order ID</th>
                    <th scope="col">Customer</th>
                    <th scope="col">Date</th>
                    <th scope="col">Total</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
