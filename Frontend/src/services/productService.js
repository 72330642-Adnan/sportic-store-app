import api from "./api";

// Convert database values to frontend-friendly values
function normalizeProduct(product) {
  let sizes = product.sizes;

  if (typeof sizes === "string") {
    try {
      sizes = JSON.parse(sizes);
    } catch {
      sizes = [];
    }
  }

  return {
    ...product,
    price: Number(product.price),
    sizes: Array.isArray(sizes) ? sizes.map(String) : []
  };
}

// Get all products from the backend
export async function getProducts(signal) {
  const response = await api.get("/products", { signal });
  return response.data.map(normalizeProduct);
}

// Get a single product by ID
export async function getProductById(id, signal) {
  const response = await api.get(`/products/${encodeURIComponent(id)}`, { signal });
  return normalizeProduct(response.data);
}

// Resolve bundled product images for local and deployed builds
export function getProductImage(image) {
  const publicUrl = (process.env.PUBLIC_URL || "").replace(/\/$/, "");

  if (image.startsWith("/images/")) {
    return publicUrl + image;
  }

  if (image.startsWith("images/")) {
    return publicUrl + "/" + image;
  }

  return image;
}

// Add a product as an admin
export async function createProduct(product, token) {
  const response = await api.post("/products", product, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
}

// Update a product as an admin
export async function updateProduct(id, product, token) {
  const response = await api.put(`/products/${encodeURIComponent(id)}`, product, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
}

// Delete a product as an admin
export async function deleteProduct(id, token) {
  const response = await api.delete(`/products/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
}
