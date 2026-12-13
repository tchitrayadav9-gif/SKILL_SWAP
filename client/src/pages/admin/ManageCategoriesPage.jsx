import React, { useCallback, useEffect, useState } from "react";
import AdminLayout from "./AdminLayout";
import { LoadingState } from "../../components/StateBoxes";
import { catalogApi, getErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function ManageCategoriesPage() {
  const { showError, showSuccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await catalogApi.getCategories();
      setCategories(res.data.data.categories || []);
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      if (editingId) {
        await catalogApi.updateCategory(editingId, { name, description });
        showSuccess("Category updated.");
      } else {
        await catalogApi.createCategory({ name, description });
        showSuccess("Category created.");
      }
      setName("");
      setDescription("");
      setEditingId(null);
      load();
    } catch (error) {
      showError(getErrorMessage(error));
    }
  }

  async function handleDelete(category) {
    if (!window.confirm(`Delete category "${category.category_name}"?`)) return;
    try {
      await catalogApi.deleteCategory(category.category_id);
      showSuccess("Category deleted.");
      load();
    } catch (error) {
      showError(getErrorMessage(error));
    }
  }

  return (
    <AdminLayout>
      <h1 className="section-title">Manage Skill Categories</h1>
      <p className="section-subtitle">Stored in the SQLite categories table.</p>

      <form onSubmit={handleSubmit} className="card" style={{ marginBottom: "1.25rem" }}>
        <div className="grid grid-2">
          <div className="form-group">
            <label htmlFor="cat-name">Category Name</label>
            <input id="cat-name" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="cat-desc">Description</label>
            <input id="cat-desc" className="input" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button type="submit" className="btn btn-primary btn-sm">
            {editingId ? "Update Category" : "Add Category"}
          </button>
          {editingId && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => { setEditingId(null); setName(""); setDescription(""); }}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <LoadingState text="Loading categories..." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Category</th>
                <th>Description</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.category_id}>
                  <td>{c.category_id}</td>
                  <td><strong>{c.category_name}</strong></td>
                  <td>{c.description || "—"}</td>
                  <td style={{ display: "flex", gap: "0.45rem" }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setEditingId(c.category_id);
                        setName(c.category_name);
                        setDescription(c.description || "");
                      }}
                    >
                      Edit
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(c)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
