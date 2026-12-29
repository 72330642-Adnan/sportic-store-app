import api from './api';

// Fetch dashboard statistics for an authenticated admin
export async function getAdminDashboard(token, signal) {
  const response = await api.get('/dashboard/admin', {
    headers: {
      Authorization: `Bearer ${token}`
    },
    signal
  });

  return response.data;
}

// Fetch dashboard statistics for an authenticated customer
export async function getCustomerDashboard(token, signal) {
  const response = await api.get('/dashboard/customer', {
    headers: {
      Authorization: `Bearer ${token}`
    },
    signal
  });

  return response.data;
}
