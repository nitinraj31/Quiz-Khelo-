const express = require('express');
const Session = require('../models/Session');
const Presentation = require('../models/Presentation');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/analytics/dashboard
// @desc    Get dashboard analytics for user
// @access  Private
router.get('/dashboard', auth, async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    
    // Calculate date range
    const now = new Date();
    let startDate;
    switch (period) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // Get sessions in date range
    const sessions = await Session.find({
      presenter: req.user.id,
      createdAt: { $gte: startDate },
      isActive: true
    });

    // Calculate metrics
    const totalSessions = sessions.length;
    const totalParticipants = sessions.reduce((sum, session) => sum + session.stats.maxParticipants, 0);
    const totalResponses = sessions.reduce((sum, session) => sum + session.stats.totalResponses, 0);
    const averageEngagement = totalParticipants > 0 ? (totalResponses / totalParticipants) * 100 : 0;

    // Get presentations created in date range
    const presentations = await Presentation.find({
      creator: req.user.id,
      createdAt: { $gte: startDate },
      isActive: true
    });

    // Get top performing presentations
    const topPresentations = await Presentation.find({
      creator: req.user.id,
      isActive: true
    })
    .sort({ 'stats.averageEngagement': -1 })
    .limit(5)
    .select('title stats');

    // Get recent activity
    const recentSessions = await Session.find({
      presenter: req.user.id,
      isActive: true
    })
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('presentation', 'title');

    // Get engagement trends
    const engagementTrends = await getEngagementTrends(req.user.id, startDate);

    res.json({
      overview: {
        totalSessions,
        totalParticipants,
        totalResponses,
        averageEngagement: Math.round(averageEngagement * 100) / 100,
        totalPresentations: presentations.length
      },
      topPresentations,
      recentSessions,
      engagementTrends
    });
  } catch (error) {
    console.error('Dashboard analytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/analytics/presentation/:id
// @desc    Get analytics for a specific presentation
// @access  Private
router.get('/presentation/:id', auth, async (req, res) => {
  try {
    const presentation = await Presentation.findOne({
      _id: req.params.id,
      creator: req.user.id,
      isActive: true
    });

    if (!presentation) {
      return res.status(404).json({ message: 'Presentation not found' });
    }

    // Get all sessions for this presentation
    const sessions = await Session.find({
      presentation: req.params.id,
      isActive: true
    }).sort({ createdAt: -1 });

    // Calculate presentation metrics
    const totalSessions = sessions.length;
    const totalParticipants = sessions.reduce((sum, session) => sum + session.stats.maxParticipants, 0);
    const totalResponses = sessions.reduce((sum, session) => sum + session.stats.totalResponses, 0);
    const averageEngagement = totalParticipants > 0 ? (totalResponses / totalParticipants) * 100 : 0;

    // Get slide performance
    const slidePerformance = await getSlidePerformance(req.params.id, sessions);

    // Get session trends
    const sessionTrends = await getSessionTrends(req.params.id);

    // Get participant demographics
    const participantDemographics = await getParticipantDemographics(sessions);

    res.json({
      presentation: {
        id: presentation._id,
        title: presentation.title,
        stats: presentation.stats
      },
      metrics: {
        totalSessions,
        totalParticipants,
        totalResponses,
        averageEngagement: Math.round(averageEngagement * 100) / 100
      },
      slidePerformance,
      sessionTrends,
      participantDemographics,
      sessions: sessions.map(session => ({
        id: session._id,
        sessionId: session.sessionId,
        createdAt: session.createdAt,
        stats: session.stats
      }))
    });
  } catch (error) {
    console.error('Presentation analytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/analytics/session/:sessionId
// @desc    Get detailed analytics for a specific session
// @access  Private
router.get('/session/:sessionId', auth, async (req, res) => {
  try {
    const session = await Session.findBySessionId(req.params.sessionId)
      .populate('presentation', 'title slides');

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.presenter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get slide-by-slide analysis
    const slideAnalysis = await getSlideAnalysis(session);

    // Get participant engagement
    const participantEngagement = await getParticipantEngagement(session);

    // Get response timing analysis
    const responseTiming = await getResponseTiming(session);

    // Get question analysis (for Q&A slides)
    const questionAnalysis = await getQuestionAnalysis(session);

    res.json({
      session: {
        id: session._id,
        sessionId: session.sessionId,
        status: session.status,
        stats: session.stats
      },
      slideAnalysis,
      participantEngagement,
      responseTiming,
      questionAnalysis
    });
  } catch (error) {
    console.error('Session analytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/analytics/export/:sessionId
// @desc    Export session data for analysis
// @access  Private
router.get('/export/:sessionId', auth, async (req, res) => {
  try {
    const session = await Session.findBySessionId(req.params.sessionId)
      .populate('presentation', 'title slides');

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.presenter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Prepare export data
    const exportData = {
      sessionInfo: {
        sessionId: session.sessionId,
        accessCode: session.accessCode,
        startTime: session.stats.startTime,
        endTime: session.stats.endTime,
        duration: session.stats.duration,
        totalParticipants: session.participants.length,
        totalResponses: session.responses.length
      },
      participants: session.participants.map(p => ({
        id: p.id,
        name: p.name,
        email: p.email,
        joinedAt: p.joinedAt,
        totalResponses: p.totalResponses,
        isAnonymous: p.isAnonymous
      })),
      responses: session.responses.map(r => ({
        slideId: r.slideId,
        participantId: r.participantId,
        response: r.response,
        timestamp: r.timestamp,
        timeSpent: r.timeSpent,
        isCorrect: r.isCorrect
      })),
      questions: session.questions.map(q => ({
        participantId: q.participantId,
        question: q.question,
        timestamp: q.timestamp,
        isAnswered: q.isAnswered,
        answer: q.answer,
        answeredAt: q.answeredAt,
        isAnonymous: q.isAnonymous
      }))
    };

    res.json(exportData);
  } catch (error) {
    console.error('Export analytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper functions
async function getEngagementTrends(userId, startDate) {
  const sessions = await Session.find({
    presenter: userId,
    createdAt: { $gte: startDate },
    isActive: true
  }).sort({ createdAt: 1 });

  // Group by date and calculate daily engagement
  const dailyEngagement = {};
  sessions.forEach(session => {
    const date = session.createdAt.toISOString().split('T')[0];
    if (!dailyEngagement[date]) {
      dailyEngagement[date] = {
        sessions: 0,
        participants: 0,
        responses: 0
      };
    }
    dailyEngagement[date].sessions += 1;
    dailyEngagement[date].participants += session.stats.maxParticipants;
    dailyEngagement[date].responses += session.stats.totalResponses;
  });

  return Object.entries(dailyEngagement).map(([date, data]) => ({
    date,
    engagement: data.participants > 0 ? (data.responses / data.participants) * 100 : 0,
    sessions: data.sessions,
    participants: data.participants,
    responses: data.responses
  }));
}

async function getSlidePerformance(presentationId, sessions) {
  const presentation = await Presentation.findById(presentationId);
  const slides = presentation.getActiveSlides();

  return slides.map(slide => {
    const slideResponses = [];
    sessions.forEach(session => {
      const responses = session.getSlideResponses(slide._id);
      slideResponses.push(...responses);
    });

    const totalResponses = slideResponses.length;
    const averageTime = slideResponses.length > 0 
      ? slideResponses.reduce((sum, r) => sum + (r.timeSpent || 0), 0) / slideResponses.length 
      : 0;

    return {
      slideId: slide._id,
      title: slide.title,
      type: slide.type,
      totalResponses,
      averageTime: Math.round(averageTime * 100) / 100,
      responseRate: sessions.length > 0 ? (totalResponses / sessions.length) : 0
    };
  });
}

async function getSessionTrends(presentationId) {
  const sessions = await Session.find({
    presentation: presentationId,
    isActive: true
  }).sort({ createdAt: 1 });

  return sessions.map(session => ({
    date: session.createdAt,
    participants: session.stats.maxParticipants,
    responses: session.stats.totalResponses,
    engagement: session.stats.maxParticipants > 0 
      ? (session.stats.totalResponses / session.stats.maxParticipants) * 100 
      : 0
  }));
}

async function getParticipantDemographics(sessions) {
  const participants = sessions.flatMap(session => session.participants);
  
  // Device/platform analysis
  const platforms = {};
  participants.forEach(p => {
    const platform = p.deviceInfo?.platform || 'Unknown';
    platforms[platform] = (platforms[platform] || 0) + 1;
  });

  // Language analysis
  const languages = {};
  participants.forEach(p => {
    const lang = p.deviceInfo?.language?.split(',')[0] || 'Unknown';
    languages[lang] = (languages[lang] || 0) + 1;
  });

  return {
    totalParticipants: participants.length,
    anonymousParticipants: participants.filter(p => p.isAnonymous).length,
    platforms,
    languages
  };
}

async function getSlideAnalysis(session) {
  const slides = session.presentation.slides;
  
  return slides.map(slide => {
    const responses = session.getSlideResponses(slide._id);
    const totalResponses = responses.length;
    
    let analysis = {
      slideId: slide._id,
      title: slide.title,
      type: slide.type,
      totalResponses,
      responseRate: session.participants.length > 0 
        ? (totalResponses / session.participants.length) * 100 
        : 0
    };

    // Add type-specific analysis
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
        
        analysis.options = slide.options.map(opt => ({
          text: opt.text,
          count: optionCounts[opt._id.toString()],
          percentage: totalResponses > 0 ? (optionCounts[opt._id.toString()] / totalResponses) * 100 : 0,
          isCorrect: opt.isCorrect
        }));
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
        
        analysis.ratings = Object.entries(ratingCounts).map(([rating, count]) => ({
          rating: parseInt(rating),
          count,
          percentage: totalResponses > 0 ? (count / totalResponses) * 100 : 0
        }));
        break;
    }

    return analysis;
  });
}

async function getParticipantEngagement(session) {
  return session.participants.map(participant => {
    const participantResponses = session.responses.filter(r => r.participantId === participant.id);
    const totalSlides = session.presentation.slides.length;
    
    return {
      id: participant.id,
      name: participant.name,
      isAnonymous: participant.isAnonymous,
      totalResponses: participantResponses.length,
      responseRate: totalSlides > 0 ? (participantResponses.length / totalSlides) * 100 : 0,
      averageTimeSpent: participantResponses.length > 0 
        ? participantResponses.reduce((sum, r) => sum + (r.timeSpent || 0), 0) / participantResponses.length 
        : 0
    };
  }).sort((a, b) => b.responseRate - a.responseRate);
}

async function getResponseTiming(session) {
  const responses = session.responses;
  
  // Group responses by time intervals
  const timeIntervals = {};
  responses.forEach(response => {
    const timeSpent = response.timeSpent || 0;
    const interval = Math.floor(timeSpent / 10) * 10; // 10-second intervals
    const key = `${interval}-${interval + 9}s`;
    timeIntervals[key] = (timeIntervals[key] || 0) + 1;
  });

  return {
    totalResponses: responses.length,
    averageTimeSpent: responses.length > 0 
      ? responses.reduce((sum, r) => sum + (r.timeSpent || 0), 0) / responses.length 
      : 0,
    timeDistribution: Object.entries(timeIntervals).map(([interval, count]) => ({
      interval,
      count,
      percentage: (count / responses.length) * 100
    }))
  };
}

async function getQuestionAnalysis(session) {
  const questions = session.questions;
  
  return {
    totalQuestions: questions.length,
    answeredQuestions: questions.filter(q => q.isAnswered).length,
    unansweredQuestions: questions.filter(q => !q.isAnswered).length,
    anonymousQuestions: questions.filter(q => q.isAnonymous).length,
    questionsByParticipant: questions.reduce((acc, question) => {
      const participantId = question.participantId;
      if (!acc[participantId]) {
        acc[participantId] = 0;
      }
      acc[participantId]++;
      return acc;
    }, {})
  };
}

module.exports = router;
