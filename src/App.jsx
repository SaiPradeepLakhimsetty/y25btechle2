import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5000/api/products";

const INITIAL_FORM = {
  product_id: "",
  product_name: "",
  category: "Electronics",
  unit_price: "",
  quantity: "",
};

const CATEGORIES = ["Electronics", "Groceries", "Stationery", "Apparel", "Hardware"];

export default function App() {
  const [products, setProducts] = useState([]);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchProducts = async (category = selectedCategory) => {
    setLoading(true);
    setErrorMessage("");
    try {
      const query =
        category && category !== "All"
          ? `?category=${encodeURIComponent(category)}`
          : "";
      const res = await fetch(`${API_URL}${query}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load products");
      setProducts(data);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts(selectedCategory);
  }, [selectedCategory]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage("");
    setErrorMessage("");

    const payload = {
      product_id: formData.product_id,
      product_name: formData.product_name,
      category: formData.category,
      unit_price: Number(formData.unit_price),
      quantity: Number(formData.quantity),
    };

    try {
      const url = editingId ? `${API_URL}/${editingId}` : API_URL;
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Operation failed");

      setStatusMessage(
        editingId ? "Product updated successfully." : "Product added to inventory."
      );
      setFormData(INITIAL_FORM);
      setEditingId(null);
      await fetchProducts(selectedCategory);
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setFormData({
      product_id: item.product_id,
      product_name: item.product_name,
      category: item.category,
      unit_price: String(item.unit_price),
      quantity: String(item.quantity),
    });
    setStatusMessage("");
    setErrorMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setFormData(INITIAL_FORM);
  };

  const handleDelete = async (id) => {
    setStatusMessage("");
    setErrorMessage("");
    try {
      const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");

      setStatusMessage("Product removed from inventory.");
      if (editingId === id) handleCancelEdit();
      await fetchProducts(selectedCategory);
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (item) =>
        item.product_id.toLowerCase().includes(q) ||
        item.product_name.toLowerCase().includes(q)
    );
  }, [products, searchTerm]);

  const totalInventoryValue = useMemo(() => {
    return products.reduce(
      (sum, item) => sum + Number(item.unit_price) * Number(item.quantity),
      0
    );
  }, [products]);

  const lowStockCount = useMemo(() => {
    return products.filter((item) => Number(item.quantity) < 5).length;
  }, [products]);

  return (
    <div className={`app-wrapper ${darkMode ? "dark" : "light"}`}>
      <nav className="navbar">
        <div className="nav-inner">
          <div className="brand">
            <div className="brand-icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
              </svg>
            </div>
            <div>
              <h1>StockPulse Inventory</h1>
              <span>Real-time Product &amp; Stock Control</span>
            </div>
          </div>

          <button
            type="button"
            className="theme-toggle"
            onClick={() => setDarkMode((prev) => !prev)}
            aria-label="Toggle color theme"
          >
            {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
          </button>
        </div>
      </nav>

      <main className="container">
        {/* KPI Summary Cards */}
        <section className="summary-grid">
          <div className="stat-card accent-blue">
            <div className="stat-header">
              <span className="stat-label">Total Inventory Value</span>
              <span className="stat-chip blue">Valuation</span>
            </div>
            <strong className="stat-value">
              ₹{totalInventoryValue.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>
            <span className="stat-sub">Across {products.length} listed SKU(s)</span>
          </div>

          <div className="stat-card accent-green">
            <div className="stat-header">
              <span className="stat-label">Active Products</span>
              <span className="stat-chip green">Catalog</span>
            </div>
            <strong className="stat-value">{products.length}</strong>
            <span className="stat-sub">
              Category: <b>{selectedCategory}</b>
            </span>
          </div>

          <div className="stat-card accent-red">
            <div className="stat-header">
              <span className="stat-label">Low Stock Alerts</span>
              <span className="stat-chip red">&lt; 5 Units</span>
            </div>
            <strong className="stat-value">{lowStockCount}</strong>
            <span className="stat-sub">
              {lowStockCount > 0 ? "Restock recommended soon" : "All stock levels healthy"}
            </span>
          </div>
        </section>

        {/* Notifications */}
        {statusMessage && (
          <div className="toast success">
            <span>✓ {statusMessage}</span>
            <button type="button" onClick={() => setStatusMessage("")}>×</button>
          </div>
        )}
        {errorMessage && (
          <div className="toast error">
            <span>! {errorMessage}</span>
            <button type="button" onClick={() => setErrorMessage("")}>×</button>
          </div>
        )}

        {/* Product Form Card */}
        <section className={`panel form-panel ${editingId ? "editing-mode" : ""}`}>
          <div className="panel-header">
            <div>
              <h2>{editingId ? "Edit Product Details" : "Add New Product"}</h2>
              <p>
                {editingId
                  ? "Modify product fields below and save your updates."
                  : "Enter product details to register a new item in stock."}
              </p>
            </div>
            {editingId && <span className="edit-pill">Editing Mode</span>}
          </div>

          <form onSubmit={handleSubmit} className="product-form">
            <div className="field">
              <label htmlFor="product_id">Product ID</label>
              <input
                id="product_id"
                name="product_id"
                type="text"
                placeholder="PRD-101"
                value={formData.product_id}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="product_name">Product Name</label>
              <input
                id="product_name"
                name="product_name"
                type="text"
                placeholder="Mechanical Keyboard"
                value={formData.product_name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="unit_price">Unit Price (₹)</label>
              <input
                id="unit_price"
                name="unit_price"
                type="number"
                step="0.01"
                min="0"
                placeholder="1499.00"
                value={formData.unit_price}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="quantity">Quantity</label>
              <input
                id="quantity"
                name="quantity"
                type="number"
                min="0"
                placeholder="10"
                value={formData.quantity}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                {editingId ? "Update Product" : "+ Add Product"}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleCancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Inventory Table Card */}
        <section className="panel">
          <div className="table-header-bar">
            <div>
              <h2>Product Directory</h2>
              <p>Showing {filteredProducts.length} item(s)</p>
            </div>

            <div className="controls-group">
              <input
                type="text"
                className="search-input"
                placeholder="Search ID or name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <select
                aria-label="Filter by category"
                className="category-select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Category Pills */}
          <div className="category-pills">
            {["All", ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                className={`pill-btn ${selectedCategory === cat ? "active" : ""}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="empty-state">Loading inventory data...</div>
          ) : (
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Product ID</th>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th>Unit Price</th>
                    <th>Stock Qty</th>
                    <th>Total Value</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="empty-state">
                        No matching products found. Add one using the form above!
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((item) => {
                      const isLowStock = Number(item.quantity) < 5;
                      const lineTotal =
                        Number(item.unit_price) * Number(item.quantity);

                      return (
                        <tr
                          key={item.id}
                          className={isLowStock ? "low-stock-row" : ""}
                        >
                          <td>
                            <span className="sku-code">{item.product_id}</span>
                          </td>
                          <td className="product-name-cell">
                            {item.product_name}
                          </td>
                          <td>
                            <span className={`cat-badge cat-${item.category.toLowerCase()}`}>
                              {item.category}
                            </span>
                          </td>
                          <td className="num-cell">
                            ₹{Number(item.unit_price).toFixed(2)}
                          </td>
                          <td>
                            <div className="qty-wrap">
                              <span className={`qty-num ${isLowStock ? "danger" : ""}`}>
                                {item.quantity}
                              </span>
                              {isLowStock && (
                                <span className="low-badge">Low Stock</span>
                              )}
                            </div>
                          </td>
                          <td className="num-cell total-cell">
                            ₹{lineTotal.toFixed(2)}
                          </td>
                          <td>
                            <div className="action-buttons">
                              <button
                                type="button"
                                className="btn-action edit"
                                onClick={() => handleEdit(item)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn-action delete"
                                onClick={() => handleDelete(item.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}