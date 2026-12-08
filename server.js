const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const DB_CONFIG = {
  host: "localhost",
  user: "root",
  password: "",
  database: "progree_tasks",
};

const VALID_PRIORITIES = ["Low", "Medium", "High"];
const VALID_STATUSES = ["Pending", "In Progress", "Completed"];

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

let pool;

async function initDatabase() {
  const bootstrapConn = await mysql.createConnection({
    host: DB_CONFIG.host,
    user: DB_CONFIG.user,
    password: DB_CONFIG.password,
  });

  await bootstrapConn.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_CONFIG.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await bootstrapConn.end();

  pool = mysql.createPool({
    ...DB_CONFIG,
    waitForConnections: true,
    connectionLimit: 10,
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(150) NOT NULL,
      description TEXT,
      priority ENUM('Low', 'Medium', 'High') NOT NULL DEFAULT 'Medium',
      status ENUM('Pending', 'In Progress', 'Completed') NOT NULL DEFAULT 'Pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
}

app.get("/api/tasks", async (req, res) => {
  try {
    const { status, search } = req.query;
    const conditions = [];
    const params = [];

    if (status && VALID_STATUSES.includes(status)) {
      conditions.push("status = ?");
      params.push(status);
    }

    if (search && search.trim()) {
      conditions.push("(title LIKE ? OR description LIKE ?)");
      const term = `%${search.trim()}%`;
      params.push(term, term);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await pool.query(
      `SELECT * FROM tasks ${whereClause} ORDER BY created_at DESC`,
      params
    );

    res.status(200).json(rows);
  } catch (error) {
    console.error("GET /api/tasks error:", error);
    res.status(500).json({ error: "Failed to fetch tasks." });
  }
});

app.post("/api/tasks", async (req, res) => {
  try {
    const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
    const description =
      typeof req.body.description === "string" ? req.body.description.trim() : "";
    const priority = VALID_PRIORITIES.includes(req.body.priority)
      ? req.body.priority
      : "Medium";
    const status = VALID_STATUSES.includes(req.body.status) ? req.body.status : "Pending";

    if (!title) {
      return res.status(400).json({ error: "Task title is required." });
    }

    if (title.length > 150) {
      return res.status(400).json({ error: "Task title must be 150 characters or fewer." });
    }

    const [result] = await pool.query(
      "INSERT INTO tasks (title, description, priority, status) VALUES (?, ?, ?, ?)",
      [title, description, priority, status]
    );

    const [rows] = await pool.query("SELECT * FROM tasks WHERE id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error("POST /api/tasks error:", error);
    res.status(500).json({ error: "Failed to create task." });
  }
});

app.put("/api/tasks/:id", async (req, res) => {
  try {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({ error: "Invalid task ID." });
    }

    const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
    const description =
      typeof req.body.description === "string" ? req.body.description.trim() : "";
    const priority = VALID_PRIORITIES.includes(req.body.priority)
      ? req.body.priority
      : "Medium";
    const status = VALID_STATUSES.includes(req.body.status) ? req.body.status : "Pending";

    if (!title) {
      return res.status(400).json({ error: "Task title is required." });
    }

    const [result] = await pool.query(
      "UPDATE tasks SET title = ?, description = ?, priority = ?, status = ? WHERE id = ?",
      [title, description, priority, status, taskId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Task not found." });
    }

    const [rows] = await pool.query("SELECT * FROM tasks WHERE id = ?", [taskId]);
    res.status(200).json(rows[0]);
  } catch (error) {
    console.error("PUT /api/tasks/:id error:", error);
    res.status(500).json({ error: "Failed to update task." });
  }
});

app.delete("/api/tasks/:id", async (req, res) => {
  try {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({ error: "Invalid task ID." });
    }

    const [result] = await pool.query("DELETE FROM tasks WHERE id = ?", [taskId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Task not found." });
    }

    res.status(200).json({ message: "Task deleted successfully.", id: taskId });
  } catch (error) {
    console.error("DELETE /api/tasks/:id error:", error);
    res.status(500).json({ error: "Failed to delete task." });
  }
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
      console.log(`Connected to local MySQL database: ${DB_CONFIG.database}`);
    });
  })
  .catch((err) => {
    console.error("Database initialization failed. Ensure XAMPP MySQL is running:", err.message);
    process.exit(1);
  });
