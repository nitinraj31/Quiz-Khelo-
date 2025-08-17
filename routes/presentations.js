const express = require('express');
const { body, validationResult } = require('express-validator');
const Presentation = require('../models/Presentation');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/presentations
// @desc    Get all presentations for current user
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, search, category, sort = 'createdAt' } = req.query;
    
    const query = { creator: req.user.id, isActive: true };
    
    // Search functionality
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }
    
    // Category filter
    if (category && category !== 'all') {
      query.category = category;
    }
    
    // Pagination
    const skip = (page - 1) * limit;
    
    // Get presentations
    const presentations = await Presentation.find(query)
      .sort({ [sort]: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('creator', 'name email');
    
    // Get total count
    const total = await Presentation.countDocuments(query);
    
    res.json({
      presentations,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get presentations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/presentations
// @desc    Create a new presentation
// @access  Private
router.post('/', [
  auth,
  body('title')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Title must be between 1 and 100 characters'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description cannot be more than 500 characters'),
  body('category')
    .optional()
    .isIn(['education', 'business', 'training', 'events', 'research', 'other'])
    .withMessage('Invalid category'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('tags.*')
    .optional()
    .isLength({ max: 20 })
    .withMessage('Each tag cannot be more than 20 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Check user's plan limits
    const canCreate = req.user.canCreatePresentation();
    if (!canCreate) {
      return res.status(403).json({ 
        message: 'You have reached your plan limit for presentations. Please upgrade to create more.' 
      });
    }

    const { title, description, category, tags, settings } = req.body;

    const presentation = new Presentation({
      title,
      description,
      category: category || 'other',
      tags: tags || [],
      creator: req.user.id,
      settings: settings || {}
    });

    await presentation.save();

    // Update user stats
    req.user.stats.totalPresentations += 1;
    await req.user.save();

    res.status(201).json({
      message: 'Presentation created successfully',
      presentation
    });
  } catch (error) {
    console.error('Create presentation error:', error);
    res.status(500).json({ message: 'Server error during presentation creation' });
  }
});

// @route   GET /api/presentations/:id
// @desc    Get a specific presentation
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const presentation = await Presentation.findOne({
      _id: req.params.id,
      creator: req.user.id,
      isActive: true
    }).populate('creator', 'name email');

    if (!presentation) {
      return res.status(404).json({ message: 'Presentation not found' });
    }

    res.json({ presentation });
  } catch (error) {
    console.error('Get presentation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/presentations/:id
// @desc    Update a presentation
// @access  Private
router.put('/:id', [
  auth,
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Title must be between 1 and 100 characters'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description cannot be more than 500 characters'),
  body('category')
    .optional()
    .isIn(['education', 'business', 'training', 'events', 'research', 'other'])
    .withMessage('Invalid category')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const presentation = await Presentation.findOne({
      _id: req.params.id,
      creator: req.user.id,
      isActive: true
    });

    if (!presentation) {
      return res.status(404).json({ message: 'Presentation not found' });
    }

    // Update fields
    const { title, description, category, tags, settings, access } = req.body;
    if (title) presentation.title = title;
    if (description !== undefined) presentation.description = description;
    if (category) presentation.category = category;
    if (tags) presentation.tags = tags;
    if (settings) presentation.settings = { ...presentation.settings, ...settings };
    if (access) presentation.access = { ...presentation.access, ...access };

    await presentation.save();

    res.json({
      message: 'Presentation updated successfully',
      presentation
    });
  } catch (error) {
    console.error('Update presentation error:', error);
    res.status(500).json({ message: 'Server error during presentation update' });
  }
});

// @route   DELETE /api/presentations/:id
// @desc    Delete a presentation
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const presentation = await Presentation.findOne({
      _id: req.params.id,
      creator: req.user.id,
      isActive: true
    });

    if (!presentation) {
      return res.status(404).json({ message: 'Presentation not found' });
    }

    // Soft delete
    presentation.isActive = false;
    presentation.isArchived = true;
    await presentation.save();

    // Update user stats
    req.user.stats.totalPresentations = Math.max(0, req.user.stats.totalPresentations - 1);
    await req.user.save();

    res.json({ message: 'Presentation deleted successfully' });
  } catch (error) {
    console.error('Delete presentation error:', error);
    res.status(500).json({ message: 'Server error during presentation deletion' });
  }
});

// @route   POST /api/presentations/:id/slides
// @desc    Add a slide to presentation
// @access  Private
router.post('/:id/slides', [
  auth,
  body('type')
    .isIn(['multiple-choice', 'word-cloud', 'rating-scale', 'open-text', 'quiz', 'q-and-a', 'ranking', 'image-poll'])
    .withMessage('Invalid slide type'),
  body('title')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('question')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Question must be between 1 and 500 characters'),
  body('options')
    .optional()
    .isArray()
    .withMessage('Options must be an array'),
  body('options.*.text')
    .optional()
    .isLength({ max: 200 })
    .withMessage('Option text cannot be more than 200 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const presentation = await Presentation.findOne({
      _id: req.params.id,
      creator: req.user.id,
      isActive: true
    });

    if (!presentation) {
      return res.status(404).json({ message: 'Presentation not found' });
    }

    // Check slide limit based on user's plan
    const limits = req.user.getPlanLimits();
    if (limits.slides !== -1 && presentation.slides.length >= limits.slides) {
      return res.status(403).json({ 
        message: `You have reached your plan limit of ${limits.slides} slides. Please upgrade to add more slides.` 
      });
    }

    const slideData = {
      ...req.body,
      order: presentation.slides.length + 1
    };

    await presentation.addSlide(slideData);

    res.status(201).json({
      message: 'Slide added successfully',
      slide: presentation.slides[presentation.slides.length - 1]
    });
  } catch (error) {
    console.error('Add slide error:', error);
    res.status(500).json({ message: 'Server error during slide addition' });
  }
});

// @route   PUT /api/presentations/:id/slides/:slideId
// @desc    Update a slide
// @access  Private
router.put('/:id/slides/:slideId', [
  auth,
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('question')
    .optional()
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Question must be between 1 and 500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const presentation = await Presentation.findOne({
      _id: req.params.id,
      creator: req.user.id,
      isActive: true
    });

    if (!presentation) {
      return res.status(404).json({ message: 'Presentation not found' });
    }

    await presentation.updateSlide(req.params.slideId, req.body);

    res.json({ message: 'Slide updated successfully' });
  } catch (error) {
    console.error('Update slide error:', error);
    res.status(500).json({ message: 'Server error during slide update' });
  }
});

// @route   DELETE /api/presentations/:id/slides/:slideId
// @desc    Delete a slide
// @access  Private
router.delete('/:id/slides/:slideId', auth, async (req, res) => {
  try {
    const presentation = await Presentation.findOne({
      _id: req.params.id,
      creator: req.user.id,
      isActive: true
    });

    if (!presentation) {
      return res.status(404).json({ message: 'Presentation not found' });
    }

    await presentation.deleteSlide(req.params.slideId);

    res.json({ message: 'Slide deleted successfully' });
  } catch (error) {
    console.error('Delete slide error:', error);
    res.status(500).json({ message: 'Server error during slide deletion' });
  }
});

// @route   POST /api/presentations/:id/slides/reorder
// @desc    Reorder slides
// @access  Private
router.post('/:id/slides/reorder', [
  auth,
  body('slideOrders')
    .isArray()
    .withMessage('Slide orders must be an array'),
  body('slideOrders.*.slideId')
    .isMongoId()
    .withMessage('Invalid slide ID'),
  body('slideOrders.*.newOrder')
    .isInt({ min: 1 })
    .withMessage('New order must be a positive integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const presentation = await Presentation.findOne({
      _id: req.params.id,
      creator: req.user.id,
      isActive: true
    });

    if (!presentation) {
      return res.status(404).json({ message: 'Presentation not found' });
    }

    await presentation.reorderSlides(req.body.slideOrders);

    res.json({ message: 'Slides reordered successfully' });
  } catch (error) {
    console.error('Reorder slides error:', error);
    res.status(500).json({ message: 'Server error during slide reordering' });
  }
});

// @route   POST /api/presentations/:id/clone
// @desc    Clone a presentation
// @access  Private
router.post('/:id/clone', auth, async (req, res) => {
  try {
    const presentation = await Presentation.findOne({
      _id: req.params.id,
      creator: req.user.id,
      isActive: true
    });

    if (!presentation) {
      return res.status(404).json({ message: 'Presentation not found' });
    }

    // Check if user can create more presentations
    const canCreate = req.user.canCreatePresentation();
    if (!canCreate) {
      return res.status(403).json({ 
        message: 'You have reached your plan limit for presentations. Please upgrade to create more.' 
      });
    }

    const clonedPresentation = await presentation.clone(req.user.id);

    // Update user stats
    req.user.stats.totalPresentations += 1;
    await req.user.save();

    res.status(201).json({
      message: 'Presentation cloned successfully',
      presentation: clonedPresentation
    });
  } catch (error) {
    console.error('Clone presentation error:', error);
    res.status(500).json({ message: 'Server error during presentation cloning' });
  }
});

// @route   GET /api/presentations/templates
// @desc    Get presentation templates
// @access  Public
router.get('/templates', async (req, res) => {
  try {
    const { category } = req.query;
    const templates = await Presentation.findTemplates(category);
    
    res.json({ templates });
  } catch (error) {
    console.error('Get templates error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/presentations/public
// @desc    Get public presentations
// @access  Public
router.get('/public', async (req, res) => {
  try {
    const { page = 1, limit = 10, category } = req.query;
    
    const query = { 'access.isPublic': true, isActive: true };
    if (category && category !== 'all') {
      query.category = category;
    }
    
    const skip = (page - 1) * limit;
    
    const presentations = await Presentation.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('creator', 'name');
    
    const total = await Presentation.countDocuments(query);
    
    res.json({
      presentations,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get public presentations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
