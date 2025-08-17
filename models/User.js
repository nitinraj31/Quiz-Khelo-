const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot be more than 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  avatar: {
    type: String,
    default: null
  },
  role: {
    type: String,
    enum: ['free', 'pro', 'enterprise'],
    default: 'free'
  },
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'pro', 'enterprise'],
      default: 'free'
    },
    startDate: Date,
    endDate: Date,
    status: {
      type: String,
      enum: ['active', 'inactive', 'cancelled'],
      default: 'active'
    }
  },
  settings: {
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'light'
    },
    language: {
      type: String,
      default: 'en'
    },
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: true
      }
    },
    branding: {
      logo: String,
      primaryColor: {
        type: String,
        default: '#6366F1'
      },
      secondaryColor: {
        type: String,
        default: '#8B5CF6'
      }
    }
  },
  stats: {
    totalPresentations: {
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
    lastActive: {
      type: Date,
      default: Date.now
    }
  },
  integrations: {
    zoom: {
      enabled: {
        type: Boolean,
        default: false
      },
      apiKey: String,
      apiSecret: String
    },
    teams: {
      enabled: {
        type: Boolean,
        default: false
      },
      clientId: String,
      clientSecret: String
    }
  },
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for better query performance
userSchema.index({ email: 1 });
userSchema.index({ 'subscription.status': 1 });
userSchema.index({ createdAt: -1 });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Update last active timestamp
userSchema.methods.updateLastActive = function() {
  this.stats.lastActive = new Date();
  return this.save();
};

// Get user's plan limits
userSchema.methods.getPlanLimits = function() {
  const limits = {
    free: {
      presentations: 5,
      participants: 50,
      slides: 10,
      exports: 3,
      branding: false,
      integrations: false
    },
    pro: {
      presentations: 50,
      participants: 500,
      slides: 100,
      exports: 50,
      branding: true,
      integrations: true
    },
    enterprise: {
      presentations: -1, // unlimited
      participants: -1, // unlimited
      slides: -1, // unlimited
      exports: -1, // unlimited
      branding: true,
      integrations: true
    }
  };
  
  return limits[this.subscription.plan] || limits.free;
};

// Check if user can create more presentations
userSchema.methods.canCreatePresentation = function() {
  const limits = this.getPlanLimits();
  if (limits.presentations === -1) return true;
  return this.stats.totalPresentations < limits.presentations;
};

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return this.name;
});

// Remove sensitive data when converting to JSON
userSchema.methods.toJSON = function() {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.emailVerificationToken;
  delete userObject.passwordResetToken;
  return userObject;
};

module.exports = mongoose.model('User', userSchema);
