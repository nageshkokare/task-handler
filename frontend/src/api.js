const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.detail || Object.entries(data).map(([key, value]) =>
      `${key}: ${Array.isArray(value) ? value.join(", ") : value}`
    ).join(" | ") || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data;
}

export const taskApi = {
  list: () => request("/tasks/"),
  create: (task) => request("/tasks/", { method: "POST", body: JSON.stringify(task) }),
  update: (id, task) => request(`/tasks/${id}/`, { method: "PATCH", body: JSON.stringify(task) }),
  remove: (id) => request(`/tasks/${id}/`, { method: "DELETE" }),
};
