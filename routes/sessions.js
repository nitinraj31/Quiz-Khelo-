const express = require('express');
const { body, validationResult } = require('express-validator');
const Session = require('../models/Session');
const Presentation = require('../models/Presentation');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/sessions
// @desc    Create a new session
// @access  Private
router.post('/', [
  auth,
  body('presentationId')
    .isMongoId()
    .withMessage('Invalid presentation ID'),
  body('settings')
    .optional()
    .isObject()
    .withMessage('Settings must be an object')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { presentationId, settings } = req.body;

    // Check if presentation exists and belongs to user
    const presentation = await Presentation.findOne({
      _id: presentationId,
      creator: req.user.id,
      isActive: true
    });

    if (!presentation) {
      return res.status(404).json({ message: 'Presentation not found' });
    }

    // Check if there's already an active session for this presentation
    const activeSession = await Session.findActiveByPresentation(presentationId);
    if (activeSession.length > 0) {
      return res.status(400).json({ 
        message: 'There is already an active session for this presentation' 
      });
    }

    // Create new session
    const session = new Session({
      presentation: presentationId,
      presenter: req.user.id,
      sessionId: Session.generateSessionId(),
      accessCode: presentation.access.accessCode,
      settings: settings || {}
    });

    await session.save();

    res.status(201).json({
      message: 'Session created successfully',
      session: {
        id: session._id,
        sessionId: session.sessionId,
        accessCode: session.accessCode,
        status: session.status,
        presentation: {
          id: presentation._id,
          title: presentation.title,
          slides: presentation.getActiveSlides()
        }
      }
    });
  } catch (error) {
    console.error('Create session error:', error);
    res.status(500).json({ message: 'Server error during session creation' });
  }
});

// @route   GET /api/sessions/:sessionId
// @desc    Get session details
// @access  Private
router.get('/:sessionId', auth, async (req, res) => {
  try {
    const session = await Session.findBySessionId(req.params.sessionId)
      .populate('presentation', 'title slides settings')
      .populate('presenter', 'name email');

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Check if user is the presenter
    if (session.presenter._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ session });
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/sessions/:sessionId/start
// @desc    Start a session
// @access  Private
router.put('/:sessionId/start', auth, async (req, res) => {
  try {
    const session = await Session.findBySessionId(req.params.sessionId);

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.presenter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (session.status === 'active') {
      return res.status(400).json({ message: 'Session is already active' });
    }

    await session.startSession();

    res.json({
      message: 'Session started successfully',
      session: {
        id: session._id,
        sessionId: session.sessionId,
        status: session.status,
        startTime: session.stats.startTime
      }
    });
  } catch (error) {
    console.error('Start session error:', error);
    res.status(500).json({ message: 'Server error during session start' });
  }
});

// @route   PUT /api/sessions/:sessionId/end
// @desc    End a session
// @access  Private
router.put('/:sessionId/end', auth, async (req, res) => {
  try {
    const session = await Session.findBySessionId(req.params.sessionId);

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.presenter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (session.status === 'ended') {
      return res.status(400).json({ message: 'Session is already ended' });
    }

    await session.endSession();

    // Update presentation stats
    const presentation = await Presentation.findById(session.presentation);
    if (presentation) {
      presentation.stats.totalSessions += 1;
      presentation.stats.totalParticipants += session.stats.maxParticipants;
      presentation.stats.totalResponses += session.stats.totalResponses;
      presentation.stats.lastPresented = new Date();
      
      // Calculate average engagement
      if (session.stats.maxParticipants > 0) {
        const engagementRate = (session.stats.totalResponses / session.stats.maxParticipants) * 100;
        presentation.stats.averageEngagement = engagementRate;
      }
      
      await presentation.save();
    }

    // Update user stats
    req.user.stats.totalParticipants += session.stats.maxParticipants;
    req.user.stats.totalResponses += session.stats.totalResponses;
    await req.user.save();

    res.json({
      message: 'Session ended successfully',
      session: {
        id: session._id,
        sessionId: session.sessionId,
        status: session.status,
        stats: session.stats
      }
    });
  } catch (error) {
    console.error('End session error:', error);
    res.status(500).json({ message: 'Server error during session end' });
  }
});

// @route   PUT /api/sessions/:sessionId/pause
// @desc    Pause a session
// @access  Private
router.put('/:sessionId/pause', auth, async (req, res) => {
  try {
    const session = await Session.findBySessionId(req.params.sessionId);

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.presenter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (session.status !== 'active') {
      return res.status(400).json({ message: 'Session is not active' });
    }

    await session.pauseSession();

    res.json({
      message: 'Session paused successfully',
      session: {
        id: session._id,
        sessionId: session.sessionId,
        status: session.status
      }
    });
  } catch (error) {
    console.error('Pause session error:', error);
    res.status(500).json({ message: 'Server error during session pause' });
  }
});

// @route   PUT /api/sessions/:sessionId/resume
// @desc    Resume a session
// @access  Private
router.put('/:sessionId/resume', auth, async (req, res) => {
  try {
    const session = await Session.findBySessionId(req.params.sessionId);

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.presenter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (session.status !== 'paused') {
      return res.status(400).json({ message: 'Session is not paused' });
    }

    await session.resumeSession();

    res.json({
      message: 'Session resumed successfully',
      session: {
        id: session._id,
        sessionId: session.sessionId,
        status: session.status
      }
    });
  } catch (error) {
    console.error('Resume session error:', error);
    res.status(500).json({ message: 'Server error during session resume' });
  }
});

// @route   PUT /api/sessions/:sessionId/slide
// @desc    Change current slide
// @access  Private
router.put('/:sessionId/slide', [
  auth,
  body('slideIndex')
    .isInt({ min: 0 })
    .withMessage('Slide index must be a non-negative integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const session = await Session.findBySessionId(req.params.sessionId);

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.presenter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { slideIndex } = req.body;

    // Validate slide index
    const presentation = await Presentation.findById(session.presentation);
    const activeSlides = presentation.getActiveSlides();
    
    if (slideIndex >= activeSlides.length) {
      return res.status(400).json({ message: 'Invalid slide index' });
    }

    await session.changeSlide(slideIndex);

    res.json({
      message: 'Slide changed successfully',
      session: {
        id: session._id,
        sessionId: session.sessionId,
        currentSlide: session.currentSlide
      }
    });
  } catch (error) {
    console.error('Change slide error:', error);
    res.status(500).json({ message: 'Server error during slide change' });
  }
});

// @route   GET /api/sessions/:sessionId/participants
// @desc    Get session participants
// @access  Private
router.get('/:sessionId/participants', auth, async (req, res) => {
  try {
    const session = await Session.findBySessionId(req.params.sessionId);

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.presenter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({
      participants: session.participants,
      count: session.participants.length
    });
  } catch (error) {
    console.error('Get participants error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/sessions/:sessionId/responses
// @desc    Get session responses
// @access  Private
router.get('/:sessionId/responses', auth, async (req, res) => {
  try {
    const { slideId } = req.query;
    const session = await Session.findBySessionId(req.params.sessionId);

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.presenter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    let responses = session.responses;
    if (slideId) {
      responses = session.getSlideResponses(slideId);
    }

    res.json({
      responses,
      count: responses.length
    });
  } catch (error) {
    console.error('Get responses error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/sessions/:sessionId/questions
// @desc    Get session questions
// @access  Private
router.get('/:sessionId/questions', auth, async (req, res) => {
  try {
    const { answered } = req.query;
    const session = await Session.findBySessionId(req.params.sessionId);

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.presenter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    let questions = session.questions;
    if (answered === 'false') {
      questions = session.getUnansweredQuestions();
    }

    res.json({
      questions,
      count: questions.length
    });
  } catch (error) {
    console.error('Get questions error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/sessions/:sessionId/questions/:questionId/answer
// @desc    Answer a question
// @access  Private
router.post('/:sessionId/questions/:questionId/answer', [
  auth,
  body('answer')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Answer must be between 1 and 1000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const session = await Session.findBySessionId(req.params.sessionId);

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.presenter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { answer } = req.body;

    await session.answerQuestion(req.params.questionId, answer);

    res.json({ message: 'Question answered successfully' });
  } catch (error) {
    console.error('Answer question error:', error);
    res.status(500).json({ message: 'Server error during question answering' });
  }
});

// @route   GET /api/sessions/join/:accessCode
// @desc    Join a session (public)
// @access  Public
router.get('/join/:accessCode', async (req, res) => {
  try {
    const session = await Session.findByAccessCode(req.params.accessCode)
      .populate('presentation', 'title slides settings');

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.status === 'ended') {
      return res.status(400).json({ message: 'Session has ended' });
    }

    res.json({
      session: {
        id: session._id,
        sessionId: session.sessionId,
        accessCode: session.accessCode,
        status: session.status,
        currentSlide: session.currentSlide,
        settings: session.settings,
        presentation: {
          id: session.presentation._id,
          title: session.presentation.title,
          slides: session.presentation.slides
        }
      }
    });
  } catch (error) {
    console.error('Join session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/sessions
// @desc    Get user's sessions
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    
    const query = { presenter: req.user.id, isActive: true };
    if (status) {
      query.status = status;
    }
    
    const skip = (page - 1) * limit;
    
    const sessions = await Session.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('presentation', 'title')
      .populate('presenter', 'name');
    
    const total = await Session.countDocuments(query);
    
    res.json({
      sessions,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
