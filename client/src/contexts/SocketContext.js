import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user, token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [currentSession, setCurrentSession] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [responses, setResponses] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [sessionStats, setSessionStats] = useState({
    participantCount: 0,
    responseCount: 0,
    engagementRate: 0
  });

  const reconnectTimeoutRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;

  // Initialize socket connection
  useEffect(() => {
    if (!token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    const newSocket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
      auth: {
        token
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: maxReconnectAttempts,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000
    });

    setSocket(newSocket);

    // Connection events
    newSocket.on('connect', () => {
      console.log('Socket connected');
      setIsConnected(true);
      reconnectAttemptsRef.current = 0;
      clearTimeout(reconnectTimeoutRef.current);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      setIsConnected(false);
      
      if (reason === 'io server disconnect') {
        // Server disconnected us, try to reconnect
        newSocket.connect();
      }
    });

    newSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setIsConnected(false);
      
      if (reconnectAttemptsRef.current < maxReconnectAttempts) {
        reconnectAttemptsRef.current++;
        const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
        
        reconnectTimeoutRef.current = setTimeout(() => {
          newSocket.connect();
        }, delay);
      } else {
        toast.error('Connection lost. Please refresh the page.');
      }
    });

    // Session events
    newSocket.on('session-joined', (data) => {
      console.log('Joined session:', data);
      setCurrentSession(data.session);
      setParticipants(data.participants || []);
      setCurrentSlide(data.currentSlide || 0);
    });

    newSocket.on('participant-joined', (data) => {
      console.log('Participant joined:', data);
      setSessionStats(prev => ({
        ...prev,
        participantCount: data.participantCount
      }));
      
      if (data.participant) {
        setParticipants(prev => [...prev, data.participant]);
      }
    });

    newSocket.on('participant-left', (data) => {
      console.log('Participant left:', data);
      setSessionStats(prev => ({
        ...prev,
        participantCount: data.participantCount
      }));
      
      if (data.participantId) {
        setParticipants(prev => prev.filter(p => p.id !== data.participantId));
      }
    });

    newSocket.on('new-response', (data) => {
      console.log('New response:', data);
      setResponses(prev => [...prev, data]);
      setSessionStats(prev => ({
        ...prev,
        responseCount: prev.responseCount + 1
      }));
    });

    newSocket.on('response-update', (data) => {
      console.log('Response update:', data);
      setSessionStats(prev => ({
        ...prev,
        responseCount: data.count
      }));
    });

    newSocket.on('new-question', (data) => {
      console.log('New question:', data);
      setQuestions(prev => [...prev, data]);
      toast.success('New question received!', {
        duration: 3000,
        icon: '❓'
      });
    });

    newSocket.on('slide-changed', (data) => {
      console.log('Slide changed:', data);
      setCurrentSlide(data.slideIndex);
    });

    newSocket.on('notes-updated', (data) => {
      console.log('Notes updated:', data);
      // Handle notes update if needed
    });

    newSocket.on('session-ended', (data) => {
      console.log('Session ended:', data);
      setCurrentSession(null);
      setParticipants([]);
      setResponses([]);
      setQuestions([]);
      setCurrentSlide(0);
      setSessionStats({
        participantCount: 0,
        responseCount: 0,
        engagementRate: 0
      });
      toast.success('Session ended');
    });

    return () => {
      if (newSocket) {
        newSocket.disconnect();
      }
      clearTimeout(reconnectTimeoutRef.current);
    };
  }, [token]);

  // Join session
  const joinSession = (sessionId, role = 'presenter') => {
    if (!socket || !isConnected) {
      toast.error('Not connected to server');
      return false;
    }

    socket.emit('join-session', {
      sessionId,
      role,
      userId: user?.id
    });

    return true;
  };

  // Leave session
  const leaveSession = () => {
    if (socket && isConnected) {
      socket.emit('leave-session');
      setCurrentSession(null);
      setParticipants([]);
      setResponses([]);
      setQuestions([]);
      setCurrentSlide(0);
      setSessionStats({
        participantCount: 0,
        responseCount: 0,
        engagementRate: 0
      });
    }
  };

  // Submit response (for participants)
  const submitResponse = (slideId, response, timeSpent = 0) => {
    if (!socket || !isConnected || !currentSession) {
      toast.error('Not connected to session');
      return false;
    }

    socket.emit('submit-response', {
      sessionId: currentSession.sessionId,
      slideId,
      response,
      timeSpent,
      participantId: localStorage.getItem('participantId')
    });

    return true;
  };

  // Ask question (for participants)
  const askQuestion = (question, isAnonymous = false) => {
    if (!socket || !isConnected || !currentSession) {
      toast.error('Not connected to session');
      return false;
    }

    socket.emit('ask-question', {
      sessionId: currentSession.sessionId,
      question,
      isAnonymous,
      participantId: localStorage.getItem('participantId')
    });

    return true;
  };

  // Change slide (for presenter)
  const changeSlide = (slideIndex) => {
    if (!socket || !isConnected || !currentSession) {
      toast.error('Not connected to session');
      return false;
    }

    socket.emit('change-slide', {
      sessionId: currentSession.sessionId,
      slideIndex
    });

    return true;
  };

  // Update notes (for presenter)
  const updateNotes = (notes) => {
    if (!socket || !isConnected || !currentSession) {
      return false;
    }

    socket.emit('update-notes', {
      sessionId: currentSession.sessionId,
      notes
    });

    return true;
  };

  // End session (for presenter)
  const endSession = () => {
    if (!socket || !isConnected || !currentSession) {
      toast.error('Not connected to session');
      return false;
    }

    socket.emit('end-session', {
      sessionId: currentSession.sessionId
    });

    return true;
  };

  // Get slide responses
  const getSlideResponses = (slideId) => {
    return responses.filter(response => response.slideId === slideId);
  };

  // Get unanswered questions
  const getUnansweredQuestions = () => {
    return questions.filter(question => !question.isAnswered);
  };

  const value = {
    socket,
    isConnected,
    currentSession,
    participants,
    responses,
    questions,
    currentSlide,
    sessionStats,
    joinSession,
    leaveSession,
    submitResponse,
    askQuestion,
    changeSlide,
    updateNotes,
    endSession,
    getSlideResponses,
    getUnansweredQuestions
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
