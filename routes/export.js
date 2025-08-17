const express = require('express');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const Session = require('../models/Session');
const Presentation = require('../models/Presentation');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/export/session/:sessionId/pdf
// @desc    Export session data as PDF
// @access  Private
router.get('/session/:sessionId/pdf', auth, async (req, res) => {
  try {
    const session = await Session.findBySessionId(req.params.sessionId)
      .populate('presentation', 'title slides');

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.presenter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Create PDF document
    const doc = new PDFDocument();
    
    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="session-${session.sessionId}.pdf"`);
    
    // Pipe PDF to response
    doc.pipe(res);

    // Add content to PDF
    await generateSessionPDF(doc, session);

    // Finalize PDF
    doc.end();
  } catch (error) {
    console.error('PDF export error:', error);
    res.status(500).json({ message: 'Server error during PDF export' });
  }
});

// @route   GET /api/export/session/:sessionId/excel
// @desc    Export session data as Excel
// @access  Private
router.get('/session/:sessionId/excel', auth, async (req, res) => {
  try {
    const session = await Session.findBySessionId(req.params.sessionId)
      .populate('presentation', 'title slides');

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (session.presenter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Create Excel workbook
    const workbook = new ExcelJS.Workbook();
    
    // Set response headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="session-${session.sessionId}.xlsx"`);

    // Generate Excel content
    await generateSessionExcel(workbook, session);

    // Write to response
    await workbook.xlsx.write(res);
  } catch (error) {
    console.error('Excel export error:', error);
    res.status(500).json({ message: 'Server error during Excel export' });
  }
});

// @route   GET /api/export/presentation/:id/pdf
// @desc    Export presentation data as PDF
// @access  Private
router.get('/presentation/:id/pdf', auth, async (req, res) => {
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

    // Create PDF document
    const doc = new PDFDocument();
    
    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="presentation-${presentation._id}.pdf"`);
    
    // Pipe PDF to response
    doc.pipe(res);

    // Add content to PDF
    await generatePresentationPDF(doc, presentation, sessions);

    // Finalize PDF
    doc.end();
  } catch (error) {
    console.error('Presentation PDF export error:', error);
    res.status(500).json({ message: 'Server error during PDF export' });
  }
});

// @route   GET /api/export/presentation/:id/excel
// @desc    Export presentation data as Excel
// @access  Private
router.get('/presentation/:id/excel', auth, async (req, res) => {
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

    // Create Excel workbook
    const workbook = new ExcelJS.Workbook();
    
    // Set response headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="presentation-${presentation._id}.xlsx"`);

    // Generate Excel content
    await generatePresentationExcel(workbook, presentation, sessions);

    // Write to response
    await workbook.xlsx.write(res);
  } catch (error) {
    console.error('Presentation Excel export error:', error);
    res.status(500).json({ message: 'Server error during Excel export' });
  }
});

// Helper functions for PDF generation
async function generateSessionPDF(doc, session) {
  // Title page
  doc.fontSize(24)
     .text('Khelo Quiz Session Report', { align: 'center' })
     .moveDown();
  
  doc.fontSize(16)
     .text(`Session: ${session.sessionId}`, { align: 'center' })
     .moveDown();
  
  doc.fontSize(14)
     .text(`Presentation: ${session.presentation.title}`, { align: 'center' })
     .moveDown(2);

  // Session overview
  doc.fontSize(16)
     .text('Session Overview')
     .moveDown();
  
  doc.fontSize(12)
     .text(`Start Time: ${session.stats.startTime ? session.stats.startTime.toLocaleString() : 'N/A'}`)
     .text(`End Time: ${session.stats.endTime ? session.stats.endTime.toLocaleString() : 'N/A'}`)
     .text(`Duration: ${session.stats.duration ? Math.floor(session.stats.duration / 60) : 0} minutes`)
     .text(`Total Participants: ${session.participants.length}`)
     .text(`Total Responses: ${session.responses.length}`)
     .text(`Engagement Rate: ${session.getEngagementRate()}%`)
     .moveDown(2);

  // Participants list
  doc.fontSize(16)
     .text('Participants')
     .moveDown();
  
  session.participants.forEach((participant, index) => {
    doc.fontSize(12)
       .text(`${index + 1}. ${participant.name}${participant.isAnonymous ? ' (Anonymous)' : ''}`)
       .text(`   Joined: ${participant.joinedAt.toLocaleString()}`)
       .text(`   Responses: ${participant.totalResponses}`)
       .moveDown();
  });

  // Slide responses
  doc.addPage();
  doc.fontSize(16)
     .text('Slide Responses')
     .moveDown();

  const slides = session.presentation.slides;
  slides.forEach((slide, slideIndex) => {
    const slideResponses = session.getSlideResponses(slide._id);
    
    doc.fontSize(14)
       .text(`Slide ${slideIndex + 1}: ${slide.title}`)
       .moveDown();
    
    doc.fontSize(12)
       .text(`Question: ${slide.question}`)
       .text(`Type: ${slide.type}`)
       .text(`Responses: ${slideResponses.length}`)
       .moveDown();

    // Add slide-specific response details
    addSlideResponseDetails(doc, slide, slideResponses);
    
    doc.moveDown(2);
  });

  // Questions (if any)
  if (session.questions.length > 0) {
    doc.addPage();
    doc.fontSize(16)
       .text('Questions & Answers')
       .moveDown();

    session.questions.forEach((question, index) => {
      const participant = session.participants.find(p => p.id === question.participantId);
      doc.fontSize(12)
         .text(`Q${index + 1}: ${question.question}`)
         .text(`From: ${question.isAnonymous ? 'Anonymous' : participant?.name || 'Unknown'}`)
         .text(`Time: ${question.timestamp.toLocaleString()}`);
      
      if (question.isAnswered) {
        doc.text(`Answer: ${question.answer}`)
           .text(`Answered: ${question.answeredAt.toLocaleString()}`);
      } else {
        doc.text('Status: Unanswered');
      }
      doc.moveDown();
    });
  }
}

async function generatePresentationPDF(doc, presentation, sessions) {
  // Title page
  doc.fontSize(24)
     .text('Khelo Quiz Presentation Report', { align: 'center' })
     .moveDown();
  
  doc.fontSize(16)
     .text(`Presentation: ${presentation.title}`, { align: 'center' })
     .moveDown();
  
  doc.fontSize(14)
     .text(`Created: ${presentation.createdAt.toLocaleDateString()}`, { align: 'center' })
     .moveDown(2);

  // Presentation overview
  doc.fontSize(16)
     .text('Presentation Overview')
     .moveDown();
  
  doc.fontSize(12)
     .text(`Total Sessions: ${sessions.length}`)
     .text(`Total Participants: ${presentation.stats.totalParticipants}`)
     .text(`Total Responses: ${presentation.stats.totalResponses}`)
     .text(`Average Engagement: ${presentation.stats.averageEngagement.toFixed(2)}%`)
     .moveDown(2);

  // Sessions summary
  doc.fontSize(16)
     .text('Sessions Summary')
     .moveDown();

  sessions.forEach((session, index) => {
    doc.fontSize(12)
       .text(`Session ${index + 1}: ${session.sessionId}`)
       .text(`   Date: ${session.createdAt.toLocaleDateString()}`)
       .text(`   Participants: ${session.participants.length}`)
       .text(`   Responses: ${session.responses.length}`)
       .text(`   Duration: ${session.stats.duration ? Math.floor(session.stats.duration / 60) : 0} minutes`)
       .moveDown();
  });

  // Slides overview
  doc.addPage();
  doc.fontSize(16)
     .text('Slides Overview')
     .moveDown();

  const slides = presentation.getActiveSlides();
  slides.forEach((slide, index) => {
    doc.fontSize(14)
       .text(`Slide ${index + 1}: ${slide.title}`)
       .moveDown();
    
    doc.fontSize(12)
       .text(`Type: ${slide.type}`)
       .text(`Question: ${slide.question}`)
       .moveDown();
  });
}

// Helper functions for Excel generation
async function generateSessionExcel(workbook, session) {
  // Session overview worksheet
  const overviewSheet = workbook.addWorksheet('Session Overview');
  
  overviewSheet.columns = [
    { header: 'Property', key: 'property', width: 20 },
    { header: 'Value', key: 'value', width: 30 }
  ];

  overviewSheet.addRows([
    { property: 'Session ID', value: session.sessionId },
    { property: 'Presentation', value: session.presentation.title },
    { property: 'Start Time', value: session.stats.startTime ? session.stats.startTime.toLocaleString() : 'N/A' },
    { property: 'End Time', value: session.stats.endTime ? session.stats.endTime.toLocaleString() : 'N/A' },
    { property: 'Duration (minutes)', value: session.stats.duration ? Math.floor(session.stats.duration / 60) : 0 },
    { property: 'Total Participants', value: session.participants.length },
    { property: 'Total Responses', value: session.responses.length },
    { property: 'Engagement Rate (%)', value: session.getEngagementRate() }
  ]);

  // Participants worksheet
  const participantsSheet = workbook.addWorksheet('Participants');
  
  participantsSheet.columns = [
    { header: 'ID', key: 'id', width: 15 },
    { header: 'Name', key: 'name', width: 20 },
    { header: 'Email', key: 'email', width: 25 },
    { header: 'Joined At', key: 'joinedAt', width: 20 },
    { header: 'Total Responses', key: 'totalResponses', width: 15 },
    { header: 'Anonymous', key: 'isAnonymous', width: 10 }
  ];

  session.participants.forEach(participant => {
    participantsSheet.addRow({
      id: participant.id,
      name: participant.name,
      email: participant.email || '',
      joinedAt: participant.joinedAt.toLocaleString(),
      totalResponses: participant.totalResponses,
      isAnonymous: participant.isAnonymous ? 'Yes' : 'No'
    });
  });

  // Responses worksheet
  const responsesSheet = workbook.addWorksheet('Responses');
  
  responsesSheet.columns = [
    { header: 'Slide ID', key: 'slideId', width: 15 },
    { header: 'Participant ID', key: 'participantId', width: 15 },
    { header: 'Response', key: 'response', width: 30 },
    { header: 'Timestamp', key: 'timestamp', width: 20 },
    { header: 'Time Spent (s)', key: 'timeSpent', width: 15 },
    { header: 'Correct', key: 'isCorrect', width: 10 }
  ];

  session.responses.forEach(response => {
    responsesSheet.addRow({
      slideId: response.slideId.toString(),
      participantId: response.participantId,
      response: JSON.stringify(response.response),
      timestamp: response.timestamp.toLocaleString(),
      timeSpent: response.timeSpent || 0,
      isCorrect: response.isCorrect === null ? 'N/A' : (response.isCorrect ? 'Yes' : 'No')
    });
  });

  // Questions worksheet
  if (session.questions.length > 0) {
    const questionsSheet = workbook.addWorksheet('Questions');
    
    questionsSheet.columns = [
      { header: 'Participant ID', key: 'participantId', width: 15 },
      { header: 'Question', key: 'question', width: 40 },
      { header: 'Timestamp', key: 'timestamp', width: 20 },
      { header: 'Answered', key: 'isAnswered', width: 10 },
      { header: 'Answer', key: 'answer', width: 40 },
      { header: 'Anonymous', key: 'isAnonymous', width: 10 }
    ];

    session.questions.forEach(question => {
      questionsSheet.addRow({
        participantId: question.participantId,
        question: question.question,
        timestamp: question.timestamp.toLocaleString(),
        isAnswered: question.isAnswered ? 'Yes' : 'No',
        answer: question.answer || '',
        isAnonymous: question.isAnonymous ? 'Yes' : 'No'
      });
    });
  }
}

async function generatePresentationExcel(workbook, presentation, sessions) {
  // Presentation overview worksheet
  const overviewSheet = workbook.addWorksheet('Presentation Overview');
  
  overviewSheet.columns = [
    { header: 'Property', key: 'property', width: 20 },
    { header: 'Value', key: 'value', width: 30 }
  ];

  overviewSheet.addRows([
    { property: 'Title', value: presentation.title },
    { property: 'Description', value: presentation.description || 'N/A' },
    { property: 'Category', value: presentation.category },
    { property: 'Created', value: presentation.createdAt.toLocaleDateString() },
    { property: 'Total Sessions', value: sessions.length },
    { property: 'Total Participants', value: presentation.stats.totalParticipants },
    { property: 'Total Responses', value: presentation.stats.totalResponses },
    { property: 'Average Engagement (%)', value: presentation.stats.averageEngagement.toFixed(2) }
  ]);

  // Sessions worksheet
  const sessionsSheet = workbook.addWorksheet('Sessions');
  
  sessionsSheet.columns = [
    { header: 'Session ID', key: 'sessionId', width: 15 },
    { header: 'Date', key: 'date', width: 15 },
    { header: 'Participants', key: 'participants', width: 15 },
    { header: 'Responses', key: 'responses', width: 15 },
    { header: 'Duration (minutes)', key: 'duration', width: 15 },
    { header: 'Status', key: 'status', width: 10 }
  ];

  sessions.forEach(session => {
    sessionsSheet.addRow({
      sessionId: session.sessionId,
      date: session.createdAt.toLocaleDateString(),
      participants: session.participants.length,
      responses: session.responses.length,
      duration: session.stats.duration ? Math.floor(session.stats.duration / 60) : 0,
      status: session.status
    });
  });

  // Slides worksheet
  const slidesSheet = workbook.addWorksheet('Slides');
  
  slidesSheet.columns = [
    { header: 'Order', key: 'order', width: 10 },
    { header: 'Title', key: 'title', width: 30 },
    { header: 'Type', key: 'type', width: 15 },
    { header: 'Question', key: 'question', width: 40 }
  ];

  const slides = presentation.getActiveSlides();
  slides.forEach(slide => {
    slidesSheet.addRow({
      order: slide.order,
      title: slide.title,
      type: slide.type,
      question: slide.question
    });
  });
}

// Helper function for slide response details in PDF
function addSlideResponseDetails(doc, slide, responses) {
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
      
      slide.options.forEach(opt => {
        const count = optionCounts[opt._id.toString()];
        const percentage = responses.length > 0 ? (count / responses.length) * 100 : 0;
        doc.fontSize(10)
           .text(`  ${opt.text}: ${count} (${percentage.toFixed(1)}%)${opt.isCorrect ? ' ✓' : ''}`);
      });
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
      
      Object.entries(ratingCounts).forEach(([rating, count]) => {
        const percentage = responses.length > 0 ? (count / responses.length) * 100 : 0;
        doc.fontSize(10)
           .text(`  Rating ${rating}: ${count} (${percentage.toFixed(1)}%)`);
      });
      break;
    
    case 'word-cloud':
    case 'open-text':
      doc.fontSize(10)
         .text('Responses:');
      responses.slice(0, 10).forEach(response => {
        doc.text(`  - ${response.response}`);
      });
      if (responses.length > 10) {
        doc.text(`  ... and ${responses.length - 10} more responses`);
      }
      break;
  }
}

module.exports = router;
