require('dotenv').config();
const os = require('os');
const express = require('express');
const cors = require('cors');
const { pool, initDb } = require('./db');

const app = express();
const PORT = Number(process.env.PORT || 3000);

// Parse comma-separated origins from environment variable (never wildcard '*')
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without an Origin header (e.g., Azure Load Balancer health probes, curl)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json());

// 1. Health check endpoint (used by Azure Load Balancer probe & frontend instance display)
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      status: 'ok',
      hostname: os.hostname(),
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      hostname: os.hostname(),
      error: 'database_unreachable',
    });
  }
});

// 2. List all tasks
app.get('/api/tasks', async (_req, res) => {
  try {
    const result = await pool.query('SELECT id, title, done, created_at FROM tasks ORDER BY id ASC');
    res.json({
      hostname: os.hostname(),
      tasks: result.rows,
    });
  } catch (err) {
    console.error('GET /api/tasks error:', err);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// 3. Create a task
app.post('/api/tasks', async (req, res) => {
  const title = (req.body?.title || '').trim();
  if (!title) {
    return res.status(400).json({ error: 'Task title is required' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO tasks (title) VALUES ($1) RETURNING id, title, done, created_at',
      [title]
    );
    res.status(201).json({
      hostname: os.hostname(),
      task: result.rows[0],
    });
  } catch (err) {
    console.error('POST /api/tasks error:', err);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// 4. Mark a task done or not done
app.patch('/api/tasks/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { done } = req.body || {};
  if (!Number.isInteger(id) || typeof done !== 'boolean') {
    return res.status(400).json({ error: 'Valid task id and boolean done field are required' });
  }
  try {
    const result = await pool.query(
      'UPDATE tasks SET done = $1 WHERE id = $2 RETURNING id, title, done, created_at',
      [done, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json({
      hostname: os.hostname(),
      task: result.rows[0],
    });
  } catch (err) {
    console.error('PATCH /api/tasks/:id error:', err);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// 5. Delete a task
app.delete('/api/tasks/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Valid task id is required' });
  }
  try {
    const result = await pool.query('DELETE FROM tasks WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json({
      hostname: os.hostname(),
      deletedId: id,
    });
  } catch (err) {
    console.error('DELETE /api/tasks/:id error:', err);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

initDb()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`TaskHub API (${os.hostname()}) listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
