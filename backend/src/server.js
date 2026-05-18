require('dotenv').config();

console.log('🌍 FRONTEND_URL:', process.env.FRONTEND_URL);

const express = require('express');
const cors    = require('cors');
const http    = require('http');
const { Server } = require('socket.io');
const routes  = require('./routes/index');

const app    = express();
const server = http.createServer(app);

const FRONTEND = process.env.FRONTEND_URL || 'http://localhost:5173';

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  FRONTEND,
];

const corsOptions = {
  origin: (origin, callback) => {
    const isAllowed =
      !origin ||
      allowedOrigins.includes(origin) ||
      /\.devtunnels\.ms$/.test(origin); // ✅ allow all devtunnel origins

    if (isAllowed) {
      callback(null, true);
    } else {
      console.log('❌ CORS blocked:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
};

// ── SOCKET.IO ──
const io = new Server(server, {
  cors: corsOptions,
  transports: ['websocket', 'polling'],
});

app.set('io', io);

// ── MIDDLEWARE ──
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── HEALTH CHECK ──
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: '🟢 AssistLink API is running', version: '1.0.0' });
});

// ── API ROUTES ──
app.use('/api', routes);

// ── 404 ──
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.originalUrl} not found` });
});

// ── ERROR HANDLER ──
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

// ── SOCKET.IO EVENTS ──
io.on('connection', (socket) => {
  console.log(`🔌 Connected: ${socket.id}`);

  socket.on('join_room', (roomId) => {
    socket.join(roomId);
    console.log(`👤 ${socket.id} joined room: ${roomId}`);
  });

  socket.on('send_message', (data) => {
    io.to(data.roomId).emit('receive_message', {
      ...data,
      timestamp: new Date().toISOString(),
    });
  });

  // Live GPS tracking — caregiver broadcasts location
  socket.on('location_update', (data) => {
    io.emit(`location_update_${data.bookingId}`, {
      booking_id: data.bookingId,
      caregiver_lat: data.lat,
      caregiver_lng: data.lng,
      timestamp: new Date().toISOString(),
    });
  });

  socket.on('typing',      (data) => socket.to(data.roomId).emit('user_typing',      { userId: data.userId }));
  socket.on('stop_typing', (data) => socket.to(data.roomId).emit('user_stop_typing', { userId: data.userId }));
  socket.on('disconnect',  ()     => console.log(`🔌 Disconnected: ${socket.id}`));
});
// ── START ──
const PORT = process.env.PORT || 3001;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 AssistLink API → http://localhost:${PORT}`);
  console.log(`📡 Socket.IO ready`);
  console.log(`🌍 Env: ${process.env.NODE_ENV || 'development'}\n`);
});

module.exports = { app, server };