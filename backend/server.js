require('dotenv').config();

// Ensure DB_PASSWORD is always a string
if (process.env.DB_PASSWORD !== undefined) {
  process.env.DB_PASSWORD = String(process.env.DB_PASSWORD);
}

const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);

// ── Socket.IO ──────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});
app.set('io', io);

// ── Security Headers ───────────────────────────────────
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// ── Core Middleware ────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Routes ─────────────────────────────────────────────
app.use('/api/auth',           require('./routes/auth'));
app.use('/api/users',          require('./routes/users'));
app.use('/api/vendors',        require('./routes/vendors'));
app.use('/api/rfqs',           require('./routes/rfqs'));
app.use('/api/quotations',     require('./routes/quotations'));
app.use('/api/approvals',      require('./routes/approvals'));
app.use('/api/purchase-orders',require('./routes/purchaseOrders'));
app.use('/api/invoices',       require('./routes/invoices'));
app.use('/api/logs',           require('./routes/logs'));
app.use('/api/reports',        require('./routes/reports'));
app.use('/api/notifications',  require('./routes/notifications'));

// ── Health Check ───────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

// ── 404 Handler ────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.path} not found` });
});

// ── Global Error Handler ───────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ message: err.message });
});

// ── Socket.IO Events ───────────────────────────────────
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);
  socket.on('join-room', (userId) => {
    if (userId) socket.join(`user-${userId}`);
  });
  socket.on('disconnect', () => {
    console.log('🔌 Client disconnected:', socket.id);
  });
});

// ── Start Server ───────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n🚀 VendorBridge API running on port ${PORT}`);
  console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌐 Frontend: ${process.env.FRONTEND_URL || 'http://localhost:3000'}\n`);
});

module.exports = { app, io };
/* Rate limiting code  */

// require('dotenv').config();

// // Ensure DB_PASSWORD is always a string
// if (process.env.DB_PASSWORD !== undefined) {
//   process.env.DB_PASSWORD = String(process.env.DB_PASSWORD);
// }

// const express = require('express');
// const cors = require('cors');
// const http = require('http');
// const { Server } = require('socket.io');
// const path = require('path');

// const app = express();
// const server = http.createServer(app);

// // ── Socket.IO ──────────────────────────────────────────
// const io = new Server(server, {
//   cors: {
//     origin: process.env.FRONTEND_URL || 'http://localhost:3000',
//     methods: ['GET', 'POST'],
//     credentials: true,
//   },
// });
// app.set('io', io);

// // ── Security Middleware ────────────────────────────────
// // Remove X-Powered-By header
// app.disable('x-powered-by');

// // Basic security headers
// app.use((req, res, next) => {
//   res.setHeader('X-Content-Type-Options', 'nosniff');
//   res.setHeader('X-Frame-Options', 'DENY');
//   res.setHeader('X-XSS-Protection', '1; mode=block');
//   res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
//   next();
// });

// // Simple rate limiting (in-memory)
// const rateLimitMap = new Map();
// const rateLimit = (maxRequests = 100, windowMs = 60000) => (req, res, next) => {
//   const key = req.ip;
//   const now = Date.now();
//   const entry = rateLimitMap.get(key) || { count: 0, start: now };

//   if (now - entry.start > windowMs) {
//     entry.count = 1;
//     entry.start = now;
//   } else {
//     entry.count++;
//   }

//   rateLimitMap.set(key, entry);

//   if (entry.count > maxRequests) {
//     return res.status(429).json({ message: 'Too many requests. Please slow down.' });
//   }
//   next();
// };

// // Apply rate limiting globally
// app.use(rateLimit(500, 60000));

// // Auth rate limit - relaxed for development
// const authRateLimit = rateLimit(50, 60000);

// // ── Core Middleware ────────────────────────────────────
// app.use(cors({
//   origin: process.env.FRONTEND_URL || 'http://localhost:3000',
//   credentials: true,
//   methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
//   allowedHeaders: ['Content-Type', 'Authorization'],
// }));

// app.use(express.json({ limit: '10mb' }));
// app.use(express.urlencoded({ extended: true, limit: '10mb' }));
// app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// // ── Routes ─────────────────────────────────────────────
// app.use('/api/auth', authRateLimit, require('./routes/auth'));
// app.use('/api/users', require('./routes/users'));
// app.use('/api/vendors', require('./routes/vendors'));
// app.use('/api/rfqs', require('./routes/rfqs'));
// app.use('/api/quotations', require('./routes/quotations'));
// app.use('/api/approvals', require('./routes/approvals'));
// app.use('/api/purchase-orders', require('./routes/purchaseOrders'));
// app.use('/api/invoices', require('./routes/invoices'));
// app.use('/api/logs', require('./routes/logs'));
// app.use('/api/reports', require('./routes/reports'));
// app.use('/api/notifications', require('./routes/notifications'));

// // ── Health Check ───────────────────────────────────────
// app.get('/api/health', (req, res) => {
//   res.json({
//     status: 'OK',
//     timestamp: new Date(),
//     environment: process.env.NODE_ENV || 'development',
//   });
// });

// // ── 404 Handler ────────────────────────────────────────
// app.use((req, res) => {
//   res.status(404).json({ message: `Route ${req.method} ${req.path} not found` });
// });

// // ── Global Error Handler ───────────────────────────────
// app.use((err, req, res, next) => {
//   console.error('Unhandled error:', err);
//   res.status(500).json({
//     message: process.env.NODE_ENV === 'production'
//       ? 'Internal server error'
//       : err.message,
//   });
// });

// // ── Socket.IO Events ───────────────────────────────────
// io.on('connection', (socket) => {
//   console.log('🔌 Client connected:', socket.id);

//   socket.on('join-room', (userId) => {
//     if (userId) {
//       socket.join(`user-${userId}`);
//       console.log(`👤 User ${userId} joined their room`);
//     }
//   });

//   socket.on('disconnect', () => {
//     console.log('🔌 Client disconnected:', socket.id);
//   });
// });

// // ── Start Server ───────────────────────────────────────
// const PORT = process.env.PORT || 5000;
// server.listen(PORT, () => {
//   console.log(`\n🚀 VendorBridge API running on port ${PORT}`);
//   console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
//   console.log(`🌐 CORS origin: ${process.env.FRONTEND_URL || 'http://localhost:3000'}\n`);
// });

// module.exports = { app, io };
