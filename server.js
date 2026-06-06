const express = require('express');
const path    = require('path');
const crypto  = require('crypto');

const app  = express();
const PORT = 3000;

app.use(express.json());

// ── In-memory task store ──────────────────────────────────────────────────────
// Each task: { id, title, column ('todo'|'doing'|'done'), createdAt }
const tasks = [];

function newId() {
  return crypto.randomUUID();
}

// ── Serve the front-end ───────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ── API ───────────────────────────────────────────────────────────────────────

// List all tasks
app.get('/api/tasks', (req, res) => {
  res.json(tasks);
});

// Create a task (lands in 'todo')
app.post('/api/tasks', (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) return res.status(400).json({ error: 'title is required' });

  const task = { id: newId(), title, column: 'todo', createdAt: new Date().toISOString() };
  tasks.unshift(task);           // newest first
  res.status(201).json(task);
});

// Move a task to another column
app.patch('/api/tasks/:id', (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'not found' });

  const { column } = req.body;
  if (!['todo', 'doing', 'done'].includes(column)) {
    return res.status(400).json({ error: 'invalid column' });
  }

  task.column = column;
  res.json(task);
});

// Delete a task
app.delete('/api/tasks/:id', (req, res) => {
  const idx = tasks.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'not found' });

  tasks.splice(idx, 1);
  res.status(204).end();
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`TaskFlow running → http://localhost:${PORT}`);
});
