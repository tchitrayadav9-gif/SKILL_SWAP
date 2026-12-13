import axios from "axios";

// Central Axios instance pointing to the Express backend API.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" }
});

// Automatically attach the JWT Bearer token to every request if signed in.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("skillswap-token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getErrorMessage(error) {
  return error?.response?.data?.message || error?.message || "Something went wrong. Please try again.";
}

// Organized API helpers used by React pages
export const authApi = {
  register: (payload) => api.post("/auth/register", payload),
  login: (payload) => api.post("/auth/login", payload),
  me: () => api.get("/auth/me")
};

export const catalogApi = {
  getCategories: () => api.get("/categories"),
  createCategory: (payload) => api.post("/categories", payload),
  updateCategory: (id, payload) => api.put(`/categories/${id}`, payload),
  deleteCategory: (id) => api.delete(`/categories/${id}`),
  getSkills: (params) => api.get("/skills", { params }),
  createSkill: (payload) => api.post("/skills", payload),
  updateSkill: (id, payload) => api.put(`/skills/${id}`, payload),
  deleteSkill: (id) => api.delete(`/skills/${id}`)
};

export const studentApi = {
  getMyProfile: () => api.get("/profile"),
  updateMyProfile: (payload) => api.put("/profile", payload),
  listStudents: (params) => api.get("/students", { params }),
  getMatches: (params) => api.get("/students/matches", { params }),
  getStudentById: (id) => api.get(`/students/${id}`)
};

export const swapApi = {
  create: (payload) => api.post("/swaps", payload),
  list: (params) => api.get("/swaps", { params }),
  getById: (id) => api.get(`/swaps/${id}`),
  accept: (id) => api.patch(`/swaps/${id}/accept`),
  reject: (id) => api.patch(`/swaps/${id}/reject`),
  cancel: (id) => api.patch(`/swaps/${id}/cancel`),
  updateSession: (id, payload) => api.patch(`/swaps/${id}/session`, payload),
  complete: (id) => api.patch(`/swaps/${id}/complete`)
};

export const reviewApi = {
  create: (payload) => api.post("/reviews", payload),
  getForStudent: (studentId) => api.get(`/reviews/student/${studentId}`)
};

export const noteApi = {
  list: (params) => api.get("/notes", { params }),
  upload: (formData) =>
    api.post("/notes/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" }
    }),
  download: (id) => api.get(`/notes/${id}/download`, { responseType: "blob" }),
  remove: (id) => api.delete(`/notes/${id}`)
};

export const adminApi = {
  getStats: () => api.get("/admin/stats"),
  listUsers: (params) => api.get("/admin/users", { params }),
  updateUserStatus: (id, payload) => api.patch(`/admin/users/${id}/status`, payload),
  listSwaps: (params) => api.get("/admin/swaps", { params }),
  moderateSwap: (id, payload) => api.patch(`/admin/swaps/${id}`, payload),
  listNotes: () => api.get("/admin/notes"),
  removeNote: (id) => api.delete(`/admin/notes/${id}`),
  importSkillsCsv: (formData) =>
    api.post("/admin/skills/import", formData, {
      headers: { "Content-Type": "multipart/form-data" }
    })
};

export const aiApi = {
  generateRoadmap: (payload) => api.post("/ai/roadmap", payload)
};

export default api;
