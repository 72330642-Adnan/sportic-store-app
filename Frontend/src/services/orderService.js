import api from './api';

// Create a new order for the logged-in customer
export async function createOrder(items, token) {
  const response = await api.post('/orders', { items }, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
}

// Get orders allowed for the current user
export async function getOrders(token, signal) {
  const response = await api.get('/orders', {
    signal,
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
}

// Get one order with its items
export async function getOrderById(id, token, signal) {
  const response = await api.get(`/orders/${encodeURIComponent(id)}`, {
    signal,
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
}

// Update the status of an order (admin only)
export async function updateOrderStatus(id, status, token) {
  const response = await api.put(
    `/orders/${encodeURIComponent(id)}/status`,
    { status },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data;
}
