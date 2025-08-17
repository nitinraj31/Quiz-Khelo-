# 🎮 Khelo Quiz - Interactive Presentation Platform

A modern, real-time interactive presentation and quiz platform built with the MERN stack. Create engaging presentations, polls, quizzes, and word clouds that captivate your audience in real-time.

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- MongoDB (local or cloud)

### Installation & Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd khelo-quiz
   ```

2. **Install dependencies**
   ```bash
   # Install backend dependencies
   npm install
   
   # Install frontend dependencies
   cd client
   npm install
   cd ..
   ```

3. **Environment Setup**
   ```bash
   # Copy environment variables
   cp env.example .env
   
   # Edit .env with your configuration
   nano .env
   ```

4. **Start the application**
   ```bash
   # For Windows users
   start.bat
   
   # For Unix/Linux/Mac users
   chmod +x start.sh
   ./start.sh
   
   # Or manually
   npm run dev
   ```

5. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

## 📁 Project Structure

```
khelo-quiz/
├── index.html                 # Main landing page
├── pages/                     # HTML pages
│   ├── login.html            # User authentication
│   ├── signup.html           # User registration
│   ├── dashboard.html        # User dashboard
│   ├── create.html           # Presentation creator
│   ├── present.html          # Live presentation view
│   └── join.html             # Participant join interface
├── css/
│   └── style.css             # Main stylesheet
├── js/
│   └── shared.js             # Shared JavaScript utilities
├── client/                   # React frontend (optional)
├── server.js                 # Express server
├── models/                   # MongoDB schemas
├── routes/                   # API routes
├── middleware/               # Express middleware
├── utils/                    # Utility functions
└── package.json              # Dependencies and scripts
```

## 🔗 File Interlinking System

### Navigation Flow
1. **Landing Page** (`index.html`)
   - Links to: `pages/signup.html`, `pages/login.html`, `pages/dashboard.html`
   - Features: Hero section, feature showcase, pricing, integrations

2. **Authentication Pages**
   - `pages/login.html` ↔ `pages/signup.html` (cross-linking)
   - Both redirect to `pages/dashboard.html` on success

3. **Dashboard** (`pages/dashboard.html`)
   - Links to: `pages/create.html`, `pages/present.html`
   - Back to: `../index.html` (home)

4. **Create Page** (`pages/create.html`)
   - Links to: `pages/present.html` (for live presentation)
   - Back to: `pages/dashboard.html`

5. **Present Page** (`pages/present.html`)
   - Generates session codes for `pages/join.html`
   - Back to: `pages/dashboard.html`

6. **Join Page** (`pages/join.html`)
   - Standalone participant interface
   - No authentication required

### Shared Resources
- **CSS**: All pages use `../css/style.css`
- **JavaScript**: All pages include `../js/shared.js`
- **Fonts**: Google Fonts (Inter) loaded on all pages
- **Icons**: Font Awesome 6.0.0
- **Styling**: Tailwind CSS (CDN)

### Authentication Flow
```javascript
// Shared authentication functions
checkAuthStatus()           // Check if user is logged in
updateNavigationForAuth()   // Update UI based on auth status
apiRequest()               // Make authenticated API calls
```

## 🎯 Key Features

### For Presenters
- ✅ **Interactive Quizzes** - Multiple choice, true/false, matching
- ✅ **Real-time Polls** - Live voting with instant results
- ✅ **Word Clouds** - Visual representation of text responses
- ✅ **Live Q&A** - Audience questions with upvoting
- ✅ **Rating Scales** - Numeric and emoji-based ratings
- ✅ **Open Text** - Free-form responses
- ✅ **Session Management** - Start, pause, end sessions
- ✅ **Analytics** - Detailed response analysis
- ✅ **Data Export** - PDF and Excel reports

### For Participants
- ✅ **Easy Join** - Simple 6-digit code entry
- ✅ **Mobile Friendly** - Works on any device
- ✅ **Real-time Updates** - Instant response feedback
- ✅ **No Registration** - Join anonymously
- ✅ **Multiple Response Types** - Vote, type, rate, ask questions

## 🔧 Technical Features

### Backend (Node.js/Express)
- **Authentication**: JWT-based with email verification
- **Real-time**: Socket.IO for live updates
- **Database**: MongoDB with Mongoose ODM
- **Security**: Helmet, CORS, rate limiting
- **File Handling**: Multer for uploads
- **Email**: Nodemailer for notifications
- **Data Export**: PDFKit and ExcelJS

### Frontend (HTML/CSS/JS)
- **Responsive Design**: Mobile-first approach
- **Modern UI**: Tailwind CSS with custom components
- **Real-time Updates**: WebSocket integration
- **Form Validation**: Client-side validation
- **Error Handling**: Comprehensive error management
- **Loading States**: User feedback during operations

## 🚀 Usage Guide

### For Presenters

1. **Sign Up/Login**
   - Visit the landing page
   - Click "Start Free Trial" or "Sign In"
   - Create account or login

2. **Create Presentation**
   - Go to Dashboard
   - Click "New Presentation"
   - Add different question types
   - Customize appearance and settings

3. **Present Live**
   - Click "Present" on your presentation
   - Share the session code with audience
   - Control slides and view real-time results

4. **Analyze Results**
   - View live analytics during presentation
   - Export data after session ends
   - Review participant engagement

### For Participants

1. **Join Session**
   - Go to join page
   - Enter 6-digit session code
   - Optionally enter your name

2. **Participate**
   - Answer questions in real-time
   - See live results and updates
   - Ask questions in Q&A sessions

3. **Leave Session**
   - Click leave button when done
   - Session automatically ends when presenter stops

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/verify-email` - Email verification
- `POST /api/auth/reset-password` - Password reset

### Presentations
- `GET /api/presentations` - Get user presentations
- `POST /api/presentations` - Create new presentation
- `PUT /api/presentations/:id` - Update presentation
- `DELETE /api/presentations/:id` - Delete presentation

### Sessions
- `POST /api/sessions` - Create live session
- `GET /api/sessions/:id` - Get session details
- `PUT /api/sessions/:id/end` - End session

### Responses
- `POST /api/responses` - Submit participant response
- `GET /api/responses/:sessionId` - Get session responses

## 🛠️ Development

### Running in Development Mode
```bash
# Start both frontend and backend
npm run dev

# Start only backend
npm run server

# Start only frontend
npm run client
```

### Building for Production
```bash
# Build React frontend
npm run build

# Start production server
npm start
```

## 🔒 Security Features

- **JWT Authentication** - Secure token-based auth
- **Password Hashing** - bcryptjs for password security
- **Rate Limiting** - Prevent abuse
- **CORS Protection** - Cross-origin security
- **Input Validation** - Server-side validation
- **XSS Protection** - Helmet security headers

## 📊 Analytics & Export

- **Real-time Analytics** - Live participant engagement
- **Response Tracking** - Individual and aggregate data
- **PDF Reports** - Professional presentation summaries
- **Excel Export** - Detailed data analysis
- **Session History** - Complete presentation records

## 🌐 Integrations

- **Microsoft Teams** - Direct integration
- **Zoom** - Meeting integration
- **Google Meet** - Video call support
- **Slack** - Team communication
- **Email** - Automated notifications

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

- **Documentation**: Check the README and inline comments
- **Issues**: Report bugs via GitHub issues
- **Community**: Join our community forum
- **Email**: support@kheloquiz.com

---

**Made with ❤️ by the Khelo Quiz Team**
