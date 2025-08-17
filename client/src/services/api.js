import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Add timestamp for caching
    if (config.method === 'get') {
      config.params = {
        ...config.params,
        _t: Date.now(),
      };
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const { response } = error;
    
    // Handle authentication errors
    if (response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/auth/login';
      return Promise.reject(new Error('Authentication failed'));
    }
    
    // Handle server errors
    if (response?.status >= 500) {
      console.error('Server error:', response.data);
      return Promise.reject(new Error('Server error. Please try again later.'));
    }
    
    // Handle validation errors
    if (response?.status === 422) {
      const validationErrors = response.data.errors;
      if (validationErrors && Array.isArray(validationErrors)) {
        const errorMessage = validationErrors.map(err => err.msg).join(', ');
        return Promise.reject(new Error(errorMessage));
      }
    }
    
    // Handle rate limiting
    if (response?.status === 429) {
      return Promise.reject(new Error('Too many requests. Please try again later.'));
    }
    
    // Handle network errors
    if (!response) {
      return Promise.reject(new Error('Network error. Please check your connection.'));
    }
    
    // Handle other errors
    const errorMessage = response.data?.message || error.message || 'An error occurred';
    return Promise.reject(new Error(errorMessage));
  }
);

// API endpoints
export const authAPI = {
  login: (credentials) => api.post('/api/auth/login', credentials),
  register: (userData) => api.post('/api/auth/register', userData),
  logout: () => api.post('/api/auth/logout'),
  getProfile: () => api.get('/api/auth/me'),
  updateProfile: (profileData) => api.put('/api/auth/profile', profileData),
  changePassword: (passwordData) => api.post('/api/auth/change-password', passwordData),
  forgotPassword: (email) => api.post('/api/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/api/auth/reset-password', { token, password }),
  verifyEmail: (token) => api.get(`/api/auth/verify-email?token=${token}`),
};

export const presentationsAPI = {
  getAll: (params) => api.get('/api/presentations', { params }),
  getById: (id) => api.get(`/api/presentations/${id}`),
  create: (presentationData) => api.post('/api/presentations', presentationData),
  update: (id, presentationData) => api.put(`/api/presentations/${id}`, presentationData),
  delete: (id) => api.delete(`/api/presentations/${id}`),
  clone: (id) => api.post(`/api/presentations/${id}/clone`),
  getTemplates: (category) => api.get('/api/presentations/templates', { params: { category } }),
  getPublic: (params) => api.get('/api/presentations/public', { params }),
  
  // Slides
  addSlide: (presentationId, slideData) => api.post(`/api/presentations/${presentationId}/slides`, slideData),
  updateSlide: (presentationId, slideId, slideData) => api.put(`/api/presentations/${presentationId}/slides/${slideId}`, slideData),
  deleteSlide: (presentationId, slideId) => api.delete(`/api/presentations/${presentationId}/slides/${slideId}`),
  reorderSlides: (presentationId, slideOrders) => api.post(`/api/presentations/${presentationId}/slides/reorder`, { slideOrders }),
};

export const sessionsAPI = {
  create: (sessionData) => api.post('/api/sessions', sessionData),
  getById: (sessionId) => api.get(`/api/sessions/${sessionId}`),
  start: (sessionId) => api.put(`/api/sessions/${sessionId}/start`),
  end: (sessionId) => api.put(`/api/sessions/${sessionId}/end`),
  pause: (sessionId) => api.put(`/api/sessions/${sessionId}/pause`),
  resume: (sessionId) => api.put(`/api/sessions/${sessionId}/resume`),
  changeSlide: (sessionId, slideIndex) => api.put(`/api/sessions/${sessionId}/slide`, { slideIndex }),
  
  // Participants
  getParticipants: (sessionId) => api.get(`/api/sessions/${sessionId}/participants`),
  
  // Responses
  getResponses: (sessionId, params) => api.get(`/api/sessions/${sessionId}/responses`, { params }),
  
  // Questions
  getQuestions: (sessionId, params) => api.get(`/api/sessions/${sessionId}/questions`, { params }),
  answerQuestion: (sessionId, questionId, answer) => api.post(`/api/sessions/${sessionId}/questions/${questionId}/answer`, { answer }),
  
  // Join session (public)
  joinByCode: (accessCode) => api.get(`/api/sessions/join/${accessCode}`),
  
  // User sessions
  getUserSessions: (params) => api.get('/api/sessions', { params }),
};

export const responsesAPI = {
  submitResponse: (responseData) => api.post('/api/responses', responseData),
  submitQuestion: (questionData) => api.post('/api/responses/question', questionData),
  joinSession: (joinData) => api.post('/api/responses/join', joinData),
  getSummary: (sessionId) => api.get(`/api/responses/${sessionId}/summary`),
};

export const analyticsAPI = {
  getDashboard: (params) => api.get('/api/analytics/dashboard', { params }),
  getPresentationAnalytics: (presentationId) => api.get(`/api/analytics/presentation/${presentationId}`),
  getSessionAnalytics: (sessionId) => api.get(`/api/analytics/session/${sessionId}`),
  exportSessionData: (sessionId) => api.get(`/api/analytics/export/${sessionId}`),
};

export const exportAPI = {
  exportSessionPDF: (sessionId) => api.get(`/api/export/session/${sessionId}/pdf`, { responseType: 'blob' }),
  exportSessionExcel: (sessionId) => api.get(`/api/export/session/${sessionId}/excel`, { responseType: 'blob' }),
  exportPresentationPDF: (presentationId) => api.get(`/api/export/presentation/${presentationId}/pdf`, { responseType: 'blob' }),
  exportPresentationExcel: (presentationId) => api.get(`/api/export/presentation/${presentationId}/excel`, { responseType: 'blob' }),
};

// Utility functions
export const downloadFile = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

export const uploadFile = async (file, onProgress) => {
  const formData = new FormData();
  formData.append('file', file);
  
  return api.post('/api/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress) {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(percentCompleted);
      }
    },
  });
};

export default api;
