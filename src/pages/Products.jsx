
import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

const initialForm = {
  name: "",
  category: "RO",
  description: "",
  imageUrl: "",
  price: "",
  dealerPrice: "",
  stock: "",
  active: true,
};

function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "products"),
      (snapshot) => {
        setProducts(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );
        setLoading(false);
      },
      (error) => {
        console.error(error);
        setLoading(false);
        alert("Failed to load products: " + error.message);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
  };

  const saveProduct = async (e) => {
    e.preventDefault();

    if (
      !form.name.trim() ||
      !Number.isFinite(Number(form.price)) ||
      Number(form.price) <= 0 ||
      !Number.isFinite(Number(form.dealerPrice)) ||
      Number(form.dealerPrice) <= 0 ||
      !Number.isInteger(Number(form.stock)) ||
      Number(form.stock) < 0
    ) {
      alert("Please enter valid product details.");
      return;
    }

    const imageUrl = form.imageUrl.trim();
    if (imageUrl && !/^https:\/\//i.test(imageUrl)) {
      alert("Please enter a public HTTPS image URL.");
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
        alert("Product updated successfully!");
      } else {
        await addDoc(collection(db, "products"), {
          ...productData,
          createdAt: serverTimestamp(),
        });
        alert("Product added successfully!");
      }

      resetForm();
    } catch (error) {
      console.error(error);
      alert("Failed to save product: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  const editProduct = (product) => {
    setEditingId(product.id);

    setForm({
      name: product.name || "",
      category: product.category || "RO",
      description: product.description || "",
      imageUrl: product.imageUrl || "",
      price: String(product.price ?? ""),
      dealerPrice: String(product.dealerPrice ?? ""),
      stock: String(product.stock ?? ""),
      active: product.active ?? true,
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteProduct = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      await deleteDoc(doc(db, "products", id));
      alert("Product deleted successfully!");

      if (editingId === id) {
        resetForm();
      }
    } catch (error) {
      console.error(error);
      alert("Failed to delete product: " + error.message);
    }
  };

  const toggleStatus = async (product) => {
    try {
      await updateDoc(doc(db, "products", product.id), {
        active: !product.active,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error(error);
      alert("Failed to update product: " + error.message);
    }
  };

  return (
    <div style={{ padding: "25px" }}>
      <h2>Product Management</h2>

      <h3>{editingId ? "Edit Product" : "Add New Product"}</h3>

      <form onSubmit={saveProduct}>
        <input
          name="name"
          placeholder="Product Name"
          value={form.name}
          onChange={handleChange}
          required
        />

        <select
          name="category"
          value={form.category}
          onChange={handleChange}
        >
          <option value="RO">RO</option>
          <option value="UV">UV</option>
          <option value="UF">UF</option>
          <option value="Accessories">Accessories</option>
        </select>

        <input
          name="description"
          placeholder="Description"
          value={form.description}
          onChange={handleChange}
        />

        <input
          type="url"
          name="imageUrl"
          placeholder="Public HTTPS product image URL"
          value={form.imageUrl}
          onChange={handleChange}
        />

        {form.imageUrl.trim() && (
          <div>
            <img
              src={form.imageUrl.trim()}
              alt={`${form.name || "Product"} preview`}
              style={{ width: 96, height: 96, objectFit: "contain" }}
            />
          </div>
        )}

        <input
          type="number"
          name="price"
          placeholder="Customer Price"
          value={form.price}
          onChange={handleChange}
          min="0.01"
          step="0.01"
          required
        />

        <input
          type="number"
          name="dealerPrice"
          placeholder="Dealer Price"
          value={form.dealerPrice}
          onChange={handleChange}
          min="0.01"
          step="0.01"
          required
        />

        <input
          type="number"
          name="stock"
          placeholder="Stock"
          value={form.stock}
          onChange={handleChange}
          min="0"
          step="1"
          required
        />

        <button type="submit" disabled={saving}>
          {saving
            ? "Saving..."
            : editingId
              ? "Update Product"
              : "Add Product"}
        </button>

        {editingId && (
          <button type="button" onClick={resetForm}>
            Cancel Edit
          </button>
        )}
      </form>

      <hr />

      <h3>Products ({products.length})</h3>

      {loading ? (
        <p>Loading products...</p>
      ) : products.length === 0 ? (
        <p>No products found. Add your first product.</p>
      ) : (
        <table border="1" cellPadding="10">
          <thead>
            <tr>
              <th>Name</th>
              <th>Image</th>
              <th>Category</th>
              <th>Customer Price</th>
              <th>Dealer Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>{product.name}</td>
                <td>
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      loading="lazy"
                      style={{ width: 64, height: 64, objectFit: "contain" }}
                    />
                  ) : (
                    "No image"
                  )}
                </td>
                <td>{product.category}</td>
                <td>₹{product.price}</td>
                <td>₹{product.dealerPrice}</td>
                <td>{product.stock}</td>
                <td>{product.active ? "Active" : "Inactive"}</td>
                <td>
                  <button onClick={() => editProduct(product)}>
                    Edit
                  </button>

                  <button onClick={() => toggleStatus(product)}>
                    Toggle Status
                  </button>

                  <button onClick={() => deleteProduct(product.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default Products;
