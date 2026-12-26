import { useEffect, useMemo, useState } from "react";
import { Check, ClipboardList, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { taskApi } from "./api";

const EMPTY_FORM = { title: "", description: "", status: "todo", due_date: "" };
const STATUS_LABELS = { todo: "To do", in_progress: "In progress", done: "Done" };

function TaskForm({ initialTask, onSave, onCancel, saving }) {
  const [form, setForm] = useState(initialTask || EMPTY_FORM);
  const [error, setError] = useState("");

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!form.title.trim()) {
      setError("Please enter a task title.");
      return;
    }
    try {
      await onSave({
        title: form.title.trim(),
        description: form.description,
        status: form.status,
        due_date: form.due_date || null,
      });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="task-form" onSubmit={submit}>
      <label>
        Task title
        <input name="title" value={form.title} onChange={change} maxLength="200" required placeholder="e.g. Configure Nginx" />
      </label>
      <label>
        Description
        <textarea name="description" value={form.description} onChange={change} rows="3" placeholder="Add a few details..." />
      </label>
      <div className="form-grid">
        <label>
          Status
          <select name="status" value={form.status} onChange={change}>
            <option value="todo">To do</option>
            <option value="in_progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </label>
        <label>
          Due date
          <input type="date" name="due_date" value={form.due_date || ""} onChange={change} />
        </label>
      </div>
      {error && <p className="form-error">{error}</p>}
      <div className="form-actions">
        <button className="button button-ghost" type="button" onClick={onCancel}>Cancel</button>
        <button className="button button-primary" type="submit" disabled={saving}>
          {saving ? "Saving..." : initialTask ? "Save changes" : "Create task"}
        </button>
      </div>
    </form>
  );
}

function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [editingTask, setEditingTask] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  async function loadTasks() {
    setLoading(true);
    setError("");
    try {
      const data = await taskApi.list();
      setTasks(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadTasks(); }, []);

  const visibleTasks = useMemo(() => tasks.filter((task) => {
    const matchesFilter = filter === "all" || task.status === filter;
    const text = `${task.title} ${task.description}`.toLowerCase();
    return matchesFilter && text.includes(query.toLowerCase());
  }), [tasks, filter, query]);

  const counts = useMemo(() => ({
    all: tasks.length,
    todo: tasks.filter((task) => task.status === "todo").length,
    in_progress: tasks.filter((task) => task.status === "in_progress").length,
    done: tasks.filter((task) => task.status === "done").length,
  }), [tasks]);

  async function saveTask(payload) {
    setSaving(true);
    try {
      if (editingTask) await taskApi.update(editingTask.id, payload);
      else await taskApi.create(payload);
      setShowForm(false);
      setEditingTask(null);
      await loadTasks();
    } finally {
      setSaving(false);
    }
  }

  async function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    try {
      await taskApi.remove(task.id);
      setTasks((current) => current.filter((item) => item.id !== task.id));
    } catch (err) {
      setError(err.message);
    }
  }

  function startCreate() {
    setEditingTask(null);
    setShowForm(true);
  }

  function startEdit(task) {
    setEditingTask({ ...task, due_date: task.due_date || "" });
    setShowForm(true);
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-icon"><ClipboardList size={21} /></span>
          <span>Taskflow</span>
        </a>
        <span className="topbar-note">Simple work. Clear progress.</span>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">YOUR WORKSPACE</p>
          <h1>Manage your tasks</h1>
          <p className="hero-copy">Keep track of what needs to get done.</p>
        </div>
        <button className="button button-primary add-button" onClick={startCreate}>
          <Plus size={18} /> New task
        </button>
      </section>

      <section className="stats-grid" aria-label="Task summary">
        <div className="stat-card"><span>Total tasks</span><strong>{counts.all}</strong></div>
        <div className="stat-card"><span>To do</span><strong>{counts.todo}</strong></div>
        <div className="stat-card"><span>In progress</span><strong>{counts.in_progress}</strong></div>
        <div className="stat-card"><span>Completed</span><strong>{counts.done}</strong></div>
      </section>

      {showForm && (
        <section className="panel form-panel">
          <div className="panel-heading">
            <div><p className="eyebrow">{editingTask ? "UPDATE TASK" : "NEW TASK"}</p><h2>{editingTask ? "Edit task" : "Create a task"}</h2></div>
            <button className="icon-button" onClick={() => { setShowForm(false); setEditingTask(null); }} aria-label="Close form"><X size={19} /></button>
          </div>
          <TaskForm key={editingTask?.id || "new"} initialTask={editingTask} onSave={saveTask} onCancel={() => { setShowForm(false); setEditingTask(null); }} saving={saving} />
        </section>
      )}

      <section className="panel task-panel">
        <div className="list-heading">
          <div><p className="eyebrow">OVERVIEW</p><h2>Your tasks <span className="count-pill">{visibleTasks.length}</span></h2></div>
          <button className="icon-button" onClick={loadTasks} title="Refresh tasks" aria-label="Refresh tasks"><RefreshCw size={18} /></button>
        </div>

        <div className="toolbar">
          <div className="search-box"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tasks..." /></div>
          <select className="filter-select" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter tasks">
            <option value="all">All statuses</option>
            <option value="todo">To do</option>
            <option value="in_progress">In progress</option>
            <option value="done">Completed</option>
          </select>
        </div>

        {error && <div className="error-banner">{error}</div>}
        {loading ? <div className="empty-state">Loading tasks...</div> :
          visibleTasks.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon"><ClipboardList size={26} /></span>
              <h3>{tasks.length === 0 ? "Nothing here yet" : "No matching tasks"}</h3>
              <p>{tasks.length === 0 ? "Create your first task and it will appear here." : "Try another search or status filter."}</p>
              {tasks.length === 0 && <button className="button button-primary" onClick={startCreate}><Plus size={17} /> Create your first task</button>}
            </div>
          ) : (
            <div className="task-list">
              {visibleTasks.map((task) => (
                <article className="task-row" key={task.id}>
                  <div className={`status-mark ${task.status}`} aria-hidden="true">{task.status === "done" && <Check size={14} />}</div>
                  <div className="task-content">
                    <h3 className={task.status === "done" ? "completed-title" : ""}>{task.title}</h3>
                    {task.description && <p>{task.description}</p>}
                    <div className="task-meta">
                      <span className={`status-badge ${task.status}`}>{STATUS_LABELS[task.status]}</span>
                      {task.due_date && <span>Due {new Date(`${task.due_date}T00:00:00`).toLocaleDateString()}</span>}
                    </div>
                  </div>
                  <div className="task-actions">
                    <button className="icon-button" onClick={() => startEdit(task)} title="Edit task" aria-label={`Edit ${task.title}`}><Pencil size={17} /></button>
                    <button className="icon-button danger-hover" onClick={() => deleteTask(task)} title="Delete task" aria-label={`Delete ${task.title}`}><Trash2 size={17} /></button>
                  </div>
                </article>
              ))}
            </div>
          )
        }
      </section>
      <footer>Taskflow <span>•</span> A simple task management workspace</footer>
    </main>
  );
}

export default App;
