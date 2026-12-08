# TaskFlow — Full-Stack Task Management Dashboard

An asynchronous full-stack task management platform engineered with Vanilla JavaScript, HTML5/CSS3, Node.js/Express, and MySQL.

## Architecture & Features
- **RESTful CRUD API:** Supports Create, Read, Update, completion toggling, and Delete operations backed by a relational MySQL database.
- **Asynchronous Client:** Connects to Express endpoints via `async/await` `fetch()` calls with instant status filtering, keyword search, and live summary metrics.
- **Zero-Config Schema:** Automatically provisions the `progree_tasks` database and `tasks` table on startup.

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+)
- **Backend:** Node.js, Express
- **Database:** MySQL
