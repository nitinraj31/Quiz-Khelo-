const express = require('express');
const { body, validationResult } = require('express-validator');
const Session = require('../models/Session');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/responses
// @desc    Submit a response (public)
// @access  Public
router.post('/', [
  body('sessionId')
    .isString()
    .withMessage('Session ID is required'),
  body('slideId')
    .isMongoId()
    .withMessage('Invalid slide ID'),
  body('participantId')
    .isString()
    .withMessage('Participant ID is required'),
  body('response')
    .exists()
    .withMessage('Response is required'),
  body('timeSpent')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Time spent must be a non-negative integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { sessionId, slideId, participantId, response, timeSpent } = req.body;

    // Find session
    const session = await Session.findBySessionId(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.status === 'ended') {
      return res.status(400).json({ message: 'Session has ended' });
    }

    // Check if participant exists
    const participant = session.participants.find(p => p.id === participantId);
    if (!participant) {
      return res.status(400).json({ message: 'Participant not found' });
    }

    // Check if slide exists in presentation
    const presentation = await require('../models/Presentation').findById(session.presentation);
    const slide = presentation.slides.find(s => s._id.toString() === slideId);
    if (!slide) {
      return res.status(400).json({ message: 'Slide not found' });
    }

    // Validate response based on slide type
    if (!validateResponse(slide, response)) {
      return res.status(400).json({ message: 'Invalid response format' });
    }

    // Check if participant has already responded to this slide
    const existingResponse = session.responses.find(r => 
      r.slideId.toString() === slideId && r.participantId === participantId
    );

    if (existingResponse && !slide.settings.allowMultipleAnswers) {
      return res.status(400).json({ message: 'You have already responded to this question' });
    }

    // Add response
    const responseData = {
      slideId,
      participantId,
      response,
      timeSpent: timeSpent || 0,
      isCorrect: slide.type === 'quiz' ? checkCorrectAnswer(slide, response) : null
    };

    await session.addResponse(responseData);

    res.json({
      message: 'Response submitted successfully',
      response: responseData
    });
  } catch (error) {
    console.error('Submit response error:', error);
    res.status(500).json({ message: 'Server error during response submission' });
  }
});

// @route   POST /api/responses/question
// @desc    Submit a question (public)
// @access  Public
router.post('/question', [
  body('sessionId')
    .isString()
    .withMessage('Session ID is required'),
  body('participantId')
    .isString()
    .withMessage('Participant ID is required'),
  body('question')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Question must be between 1 and 500 characters'),
  body('isAnonymous')
    .optional()
    .isBoolean()
    .withMessage('isAnonymous must be a boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { sessionId, participantId, question, isAnonymous = false } = req.body;

    // Find session
    const session = await Session.findBySessionId(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.status === 'ended') {
      return res.status(400).json({ message: 'Session has ended' });
    }

    // Check if participant exists
    const participant = session.participants.find(p => p.id === participantId);
    if (!participant) {
      return res.status(400).json({ message: 'Participant not found' });
    }

    // Add question
    const questionData = {
      participantId,
      question,
      isAnonymous
    };

    await session.addQuestion(questionData);

    res.json({
      message: 'Question submitted successfully',
      question: questionData
    });
  } catch (error) {
    console.error('Submit question error:', error);
    res.status(500).json({ message: 'Server error during question submission' });
  }
});

// @route   POST /api/responses/join
// @desc    Join session as participant (public)
// @access  Public
router.post('/join', [
  body('sessionId')
    .isString()
    .withMessage('Session ID is required'),
  body('name')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Name must be between 1 and 50 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('isAnonymous')
    .optional()
    .isBoolean()
    .withMessage('isAnonymous must be a boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { sessionId, name, email, isAnonymous = false } = req.body;

    // Find session
    const session = await Session.findBySessionId(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.status === 'ended') {
      return res.status(400).json({ message: 'Session has ended' });
    }

    // Check session settings
    if (!session.settings.allowAnonymous && isAnonymous) {
      return res.status(400).json({ message: 'Anonymous participation is not allowed' });
    }

    if (session.settings.requireNames && !name.trim()) {
      return res.status(400).json({ message: 'Name is required for this session' });
    }

    // Generate participant ID
    const participantId = generateParticipantId();

    // Create participant data
    const participantData = {
      id: participantId,
      name: name.trim(),
      email: email || null,
      isAnonymous,
      deviceInfo: {
        userAgent: req.headers['user-agent'] || '',
        platform: req.headers['sec-ch-ua-platform'] || '',
        language: req.headers['accept-language'] || ''
      }
    };

    // Add participant to session
    await session.addParticipant(participantData);

    res.json({
      message: 'Joined session successfully',
      participant: {
        id: participantId,
        name: participantData.name,
        isAnonymous: participantData.isAnonymous
      },
      session: {
        id: session._id,
        sessionId: session.sessionId,
        status: session.status,
        settings: session.settings
      }
    });
  } catch (error) {
    console.error('Join session error:', error);
    res.status(500).json({ message: 'Server error during session join' });
  }
});

// @route   GET /api/responses/:sessionId/summary
// @desc    Get response summary for a session (private)
// @access  Private
router.get('/:sessionId/summary', auth, async (req, res) => {
  try {
    const session = await Session.findBySessionId(req.params.sessionId);

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.presenter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get presentation details
    const presentation = await require('../models/Presentation').findById(session.presentation);
    const slides = presentation.getActiveSlides();

    // Generate summary for each slide
    const summary = slides.map(slide => {
      const slideResponses = session.getSlideResponses(slide._id);
      return generateSlideSummary(slide, slideResponses);
    });

    res.json({
      sessionId: session.sessionId,
      totalParticipants: session.participants.length,
      totalResponses: session.responses.length,
      engagementRate: session.getEngagementRate(),
      summary
    });
  } catch (error) {
    console.error('Get response summary error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper functions
function validateResponse(slide, response) {
  switch (slide.type) {
    case 'multiple-choice':
    case 'quiz':
      return Array.isArray(response) && response.every(r => 
        slide.options.some(opt => opt._id.toString() === r)
      );
    
    case 'word-cloud':
      return typeof response === 'string' && response.trim().length > 0;
    
    case 'rating-scale':
      const rating = parseInt(response);
      return !isNaN(rating) && rating >= slide.settings.ratingSettings.min && 
             rating <= slide.settings.ratingSettings.max;
    
    case 'open-text':
      return typeof response === 'string' && response.trim().length > 0;
    
    case 'ranking':
      return Array.isArray(response) && response.length === slide.options.length;
    
    default:
      return true;
  }
}

function checkCorrectAnswer(slide, response) {
  if (slide.type !== 'quiz') return null;
  
  const correctOptions = slide.options.filter(opt => opt.isCorrect).map(opt => opt._id.toString());
  const selectedOptions = Array.isArray(response) ? response : [response];
  
  if (correctOptions.length !== selectedOptions.length) return false;
  
  return correctOptions.every(opt => selectedOptions.includes(opt));
}

function generateParticipantId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 12; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function generateSlideSummary(slide, responses) {
  const summary = {
    slideId: slide._id,
    slideType: slide.type,
    title: slide.title,
    question: slide.question,
    totalResponses: responses.length,
    responses: []
  };

  switch (slide.type) {
    case 'multiple-choice':
    case 'quiz':
      const optionCounts = {};
      slide.options.forEach(opt => {
        optionCounts[opt._id.toString()] = 0;
      });
      
      responses.forEach(response => {
        const selectedOptions = Array.isArray(response.response) ? response.response : [response.response];
        selectedOptions.forEach(optId => {
          if (optionCounts[optId] !== undefined) {
            optionCounts[optId]++;
          }
        });
      });
      
      summary.responses = slide.options.map(opt => ({
        optionId: opt._id,
        text: opt.text,
        count: optionCounts[opt._id.toString()],
        percentage: responses.length > 0 ? (optionCounts[opt._id.toString()] / responses.length) * 100 : 0,
        isCorrect: opt.isCorrect
      }));
      break;
    
    case 'word-cloud':
      const wordCounts = {};
      responses.forEach(response => {
        const words = response.response.toLowerCase().split(/\s+/);
        words.forEach(word => {
          if (word.length > 0) {
            wordCounts[word] = (wordCounts[word] || 0) + 1;
          }
        });
      });
      
      summary.responses = Object.entries(wordCounts)
        .map(([word, count]) => ({ word, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, slide.settings.wordCloudSettings.maxWords);
      break;
    
    case 'rating-scale':
      const ratingCounts = {};
      const { min, max } = slide.settings.ratingSettings;
      for (let i = min; i <= max; i++) {
        ratingCounts[i] = 0;
      }
      
      responses.forEach(response => {
        const rating = parseInt(response.response);
        if (ratingCounts[rating] !== undefined) {
          ratingCounts[rating]++;
        }
      });
      
      summary.responses = Object.entries(ratingCounts).map(([rating, count]) => ({
        rating: parseInt(rating),
        count,
        percentage: responses.length > 0 ? (count / responses.length) * 100 : 0
      }));
      break;
    
    case 'open-text':
      summary.responses = responses.map(response => ({
        text: response.response,
        timestamp: response.timestamp,
        participantId: response.participantId
      }));
      break;
    
    case 'ranking':
      // Calculate average ranking for each option
      const rankingSums = {};
      slide.options.forEach(opt => {
        rankingSums[opt._id.toString()] = { sum: 0, count: 0 };
      });
      
      responses.forEach(response => {
        response.response.forEach((optionId, rank) => {
          if (rankingSums[optionId]) {
            rankingSums[optionId].sum += rank + 1;
            rankingSums[optionId].count++;
          }
        });
      });
      
      summary.responses = slide.options.map(opt => ({
        optionId: opt._id,
        text: opt.text,
        averageRank: rankingSums[opt._id.toString()].count > 0 
          ? rankingSums[opt._id.toString()].sum / rankingSums[opt._id.toString()].count 
          : 0
      })).sort((a, b) => a.averageRank - b.averageRank);
      break;
  }

  return summary;
}

module.exports = router;
