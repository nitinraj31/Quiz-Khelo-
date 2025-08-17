const mongoose = require('mongoose');

const slideSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['multiple-choice', 'word-cloud', 'rating-scale', 'open-text', 'quiz', 'q-and-a', 'ranking', 'image-poll'],
    required: true
  },
  title: {
    type: String,
    required: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  question: {
    type: String,
    required: true,
    maxlength: [500, 'Question cannot be more than 500 characters']
  },
  options: [{
    text: {
      type: String,
      required: true,
      maxlength: [200, 'Option text cannot be more than 200 characters']
    },
    isCorrect: {
      type: Boolean,
      default: false
    },
    color: {
      type: String,
      default: null
    }
  }],
  settings: {
    allowMultipleAnswers: {
      type: Boolean,
      default: false
    },
    randomizeOptions: {
      type: Boolean,
      default: false
    },
    showResults: {
      type: Boolean,
      default: true
    },
    timeLimit: {
      type: Number,
      default: 0 // 0 means no time limit
    },
    maxResponses: {
      type: Number,
      default: 0 // 0 means unlimited
    },
    wordCloudSettings: {
      maxWords: {
        type: Number,
        default: 50
      },
      minFontSize: {
        type: Number,
        default: 12
      },
      maxFontSize: {
        type: Number,
        default: 60
      }
    },
    ratingSettings: {
      min: {
        type: Number,
        default: 1
      },
      max: {
        type: Number,
        default: 10
      },
      labels: {
        min: String,
        max: String
      }
    }
  },
  order: {
    type: Number,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

const presentationSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Presentation title is required'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  slides: [slideSchema],
  settings: {
    theme: {
      type: String,
      enum: ['default', 'dark', 'light', 'colorful', 'minimal'],
      default: 'default'
    },
    primaryColor: {
      type: String,
      default: '#6366F1'
    },
    secondaryColor: {
      type: String,
      default: '#8B5CF6'
    },
    font: {
      type: String,
      enum: ['inter', 'roboto', 'open-sans', 'montserrat'],
      default: 'inter'
    },
    logo: {
      type: String,
      default: null
    },
    showProgressBar: {
      type: Boolean,
      default: true
    },
    allowAnonymous: {
      type: Boolean,
      default: true
    },
    requireNames: {
      type: Boolean,
      default: false
    },
    autoAdvance: {
      type: Boolean,
      default: false
    },
    autoAdvanceTime: {
      type: Number,
      default: 30 // seconds
    }
  },
  access: {
    isPublic: {
      type: Boolean,
      default: false
    },
    password: {
      type: String,
      default: null
    },
    allowedEmails: [String],
    accessCode: {
      type: String,
      unique: true,
      sparse: true
    }
  },
  stats: {
    totalSessions: {
      type: Number,
      default: 0
    },
    totalParticipants: {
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
    lastPresented: {
      type: Date,
      default: null
    }
  },
  tags: [{
    type: String,
    maxlength: [20, 'Tag cannot be more than 20 characters']
  }],
  category: {
    type: String,
    enum: ['education', 'business', 'training', 'events', 'research', 'other'],
    default: 'other'
  },
  language: {
    type: String,
    default: 'en'
  },
  isTemplate: {
    type: Boolean,
    default: false
  },
  templateCategory: {
    type: String,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isArchived: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes for better query performance
presentationSchema.index({ creator: 1, createdAt: -1 });
presentationSchema.index({ 'access.accessCode': 1 });
presentationSchema.index({ isTemplate: 1, templateCategory: 1 });
presentationSchema.index({ tags: 1 });
presentationSchema.index({ category: 1 });

// Generate access code before saving
presentationSchema.pre('save', function(next) {
  if (!this.access.accessCode) {
    this.access.accessCode = this.generateAccessCode();
  }
  next();
});

// Instance methods
presentationSchema.methods.generateAccessCode = function() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

presentationSchema.methods.getSlideCount = function() {
  return this.slides.filter(slide => slide.isActive).length;
};

presentationSchema.methods.getActiveSlides = function() {
  return this.slides.filter(slide => slide.isActive).sort((a, b) => a.order - b.order);
};

presentationSchema.methods.addSlide = function(slideData) {
  const maxOrder = Math.max(...this.slides.map(s => s.order), 0);
  slideData.order = maxOrder + 1;
  this.slides.push(slideData);
  return this.save();
};

presentationSchema.methods.updateSlide = function(slideId, updates) {
  const slide = this.slides.id(slideId);
  if (slide) {
    Object.assign(slide, updates);
    return this.save();
  }
  throw new Error('Slide not found');
};

presentationSchema.methods.deleteSlide = function(slideId) {
  this.slides = this.slides.filter(slide => slide._id.toString() !== slideId);
  // Reorder remaining slides
  this.slides.forEach((slide, index) => {
    slide.order = index + 1;
  });
  return this.save();
};

presentationSchema.methods.reorderSlides = function(slideOrders) {
  slideOrders.forEach(({ slideId, newOrder }) => {
    const slide = this.slides.id(slideId);
    if (slide) {
      slide.order = newOrder;
    }
  });
  return this.save();
};

presentationSchema.methods.clone = function(newCreator) {
  const clonedPresentation = new this.constructor({
    title: `${this.title} (Copy)`,
    description: this.description,
    creator: newCreator,
    slides: this.slides.map(slide => ({
      ...slide.toObject(),
      _id: undefined
    })),
    settings: this.settings,
    access: {
      ...this.access,
      accessCode: undefined
    },
    tags: this.tags,
    category: this.category,
    language: this.language
  });
  return clonedPresentation.save();
};

// Static methods
presentationSchema.statics.findByAccessCode = function(accessCode) {
  return this.findOne({ 'access.accessCode': accessCode, isActive: true });
};

presentationSchema.statics.findTemplates = function(category = null) {
  const query = { isTemplate: true, isActive: true };
  if (category) {
    query.templateCategory = category;
  }
  return this.find(query).sort({ createdAt: -1 });
};

presentationSchema.statics.findPublic = function() {
  return this.find({ 'access.isPublic': true, isActive: true }).sort({ createdAt: -1 });
};

module.exports = mongoose.model('Presentation', presentationSchema);
