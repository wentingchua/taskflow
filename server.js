const express  = require('express');
const path     = require('path');
const crypto   = require('crypto');
const Database = require('better-sqlite3');

const app  = express();
const PORT = 3000;

app.use(express.json());

// ── Database setup ────────────────────────────────────────────────────────────
// Opens (or creates) taskflow.db next to server.js, then ensures the table exists.
const db = new Database(path.join(__dirname, 'taskflow.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id        TEXT PRIMARY KEY,
    title     TEXT NOT NULL,
    column    TEXT NOT NULL DEFAULT 'todo',
    createdAt TEXT NOT NULL
  )
`);

// Prepared statements — compiled once, reused on every request
const stmtAll    = db.prepare('SELECT * FROM tasks ORDER BY createdAt DESC');
const stmtFind   = db.prepare('SELECT * FROM tasks WHERE id = ?');
const stmtInsert = db.prepare('INSERT INTO tasks VALUES (@id, @title, @column, @createdAt)');
const stmtUpdate = db.prepare('UPDATE tasks SET column = @column WHERE id = @id');
const stmtDelete = db.prepare('DELETE FROM tasks WHERE id = @id');

// ── Serve the front-end ───────────────────────────────────────────────────────
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ── API ───────────────────────────────────────────────────────────────────────

// List all tasks (newest first)
app.get('/api/tasks', (_req, res) => {
  res.json(stmtAll.all());
});

// Create a task (lands in 'todo')
app.post('/api/tasks', (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) return res.status(400).json({ error: 'title is required' });

  const task = { id: crypto.randomUUID(), title, column: 'todo', createdAt: new Date().toISOString() };
  stmtInsert.run(task);
  res.status(201).json(task);
});

// Move a task to another column
app.patch('/api/tasks/:id', (req, res) => {
  const task = stmtFind.get(req.params.id);
  if (!task) return res.status(404).json({ error: 'not found' });

  const { column } = req.body;
  if (!['todo', 'doing', 'done'].includes(column)) {
    return res.status(400).json({ error: 'invalid column' });
  }

  stmtUpdate.run({ column, id: req.params.id });
  res.json({ ...task, column });
});

// Delete a task
app.delete('/api/tasks/:id', (req, res) => {
  const task = stmtFind.get(req.params.id);
  if (!task) return res.status(404).json({ error: 'not found' });

  stmtDelete.run({ id: req.params.id });
  res.status(204).end();
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`TaskFlow running → http://localhost:${PORT}`);
});
