const API_BASE = "/api/tasks";

let allTasks = [];
let activeFilter = "All";
let searchQuery = "";

const tasksGrid = document.getElementById("tasksGrid");
const createTaskForm = document.getElementById("createTaskForm");
const createSubmitBtn = document.getElementById("createSubmitBtn");
const filterButtons = document.querySelectorAll(".filter-btn");
const searchInput = document.getElementById("searchInput");
const feedbackBanner = document.getElementById("feedbackBanner");

const editModal = document.getElementById("editModal");
const editTaskForm = document.getElementById("editTaskForm");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

function showFeedback(message) {
  feedbackBanner.textContent = message;
  feedbackBanner.hidden = false;
  clearTimeout(showFeedback.timer);
  showFeedback.timer = setTimeout(() => {
    feedbackBanner.hidden = true;
  }, 3200);
}

function updateStats(tasks) {
  document.getElementById("statTotal").textContent = tasks.length;
  document.getElementById("statPending").textContent = tasks.filter(
    (t) => t.status === "Pending"
  ).length;
  document.getElementById("statProgress").textContent = tasks.filter(
    (t) => t.status === "In Progress"
  ).length;
  document.getElementById("statCompleted").textContent = tasks.filter(
    (t) => t.status === "Completed"
  ).length;
}

function renderTasks() {
  const filtered = allTasks.filter((task) => {
    const matchesStatus = activeFilter === "All" || task.status === activeFilter;
    const matchesSearch =
      !searchQuery ||
      task.title.toLowerCase().includes(searchQuery) ||
      (task.description && task.description.toLowerCase().includes(searchQuery));
    return matchesStatus && matchesSearch;
  });

  if (filtered.length === 0) {
    tasksGrid.innerHTML = `
      <div class="empty-state">
        <p>No tasks match the current view. Create a new task to get started.</p>
      </div>
    `;
    return;
  }

  tasksGrid.innerHTML = filtered
    .map((task) => {
      const statusClass = `status-${task.status.replace(/\s+/g, "")}`;
      const isCompleted = task.status === "Completed";
      return `
        <article class="task-card ${isCompleted ? "is-completed" : ""}">
          <div>
            <div class="task-top">
              <span class="pill priority-${escapeHtml(task.priority)}">${escapeHtml(task.priority)} Priority</span>
              <span class="pill ${statusClass}">${escapeHtml(task.status)}</span>
            </div>
            <h3 class="task-title">${escapeHtml(task.title)}</h3>
            <p class="task-desc">${
              task.description ? escapeHtml(task.description) : "No description provided."
            }</p>
          </div>

          <div class="task-actions">
            <button
              type="button"
              class="chip-btn"
              onclick="toggleTaskCompletion(${task.id})"
            >
              ${isCompleted ? "Reopen" : "Mark Done"}
            </button>

            <div class="action-group">
              <button type="button" class="chip-btn" onclick="openEditModal(${task.id})">
                Edit
              </button>
              <button type="button" class="chip-btn danger" onclick="deleteTask(${task.id})">
                Delete
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

async function fetchTasks() {
  try {
    const response = await fetch(API_BASE);
    if (!response.ok) throw new Error("Failed to load tasks.");
    allTasks = await response.json();
    updateStats(allTasks);
    renderTasks();
  } catch (error) {
    showFeedback(error.message);
  }
}

createTaskForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  createSubmitBtn.disabled = true;

  const payload = {
    title: document.getElementById("taskTitle").value,
    description: document.getElementById("taskDescription").value,
    priority: document.getElementById("taskPriority").value,
    status: document.getElementById("taskStatus").value,
  };

  try {
    const response = await fetch(API_BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not create task.");

    createTaskForm.reset();
    showFeedback("Task created.");
    await fetchTasks();
  } catch (error) {
    showFeedback(error.message);
  } finally {
    createSubmitBtn.disabled = false;
  }
});

window.toggleTaskCompletion = async function (id) {
  const task = allTasks.find((t) => t.id === id);
  if (!task) return;

  const nextStatus = task.status === "Completed" ? "Pending" : "Completed";

  try {
    const response = await fetch(`${API_BASE}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: task.title,
        description: task.description,
        priority: task.priority,
        status: nextStatus,
      }),
    });

    if (!response.ok) throw new Error("Failed to update status.");
    showFeedback(`Marked as ${nextStatus}.`);
    await fetchTasks();
  } catch (error) {
    showFeedback(error.message);
  }
};

window.openEditModal = function (id) {
  const task = allTasks.find((t) => t.id === id);
  if (!task) return;

  document.getElementById("editTaskId").value = task.id;
  document.getElementById("editTitle").value = task.title;
  document.getElementById("editDescription").value = task.description || "";
  document.getElementById("editPriority").value = task.priority;
  document.getElementById("editStatus").value = task.status;
  editModal.hidden = false;
};

function closeEditModal() {
  editModal.hidden = true;
}

closeModalBtn.addEventListener("click", closeEditModal);
cancelEditBtn.addEventListener("click", closeEditModal);

editTaskForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = document.getElementById("editTaskId").value;

  const payload = {
    title: document.getElementById("editTitle").value,
    description: document.getElementById("editDescription").value,
    priority: document.getElementById("editPriority").value,
    status: document.getElementById("editStatus").value,
  };

  try {
    const response = await fetch(`${API_BASE}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Failed to update task.");

    closeEditModal();
    showFeedback("Task updated.");
    await fetchTasks();
  } catch (error) {
    showFeedback(error.message);
  }
});

window.deleteTask = async function (id) {
  try {
    const response = await fetch(`${API_BASE}/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) throw new Error("Failed to delete task.");
    showFeedback("Task deleted.");
    await fetchTasks();
  } catch (error) {
    showFeedback(error.message);
  }
};

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.status;
    renderTasks();
  });
});

searchInput.addEventListener("input", (event) => {
  searchQuery = event.target.value.trim().toLowerCase();
  renderTasks();
});

fetchTasks();
