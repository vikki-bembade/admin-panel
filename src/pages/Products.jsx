import { useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

const CATEGORIES = ["Purifiers", "Dispensers", "Pumps", "Filters", "Spares"];
const initialForm = {
  name: "",
  category: "Purifiers",
  description: "",
  imageUrl: "",
  price: "",
  dealerPrice: "",
  stock: "",
  active: true,
};

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [statusFilter, setStatusFilter] = useState("All status");

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "products"),
      (snapshot) => {
        setProducts(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
        setLoading(false);
        setLoadError("");
      },
      (error) => {
        console.error("Products loading error:", error);
        setLoadError("Products could not be loaded. Check your connection or access.");
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const filteredProducts = useMemo(() => {
    const search = query.trim().toLowerCase();
    return products.filter((product) => {
      const matchesSearch = !search || [product.name, product.category, product.description]
        .some((value) => String(value || "").toLowerCase().includes(search));
      const matchesCategory = categoryFilter === "All categories" || product.category === categoryFilter;
      const matchesStatus = statusFilter === "All status" || (statusFilter === "Active" ? product.active !== false : product.active === false);
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, query, categoryFilter, statusFilter]);

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
  };

  const handleChange = (event) => {
    const { name, value, checked, type } = event.target;
    setForm((previous) => ({ ...previous, [name]: type === "checkbox" ? checked : value }));
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    if (
      !form.name.trim() || !Number.isFinite(Number(form.price)) || Number(form.price) <= 0 ||
      !Number.isFinite(Number(form.dealerPrice)) || Number(form.dealerPrice) <= 0 ||
      !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0
    ) {
      alert("Enter a product name, valid prices, and whole-number stock.");
      return;
    }

    const imageUrl = form.imageUrl.trim();
    if (imageUrl && !/^https:\/\//i.test(imageUrl)) {
      alert("Use a public HTTPS image URL.");
      return;
    }

    const productData = {
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim(),
      imageUrl,
      price: Number(form.price),
      dealerPrice: Number(form.dealerPrice),
      stock: Number(form.stock),
      active: form.active,
      updatedAt: serverTimestamp(),
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, "products", editingId), productData);
      } else {
        await addDoc(collection(db, "products"), { ...productData, createdAt: serverTimestamp() });
      }
      resetForm();
    } catch (error) {
      console.error("Product save failed:", error);
      alert(`Unable to save product: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const editProduct = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name || "",
      category: product.category || "Purifiers",
      description: product.description || "",
      imageUrl: product.imageUrl || "",
      price: String(product.price ?? ""),
      dealerPrice: String(product.dealerPrice ?? ""),
      stock: String(product.stock ?? ""),
      active: product.active !== false,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteProduct = async (id) => {
    if (!window.confirm("Delete this product from the catalog?")) return;
    try {
      await deleteDoc(doc(db, "products", id));
      if (editingId === id) resetForm();
    } catch (error) {
      console.error("Product delete failed:", error);
      alert(`Unable to delete product: ${error.message}`);
    }
  };

  const toggleStatus = async (product) => {
    try {
      await updateDoc(doc(db, "products", product.id), {
        active: product.active === false,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Product status update failed:", error);
      alert(`Unable to update product: ${error.message}`);
    }
  };

  const categories = [...new Set([...CATEGORIES, ...products.map((product) => product.category).filter(Boolean)])];

  return (
    <div className="management-view">
      <section className="content-card product-editor">
        <div className="panel-heading">
          <div>
            <h2>{editingId ? "Edit catalog item" : "Add a product"}</h2>
            <p>Keep customer and dealer pricing in sync with the mobile catalog.</p>
          </div>
          {editingId && <button className="button button-secondary" type="button" onClick={resetForm}>Cancel edit</button>}
        </div>
        <form onSubmit={saveProduct}>
          <div className="product-form-layout">
            <div className="form-grid">
              <div className="form-field form-field-full">
                <label htmlFor="product-name">Product name</label>
                <input id="product-name" className="form-control" name="name" value={form.name} onChange={handleChange} placeholder="e.g. Califnco RO purifier" required />
              </div>
              <div className="form-field">
                <label htmlFor="product-category">Category</label>
                <select id="product-category" className="form-control" name="category" value={form.category} onChange={handleChange}>
                  {!categories.includes(form.category) && <option value={form.category}>{form.category}</option>}
                  {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="product-image">Product image URL</label>
                <input id="product-image" className="form-control" type="url" name="imageUrl" value={form.imageUrl} onChange={handleChange} placeholder="https://…" />
              </div>
              <div className="form-field">
                <label htmlFor="product-price">Customer price (₹)</label>
                <input id="product-price" className="form-control" type="number" min="0.01" step="0.01" name="price" value={form.price} onChange={handleChange} placeholder="0.00" required />
              </div>
              <div className="form-field">
                <label htmlFor="dealer-price">Dealer price (₹)</label>
                <input id="dealer-price" className="form-control" type="number" min="0.01" step="0.01" name="dealerPrice" value={form.dealerPrice} onChange={handleChange} placeholder="0.00" required />
              </div>
              <div className="form-field">
                <label htmlFor="product-stock">Available stock</label>
                <input id="product-stock" className="form-control" type="number" min="0" step="1" name="stock" value={form.stock} onChange={handleChange} placeholder="0" required />
              </div>
              <div className="form-field">
                <label htmlFor="product-description">Description</label>
                <textarea id="product-description" className="form-control" name="description" value={form.description} onChange={handleChange} placeholder="Short product details" />
              </div>
            </div>
            <div className="form-field">
              <span className="form-label">Image preview</span>
              <div className="image-preview">
                {form.imageUrl.trim() ? <img src={form.imageUrl.trim()} alt={`${form.name || "Product"} preview`} /> : <span>Paste an HTTPS image URL to preview</span>}
              </div>
            </div>
          </div>
          <div className="form-actions">
            <label className="form-check"><input type="checkbox" name="active" checked={form.active} onChange={handleChange} /> Visible in catalog</label>
            <button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Add product"}</button>
          </div>
        </form>
      </section>

      <section className="content-card">
        <div className="panel-heading">
          <div><h2>Product catalog</h2><p>Manage listings, stock, and both price tiers.</p></div>
          <span className="toolbar-count">{filteredProducts.length} of {products.length} items</span>
        </div>
        <div className="toolbar">
          <div className="toolbar-left">
            <label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Search catalog" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" /></label>
          </div>
          <div className="toolbar-right">
            <select className="filter-select" aria-label="Filter category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
              <option>All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}
            </select>
            <select className="filter-select" aria-label="Filter status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option>All status</option><option>Active</option><option>Inactive</option>
            </select>
          </div>
        </div>
        {loadError && <div className="inline-alert" role="alert">{loadError}</div>}
        {loading ? <div className="table-empty"><span className="loading-spinner small" />Loading catalog…</div> : filteredProducts.length === 0 ? (
          <div className="table-empty"><span className="empty-illustration">◇</span><strong>{products.length ? "No matching products" : "No products yet"}</strong><span>{products.length ? "Try changing the search or filters." : "Add your first product above to start the catalog."}</span></div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>CUSTOMER</th><th>DEALER</th><th>STOCK</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
              <tbody>{filteredProducts.map((product) => (
                <tr key={product.id}>
                  <td><div className="table-product">{product.imageUrl ? <img src={product.imageUrl} alt="" loading="lazy" /> : <span className="product-placeholder">◇</span>}<span><strong>{product.name || "Unnamed product"}</strong><small>{product.description || "No description"}</small></span></div></td>
                  <td>{product.category || "—"}</td>
                  <td className="amount-cell">{formatCurrency(product.price)}</td>
                  <td>{formatCurrency(product.dealerPrice)}</td>
                  <td className={Number(product.stock || 0) < 5 ? "stock-low" : ""}>{product.stock ?? 0}</td>
                  <td><span className={`status-badge ${product.active === false ? "status-inactive" : "status-active"}`}>{product.active === false ? "Inactive" : "Active"}</span></td>
                  <td><div className="table-actions"><button className="small-button" onClick={() => editProduct(product)}>Edit</button><button className="small-button" onClick={() => toggleStatus(product)}>{product.active === false ? "Enable" : "Hide"}</button><button className="small-button small-button-danger" onClick={() => deleteProduct(product.id)}>Delete</button></div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Products;
