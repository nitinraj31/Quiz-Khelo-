const mongoose = require('mongoose');

const participantSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true
  },
  name: {
    type: String,
    required: true,
    maxlength: [50, 'Name cannot be more than 50 characters']
  },
  email: {
    type: String,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  avatar: {
    type: String,
    default: null
  },
  joinedAt: {
    type: Date,
    default: Date.now
  },
  lastActive: {
    type: Date,
    default: Date.now
  },
  totalResponses: {
    type: Number,
    default: 0
  },
  isAnonymous: {
    type: Boolean,
    default: false
  },
  deviceInfo: {
    userAgent: String,
    platform: String,
    language: String
  }
}, {
  timestamps: true
});

const responseSchema = new mongoose.Schema({
  slideId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  participantId: {
    type: String,
    required: true
  },
  response: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  timeSpent: {
    type: Number, // seconds
    default: 0
  },
  isCorrect: {
    type: Boolean,
    default: null
  }
}, {
  timestamps: true
});

const questionSchema = new mongoose.Schema({
  participantId: {
    type: String,
    required: true
  },
  question: {
    type: String,
    required: true,
    maxlength: [500, 'Question cannot be more than 500 characters']
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  isAnswered: {
    type: Boolean,
    default: false
  },
  answer: {
    type: String,
    maxlength: [1000, 'Answer cannot be more than 1000 characters']
  },
  answeredAt: {
    type: Date,
    default: null
  },
  isAnonymous: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

const sessionSchema = new mongoose.Schema({
  presentation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Presentation',
    required: true
  },
  presenter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  sessionId: {
    type: String,
    required: true,
    unique: true
  },
  accessCode: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['preparing', 'active', 'paused', 'ended'],
    default: 'preparing'
  },
  participants: [participantSchema],
  responses: [responseSchema],
  questions: [questionSchema],
  currentSlide: {
    type: Number,
    default: 0
  },
  settings: {
    allowAnonymous: {
      type: Boolean,
      default: true
    },
    requireNames: {
      type: Boolean,
      default: false
    },
    showResults: {
      type: Boolean,
      default: true
    },
    autoAdvance: {
      type: Boolean,
      default: false
    },
    autoAdvanceTime: {
      type: Number,
      default: 30
    }
  },
  stats: {
    startTime: {
      type: Date,
      default: null
    },
    endTime: {
      type: Date,
      default: null
    },
    duration: {
      type: Number, // seconds
      default: 0
    },
    maxParticipants: {
      type: Number,
      default: 0
    },
    totalResponses: {
      type: Number,
      default: 0
    },
    averageEngagement: {
      type: Number,
      default: 0
    },
    slideEngagement: [{
      slideIndex: Number,
      responseCount: Number,
      averageTime: Number
    }]
  },
  metadata: {
    location: {
      type: String,
      default: null
    },
    event: {
      type: String,
      default: null
    },
    notes: {
      type: String,
      maxlength: [1000, 'Notes cannot be more than 1000 characters']
    },
    tags: [String]
  },
  integrations: {
    zoom: {
      meetingId: String,
      meetingUrl: String
    },
    teams: {
      meetingId: String,
      meetingUrl: String
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for better query performance
sessionSchema.index({ sessionId: 1 });
sessionSchema.index({ accessCode: 1 });
sessionSchema.index({ presentation: 1, createdAt: -1 });
sessionSchema.index({ presenter: 1, createdAt: -1 });
sessionSchema.index({ status: 1 });
sessionSchema.index({ 'participants.id': 1 });

// Instance methods
sessionSchema.methods.startSession = function() {
  this.status = 'active';
  this.stats.startTime = new Date();
  return this.save();
};

sessionSchema.methods.endSession = function() {
  this.status = 'ended';
  this.stats.endTime = new Date();
  if (this.stats.startTime) {
    this.stats.duration = Math.floor((this.stats.endTime - this.stats.startTime) / 1000);
  }
  return this.save();
};

sessionSchema.methods.pauseSession = function() {
  this.status = 'paused';
  return this.save();
};

sessionSchema.methods.resumeSession = function() {
  this.status = 'active';
  return this.save();
};

sessionSchema.methods.addParticipant = function(participantData) {
  const existingParticipant = this.participants.find(p => p.id === participantData.id);
  if (existingParticipant) {
    existingParticipant.lastActive = new Date();
    return this.save();
  }
  
  this.participants.push(participantData);
  this.stats.maxParticipants = Math.max(this.stats.maxParticipants, this.participants.length);
  return this.save();
};

sessionSchema.methods.removeParticipant = function(participantId) {
  this.participants = this.participants.filter(p => p.id !== participantId);
  return this.save();
};

sessionSchema.methods.addResponse = function(responseData) {
  this.responses.push(responseData);
  this.stats.totalResponses += 1;
  
  // Update participant response count
  const participant = this.participants.find(p => p.id === responseData.participantId);
  if (participant) {
    participant.totalResponses += 1;
    participant.lastActive = new Date();
  }
  
  // Update slide engagement
  const slideEngagement = this.stats.slideEngagement.find(se => se.slideIndex === this.currentSlide);
  if (slideEngagement) {
    slideEngagement.responseCount += 1;
  } else {
    this.stats.slideEngagement.push({
      slideIndex: this.currentSlide,
      responseCount: 1,
      averageTime: responseData.timeSpent || 0
    });
  }
  
  return this.save();
};

sessionSchema.methods.addQuestion = function(questionData) {
  this.questions.push(questionData);
  return this.save();
};

sessionSchema.methods.answerQuestion = function(questionId, answer) {
  const question = this.questions.id(questionId);
  if (question) {
    question.isAnswered = true;
    question.answer = answer;
    question.answeredAt = new Date();
    return this.save();
  }
  throw new Error('Question not found');
};

sessionSchema.methods.changeSlide = function(slideIndex) {
  this.currentSlide = slideIndex;
  return this.save();
};

sessionSchema.methods.getParticipantCount = function() {
  return this.participants.length;
};

sessionSchema.methods.getResponseCount = function(slideId = null) {
  if (slideId) {
    return this.responses.filter(r => r.slideId.toString() === slideId.toString()).length;
  }
  return this.responses.length;
};

sessionSchema.methods.getEngagementRate = function() {
  if (this.participants.length === 0) return 0;
  const activeParticipants = this.participants.filter(p => {
    const timeSinceLastActive = (new Date() - p.lastActive) / 1000;
    return timeSinceLastActive < 300; // 5 minutes
  }).length;
  return Math.round((activeParticipants / this.participants.length) * 100);
};

sessionSchema.methods.getSlideResponses = function(slideId) {
  return this.responses.filter(r => r.slideId.toString() === slideId.toString());
};

sessionSchema.methods.getUnansweredQuestions = function() {
  return this.questions.filter(q => !q.isAnswered);
};

// Static methods
sessionSchema.statics.findBySessionId = function(sessionId) {
  return this.findOne({ sessionId, isActive: true });
};

sessionSchema.statics.findByAccessCode = function(accessCode) {
  return this.findOne({ accessCode, isActive: true });
};

sessionSchema.statics.findActiveByPresentation = function(presentationId) {
  return this.find({ 
    presentation: presentationId, 
    status: { $in: ['active', 'paused'] },
    isActive: true 
  });
};

sessionSchema.statics.findByPresenter = function(presenterId, limit = 10) {
  return this.find({ presenter: presenterId, isActive: true })
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Generate session ID
sessionSchema.statics.generateSessionId = function() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

module.exports = mongoose.model('Session', sessionSchema);
