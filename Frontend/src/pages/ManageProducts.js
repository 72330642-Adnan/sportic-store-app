import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  getProducts,
  getProductImage,
  createProduct,
  updateProduct,
  deleteProduct
} from '../services/productService';

const categories = [
  { value: 'shoes', label: 'Shoes' },
  { value: 'jackets', label: 'Jackets' },
  { value: 't-shirts', label: 'T-Shirts' },
  { value: 'shorts', label: 'Shorts' },
  { value: 'pants', label: 'Pants' },
  { value: 'accessories', label: 'Gym Accessories' }
];

const emptyForm = {
  name: '',
  category: '',
  price: '',
  sizes: '',
  image: '',
  description: ''
};

// Validate the same product fields required by the backend.
function validateProduct(product) {
  if (!product.name || product.name.length > 150) {
    return 'Enter a product name (maximum 150 characters).';
  }

  if (!categories.some((category) => category.value === product.category)) {
    return 'Please select a category.';
  }

  if (
    !Number.isFinite(product.price) ||
    product.price <= 0 ||
    product.price > 99999999.99 ||
    Number(product.price.toFixed(2)) !== product.price
  ) {
    return 'Enter a positive price with no more than two decimal places.';
  }

  if (product.sizes.some((size) => !size || size.length > 30)) {
    return 'Enter valid sizes separated by commas (maximum 30 characters each).';
  }

  if (!product.image || product.image.length > 255) {
    return 'Enter an image path (maximum 255 characters).';
  }

  if (!product.description || product.description.length > 5000) {
    return 'Enter a description (maximum 5000 characters).';
  }

  return '';
}

function getErrorMessage(err, fallback) {
  if (err.response?.status === 401) {
    return 'Your session is no longer valid. Please log in again.';
  }

  if (err.response?.status === 403) {
    return 'Admin access required.';
  }

  return err.response?.data?.message || fallback;
}

function ManageProducts({ token, onLogout }) {
  const navigate = useNavigate();
  const formRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // READ products from the database.
  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      setLoading(true);
      setError('');

      try {
        const data = await getProducts(controller.signal);

        if (!controller.signal.aborted) {
          setProducts(data);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        setProducts([]);
        setError(getErrorMessage(err, 'Unable to load products.'));
        if (err.response?.status === 401) setSessionExpired(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadProducts();

    return () => controller.abort();
  }, [reloadKey]);

  const refreshProducts = () => {
    setLoading(true);
    setReloadKey((previous) => previous + 1);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  // Load the selected product into the edit form.
  const handleEdit = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      sizes: product.sizes.join(', '),
      image: product.image,
      description: product.description
    });
    setError('');
    setSuccess('');
    formRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // CREATE or UPDATE a product.
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const product = {
      name: form.name.trim(),
      category: form.category,
      price: Number(form.price),
      sizes: form.sizes.split(',').map((size) => size.trim()),
      image: form.image.trim(),
      description: form.description.trim()
    };

    const validationError = validateProduct(product);

    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);

    try {
      const result = editingId === null
        ? await createProduct(product, token)
        : await updateProduct(editingId, product, token);

      setSuccess(result.message);
      setSearch(product.name);
      resetForm();
      refreshProducts();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to save product.'));
      if (err.response?.status === 401) setSessionExpired(true);
    } finally {
      setSaving(false);
    }
  };

  // DELETE a product after confirmation.
  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) {
      return;
    }

    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const result = await deleteProduct(product.id, token);

      setSuccess(result.message);

      if (editingId === product.id) {
        resetForm();
      }

      refreshProducts();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to delete product.'));
      if (err.response?.status === 401) setSessionExpired(true);
    } finally {
      setSaving(false);
      formRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleLoginAgain = () => {
    onLogout();
    navigate('/login', { replace: true });
  };

  const searchText = search.trim().toLowerCase();

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(searchText) ||
    product.category.toLowerCase().includes(searchText) ||
    String(product.id).includes(searchText)
  );

  const disabled = loading || saving || sessionExpired;

  return (
    <div className="container py-5">
      <div className="bg-dark text-white rounded-3 p-4 mb-4 d-flex flex-wrap gap-3 justify-content-between align-items-center">
        <h1 className="h3 text-warning fw-bold mb-0">Manage Products</h1>
        <Link to="/admin" className="btn btn-outline-light btn-sm">
          Back to Dashboard
        </Link>
      </div>

      <section ref={formRef} className="card border-0 shadow-sm rounded-3 mb-4">
        <div className="card-body p-3 p-md-4">
          <h2 className="h5 fw-bold mb-3">
            {editingId === null ? 'Add Product' : `Edit Product #${editingId}`}
          </h2>

          {error && (
            <div className="alert alert-danger" role="alert">{error}</div>
          )}

          {success && (
            <div className="alert alert-success" role="status">{success}</div>
          )}

          {sessionExpired && (
            <button type="button" className="btn btn-warning mb-3" onClick={handleLoginAgain}>
              Login again
            </button>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <fieldset disabled={disabled}>
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label htmlFor="productName" className="form-label fw-bold">Name</label>
                  <input id="productName" name="name" className="form-control"
                    value={form.name} onChange={handleChange}
                    maxLength={150} required />
                </div>

                <div className="col-12 col-md-6">
                  <label htmlFor="productCategory" className="form-label fw-bold">Category</label>
                  <select id="productCategory" name="category" className="form-select"
                    value={form.category} onChange={handleChange} required>
                    <option value="">Select category</option>
                    {categories.map((category) => (
                      <option key={category.value} value={category.value}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12 col-md-6">
                  <label htmlFor="productPrice" className="form-label fw-bold">Price ($)</label>
                  <input id="productPrice" name="price" type="number"
                    min="0.01" max="99999999.99" step="0.01"
                    className="form-control" value={form.price}
                    onChange={handleChange} required />
                </div>

                <div className="col-12 col-md-6">
                  <label htmlFor="productSizes" className="form-label fw-bold">Sizes</label>
                  <input id="productSizes" name="sizes" className="form-control"
                    placeholder="S, M, L or 40, 41, 42"
                    value={form.sizes} onChange={handleChange} required />
                  <small className="text-muted">Separate sizes with commas.</small>
                </div>

                <div className="col-12">
                  <label htmlFor="productImage" className="form-label fw-bold">Image Path</label>
                  <input id="productImage" name="image" className="form-control"
                    placeholder="/images/id-1.jpeg" value={form.image}
                    onChange={handleChange} maxLength={255} required />
                  <small className="text-muted">
                    Use the path of an image in the public/images folder.
                  </small>
                </div>

                <div className="col-12">
                  <label htmlFor="productDescription" className="form-label fw-bold">Description</label>
                  <textarea id="productDescription" name="description" className="form-control"
                    rows={3} maxLength={5000} value={form.description}
                    onChange={handleChange} required />
                </div>

                <div className="col-12 d-flex flex-wrap gap-2">
                  <button type="submit" className="btn btn-warning fw-bold">
                    {saving ? 'Saving...' : editingId === null ? 'Add Product' : 'Save Changes'}
                  </button>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => {
                    resetForm();
                    setError('');
                    setSuccess('');
                  }}>
                    {editingId === null ? 'Clear' : 'Cancel Edit'}
                  </button>
                </div>
              </div>
            </fieldset>
          </form>
        </div>
      </section>

      <section className="card border-0 shadow-sm rounded-3">
        <div className="card-body p-3 p-md-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
            <h2 className="h5 fw-bold mb-0">Products ({products.length})</h2>
            <button className="btn btn-outline-dark btn-sm" type="button"
              onClick={refreshProducts} disabled={disabled}>
              Refresh
            </button>
          </div>

          <label htmlFor="searchProducts" className="form-label">Search products</label>
          <input id="searchProducts" className="form-control mb-3"
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, category or ID" />

          {loading ? (
            <p className="text-muted" role="status">Loading products...</p>
          ) : filteredProducts.length === 0 ? (
            <p className="text-muted mb-0">
              {error ? 'No products loaded.' : 'No matching products found.'}
            </p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">Product</th>
                    <th scope="col">Category</th>
                    <th scope="col">Price</th>
                    <th scope="col">Sizes</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => (
                    <tr key={product.id}>
                      <td>{product.id}</td>
                      <td>
                        <div className="d-flex align-items-center gap-2" style={{ minWidth: '180px' }}>
                          <img src={getProductImage(product.image)} alt=""
                            loading="lazy" className="rounded border"
                            width="48" height="48" style={{ objectFit: 'cover' }} />
                          <span className="fw-bold">{product.name}</span>
                        </div>
                      </td>
                      <td>{product.category}</td>
                      <td className="text-nowrap">${product.price.toFixed(2)}</td>
                      <td style={{ minWidth: '100px' }}>{product.sizes.join(', ')}</td>
                      <td>
                        <div className="d-flex gap-2">
                          <button type="button" className="btn btn-sm btn-outline-dark"
                            onClick={() => handleEdit(product)} disabled={disabled}>
                            Edit
                          </button>
                          <button type="button" className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDelete(product)} disabled={disabled}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default ManageProducts;
