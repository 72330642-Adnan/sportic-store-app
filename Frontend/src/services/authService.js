import api from "./api";

// Register a new customer
export async function registerUser(full_name, email, password) {
  const response = await api.post("/auth/register", {
    full_name: full_name.trim(),
    email: email.trim().toLowerCase(),
    password
  });

  return response.data;
}

// Login as a customer or admin
export async function loginUser(email, password) {
  const response = await api.post("/auth/login", {
    email: email.trim().toLowerCase(),
    password
  });

  return response.data;
}
