import React, { useCallback, useEffect, useState } from "react";
import AdminLayout from "./AdminLayout";
import { LoadingState } from "../../components/StateBoxes";
import { catalogApi, getErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function ManageSkillsPage() {
  const { showError, showSuccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    categoryId: "",
    name: "",
    description: "",
    difficultyLevel: "Beginner"
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, skillRes] = await Promise.all([
        catalogApi.getCategories(),
        catalogApi.getSkills()
      ]);
      const catList = catRes.data.data.categories || [];
      setCategories(catList);
      setSkills(skillRes.data.data.skills || []);
      if (catList.length) {
        setForm((prev) => (prev.categoryId ? prev : { ...prev, categoryId: String(catList[0].category_id) }));
      }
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
      const payload = { ...form, categoryId: Number(form.categoryId) };
      if (editingId) {
        await catalogApi.updateSkill(editingId, payload);
        showSuccess("Skill updated.");
      } else {
        await catalogApi.createSkill(payload);
        showSuccess("Skill created.");
      }
      setEditingId(null);
      setForm((prev) => ({ ...prev, name: "", description: "", difficultyLevel: "Beginner" }));
      load();
    } catch (error) {
      showError(getErrorMessage(error));
    }
  }

  async function handleDelete(skill) {
    if (!window.confirm(`Delete skill "${skill.skill_name}"? Referenced skills cannot be deleted.`)) return;
    try {
      await catalogApi.deleteSkill(skill.skill_id);
      showSuccess("Skill deleted.");
      load();
    } catch (error) {
      showError(getErrorMessage(error));
    }
  }

  return (
    <AdminLayout>
      <h1 className="section-title">Manage Skills</h1>
      <p className="section-subtitle">Skills are joined with categories in SQLite and checked against MongoDB before deletion.</p>

      <form onSubmit={handleSubmit} className="card" style={{ marginBottom: "1.25rem" }}>
        <div className="grid grid-2">
          <div className="form-group">
            <label htmlFor="sk-cat">Category</label>
            <select
              id="sk-cat"
              className="select"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              {categories.map((c) => (
                <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="sk-name">Skill Name</label>
            <input
              id="sk-name"
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label htmlFor="sk-diff">Difficulty Level</label>
            <select
              id="sk-diff"
              className="select"
              value={form.difficultyLevel}
              onChange={(e) => setForm({ ...form, difficultyLevel: e.target.value })}
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="sk-desc">Description</label>
            <input
              id="sk-desc"
              className="input"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button type="submit" className="btn btn-primary btn-sm">
            {editingId ? "Update Skill" : "Add Skill"}
          </button>
          {editingId && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingId(null)}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <LoadingState text="Loading skills..." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Skill</th>
                <th>Category</th>
                <th>Difficulty</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {skills.map((s) => (
                <tr key={s.skill_id}>
                  <td>{s.skill_id}</td>
                  <td><strong>{s.skill_name}</strong></td>
                  <td>{s.category_name}</td>
                  <td><span className="badge badge-teal">{s.difficulty_level}</span></td>
                  <td style={{ display: "flex", gap: "0.45rem" }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setEditingId(s.skill_id);
                        setForm({
                          categoryId: String(s.category_id),
                          name: s.skill_name,
                          description: s.description || "",
                          difficultyLevel: s.difficulty_level || "Beginner"
                        });
                      }}
                    >
                      Edit
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(s)}>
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
