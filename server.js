const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/khelo-quiz', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected successfully'))
.catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/presentations', require('./routes/presentations'));
app.use('/api/sessions', require('./routes/sessions'));
app.use('/api/responses', require('./routes/responses'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/export', require('./routes/export'));

// Socket.IO connection handling
const activeSessions = new Map();

io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  // Join presentation session
  socket.on('join-session', async (data) => {
    const { sessionId, role, userId } = data;
    
    socket.join(sessionId);
    
    if (role === 'presenter') {
      if (!activeSessions.has(sessionId)) {
        activeSessions.set(sessionId, {
          participants: new Set(),
          responses: new Map(),
          currentSlide: 0
        });
      }
    } else if (role === 'participant') {
      const session = activeSessions.get(sessionId);
      if (session) {
        session.participants.add(socket.id);
        io.to(sessionId).emit('participant-joined', {
          participantCount: session.participants.size
        });
      }
    }
  });

  // Handle participant responses
  socket.on('submit-response', async (data) => {
    const { sessionId, slideId, response, participantId } = data;
    const session = activeSessions.get(sessionId);
    
    if (session) {
      if (!session.responses.has(slideId)) {
        session.responses.set(slideId, []);
      }
      
      session.responses.get(slideId).push({
        participantId,
        response,
        timestamp: new Date()
      });

      // Broadcast response to presenter
      socket.to(sessionId).emit('new-response', {
        slideId,
        response,
        participantId
      });

      // Update response count
      io.to(sessionId).emit('response-update', {
        slideId,
        count: session.responses.get(slideId).length
      });
    }
  });

  // Handle slide changes
  socket.on('change-slide', (data) => {
    const { sessionId, slideIndex } = data;
    const session = activeSessions.get(sessionId);
    
    if (session) {
      session.currentSlide = slideIndex;
      io.to(sessionId).emit('slide-changed', { slideIndex });
    }
  });

  // Handle Q&A questions
  socket.on('ask-question', (data) => {
    const { sessionId, question, participantId } = data;
    io.to(sessionId).emit('new-question', {
      question,
      participantId,
      timestamp: new Date()
    });
  });

  // Handle presenter notes
  socket.on('update-notes', (data) => {
    const { sessionId, notes } = data;
    socket.to(sessionId).emit('notes-updated', { notes });
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    
    // Remove from active sessions
    for (const [sessionId, session] of activeSessions.entries()) {
      if (session.participants.has(socket.id)) {
        session.participants.delete(socket.id);
        io.to(sessionId).emit('participant-left', {
          participantCount: session.participants.size
        });
      }
    }
  });
});

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static('client/build'));
  
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'client', 'build', 'index.html'));
  });
}

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = { app, io, activeSessions };
