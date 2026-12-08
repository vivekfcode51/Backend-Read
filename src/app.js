const express = require('express');
const cors = require('cors');
const { pool } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

// Core middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root and health endpoints
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Backend server is running',
  });
});

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      success: true,
      message: 'API and database are healthy',
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      database: 'disconnected',
      message: 'API is running, but database connection failed',
    });
  }
});

// Auth routes
app.use('/api/auth', authRoutes);

// 404 and global error handlers
app.use(notFound);
app.use(errorHandler);

module.exports = app;
