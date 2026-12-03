import { useEffect, useState, useRef } from "react";
import "./App.css";

const API_URL = `${import.meta.env.VITE_API_URL}/api/tasks`;

function Dashboard({ user, token, onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [filter, setFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  // Common headers for authenticated requests
  const getHeaders = (json = false) => ({
    ...(json ? { "Content-Type": "application/json" } : {}),
    Authorization: `Bearer ${token}`,
  });

  // Fetch tasks
  const fetchTasks = async () => {
    try {
      setLoading(true);

      const response = await fetch(API_URL, {
        headers: getHeaders(),
      });

      if (response.status === 401) {
        setMessage("Session expired. Please login again.");
        onLogout();
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to fetch tasks");
      }

      const data = await response.json();
      setTasks(data);
    } catch (error) {
      console.error("Fetch error:", error);
      setMessage("Unable to load tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchTasks();
    } else {
      onLogout();
    }
  }, [token]);

  // Add task
  const addTask = async (e) => {
    e.preventDefault();

    if (!title.trim()) return;

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        onLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Failed to add task");
      }

      setTitle("");
      setDescription("");
      setMessage("Task added successfully!");
      await fetchTasks();
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }
  };

  // Complete / Undo task
  const toggleTask = async (id, completed) => {
    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: getHeaders(true),
        body: JSON.stringify({
          completed: !completed,
        }),
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to update task");
      }

      await fetchTasks();
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }
  };

  // Delete task
  const deleteTask = async (id) => {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to delete task");
      }

      setMessage("Task deleted successfully!");
      await fetchTasks();
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }
  };

  // Edit task
  const startEditing = (task) => {
    setEditingId(task._id);
    setEditTitle(task.title);
    setEditDescription(task.description || "");
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditTitle("");
    setEditDescription("");
  };

  // Save task
  const saveTask = async (id) => {
    if (!editTitle.trim()) {
      setMessage("Task title cannot be empty");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: getHeaders(true),
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDescription.trim(),
        }),
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to save task");
      }

      cancelEditing();
      setMessage("Task updated successfully!");
      await fetchTasks();
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }
  };

  // Filter tasks
  const filteredTasks = tasks.filter((task) => {
    if (filter === "pending") return !task.completed;
    if (filter === "completed") return task.completed;
    return true;
  });

  // Statistics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(
    (task) => task.completed
  ).length;
  const pendingTasks = totalTasks - completedTasks;

 const tasksSectionRef = useRef(null);
const shouldScroll = useRef(false);

const handleStatClick = (value) => {
  shouldScroll.current = true;
  setFilter(value);
};

useEffect(() => {
  if (shouldScroll.current) {
    tasksSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
    shouldScroll.current = false;
  }
}, [filter]);

  return (
    <main className="app-container">
      <header className="app-header">
        <div>
          <h1>Task Manager</h1>
          <p>Welcome, {user?.name || user?.email}!</p>
          <p>Organize your work and achieve your goals.</p>
        </div>

        <button type="button" onClick={onLogout}>
          Logout
        </button>
      </header>

      <section className="stats-container">
        <div className="stat-card" onClick={() => handleStatClick("all")}>
          <h3>Total Tasks</h3>
          <p>{totalTasks}</p>
        </div>

        <div className="stat-card" onClick={() => handleStatClick("pending")}>
          <h3>Pending</h3>
          <p>{pendingTasks}</p>
        </div>

        <div className="stat-card" onClick={() => handleStatClick("completed")}>
          <h3>Completed</h3>
          <p>{completedTasks}</p>
        </div>
      </section>

      <form className="task-form" onSubmit={addTask}>
        <h2>Add New Task</h2>

        <input
          type="text"
          placeholder="Enter task title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <textarea
          placeholder="Enter task description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <button type="submit">Add Task</button>
      </form>

      {message && (
        <p className="notification">{message}</p>
      )}

      <section className="filter-buttons">
        {["all", "pending", "completed"].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={filter === item ? "active" : ""}
          >
            {item.charAt(0).toUpperCase() + item.slice(1)}
          </button>
        ))}
      </section>

      <section className="tasks-container" ref={tasksSectionRef}>
        <h2>My Tasks</h2>

        {loading ? (
          <p>Loading tasks...</p>
        ) : filteredTasks.length === 0 ? (
          <p>No tasks found.</p>
        ) : (
          filteredTasks.map((task) => (
            <article className="task-card" key={task._id}>
              {editingId === task._id ? (
                <div className="edit-form">
                  <input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />

                  <textarea
                    value={editDescription}
                    onChange={(e) =>
                      setEditDescription(e.target.value)
                    }
                  />

                  <button
                    type="button"
                    onClick={() => saveTask(task._id)}
                  >
                    Save
                  </button>

                  <button
                    type="button"
                    onClick={cancelEditing}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <div className="task-details">
                    <h3 className={task.completed ? "completed" : ""}>
                      {task.title}
                    </h3>

                    <p>{task.description}</p>

                    <span>
                      {task.completed ? "Completed" : "Pending"}
                    </span>
                  </div>

                  <div className="task-actions">
                    <button
                      type="button"
                      onClick={() =>
                        toggleTask(task._id, task.completed)
                      }
                    >
                      {task.completed ? "Undo" : "Complete"}
                    </button>

                    <button 
                      type="button"
                      onClick={() => startEditing(task)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteTask(task._id)}
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </article>
          ))
        )}
      </section>
    </main>
  );
}

export default Dashboard;