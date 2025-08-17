import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  FaPlay, 
  FaUsers, 
  FaChartBar, 
  FaCloud, 
  FaQuestionCircle, 
  FaStar,
  FaCheck,
  FaArrowRight,
  FaRocket,
  FaShieldAlt,
  FaGlobe,
  FaMobile,
  FaLaptop,
  FaTablet
} from 'react-icons/fa';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

const LandingPage = () => {
  const { isAuthenticated } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const [activeTab, setActiveTab] = useState('features');

  const features = [
    {
      icon: <FaUsers className="w-6 h-6" />,
      title: 'Real-time Interaction',
      description: 'Audience members join via link or QR code and respond instantly with results displayed dynamically.'
    },
    {
      icon: <FaCloud className="w-6 h-6" />,
      title: 'Multiple Question Types',
      description: 'Create polls, quizzes, word clouds, rating scales, open text, and Q&A sessions.'
    },
    {
      icon: <FaChartBar className="w-6 h-6" />,
      title: 'Data Export',
      description: 'Export responses as PDF or Excel for detailed analysis and reporting.'
    },
    {
      icon: <FaGlobe className="w-6 h-6" />,
      title: 'Cross-Platform',
      description: 'Works on any device via web browser. No app downloads required.'
    },
    {
      icon: <FaShieldAlt className="w-6 h-6" />,
      title: 'Integrations',
      description: 'Supports live presentation within Zoom and Microsoft Teams with remote control features.'
    },
    {
      icon: <FaMobile className="w-6 h-6" />,
      title: 'Accessibility',
      description: 'Supports screen readers, keyboard navigation, high contrast, and other accessibility tools.'
    }
  ];

  const pricingPlans = [
    {
      name: 'Free',
      price: '$0',
      period: '/month',
      description: 'Perfect for getting started',
      features: [
        '5 presentations',
        '50 participants per session',
        '10 slides per presentation',
        '3 exports per month',
        'Basic templates',
        'Email support'
      ],
      popular: false,
      cta: 'Get Started Free'
    },
    {
      name: 'Pro',
      price: '$19',
      period: '/month',
      description: 'For professionals and teams',
      features: [
        '50 presentations',
        '500 participants per session',
        '100 slides per presentation',
        '50 exports per month',
        'Custom branding',
        'Advanced analytics',
        'Priority support',
        'Zoom & Teams integration'
      ],
      popular: true,
      cta: 'Start Pro Trial'
    },
    {
      name: 'Enterprise',
      price: 'Custom',
      period: '',
      description: 'For large organizations',
      features: [
        'Unlimited presentations',
        'Unlimited participants',
        'Unlimited slides',
        'Unlimited exports',
        'Custom integrations',
        'Dedicated support',
        'SSO & advanced security',
        'Custom training'
      ],
      popular: false,
      cta: 'Contact Sales'
    }
  ];

  const testimonials = [
    {
      name: 'Sarah Johnson',
      role: 'Marketing Director',
      company: 'TechCorp',
      content: 'Khelo Quiz transformed our team meetings. The real-time feedback helps us make better decisions instantly.',
      rating: 5
    },
    {
      name: 'Michael Chen',
      role: 'Professor',
      company: 'University of Technology',
      content: 'My students love the interactive quizzes. It makes learning fun and engaging while providing valuable insights.',
      rating: 5
    },
    {
      name: 'Emily Rodriguez',
      role: 'Event Manager',
      company: 'Global Events',
      content: 'Perfect for our conferences. The word clouds and polls create amazing audience engagement moments.',
      rating: 5
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Navigation */}
      <nav className="relative z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0 flex items-center">
                <div className="w-8 h-8 bg-gradient-to-r from-primary-600 to-secondary-600 rounded-lg flex items-center justify-center">
                  <FaRocket className="w-5 h-5 text-white" />
                </div>
                <span className="ml-2 text-xl font-bold gradient-text">Khelo Quiz</span>
              </div>
            </div>
            
            <div className="hidden md:flex items-center space-x-8">
              <button
                onClick={() => setActiveTab('features')}
                className={`text-sm font-medium transition-colors ${
                  activeTab === 'features' 
                    ? 'text-primary-600 dark:text-primary-400' 
                    : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                }`}
              >
                Features
              </button>
              <button
                onClick={() => setActiveTab('pricing')}
                className={`text-sm font-medium transition-colors ${
                  activeTab === 'pricing' 
                    ? 'text-primary-600 dark:text-primary-400' 
                    : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                }`}
              >
                Pricing
              </button>
              <button
                onClick={toggleTheme}
                className="p-2 rounded-md text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                {isDark ? '☀️' : '🌙'}
              </button>
            </div>
            
            <div className="flex items-center space-x-4">
              {isAuthenticated ? (
                <Link to="/dashboard" className="btn-primary">
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/auth/login" className="btn-ghost">
                    Sign In
                  </Link>
                  <Link to="/auth/register" className="btn-primary">
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-5xl md:text-6xl font-bold text-gray-900 dark:text-white mb-6"
            >
              Transform Your{' '}
              <span className="gradient-text">Presentations</span>
              <br />
              Into Interactive Experiences
            </motion.h1>
            
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-3xl mx-auto"
            >
              Create engaging presentations with real-time polls, quizzes, word clouds, and Q&A sessions. 
              Your audience participates instantly, and you get live feedback to make every presentation count.
            </motion.p>
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="flex flex-col sm:flex-row gap-4 justify-center items-center"
            >
              {isAuthenticated ? (
                <Link to="/dashboard/presentations/create" className="btn-primary btn-lg">
                  <FaRocket className="mr-2" />
                  Create Presentation
                </Link>
              ) : (
                <Link to="/auth/register" className="btn-primary btn-lg">
                  <FaRocket className="mr-2" />
                  Start Free Trial
                </Link>
              )}
              <button className="btn-outline btn-lg">
                <FaPlay className="mr-2" />
                Watch Demo
              </button>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="mt-12 flex items-center justify-center space-x-8 text-sm text-gray-500 dark:text-gray-400"
            >
              <div className="flex items-center space-x-2">
                <FaCheck className="text-success-500" />
                <span>No credit card required</span>
              </div>
              <div className="flex items-center space-x-2">
                <FaCheck className="text-success-500" />
                <span>Free forever plan</span>
              </div>
              <div className="flex items-center space-x-2">
                <FaCheck className="text-success-500" />
                <span>Setup in 2 minutes</span>
              </div>
            </motion.div>
          </div>
        </div>
        
        {/* Hero Background */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-hero-pattern opacity-5"></div>
          <div className="absolute top-0 left-1/4 w-72 h-72 bg-primary-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float"></div>
          <div className="absolute top-0 right-1/4 w-72 h-72 bg-secondary-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float" style={{ animationDelay: '2s' }}></div>
        </div>
      </section>

      {/* Features Section */}
      {activeTab === 'features' && (
        <section className="py-24 bg-white dark:bg-gray-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
                Everything You Need for Interactive Presentations
              </h2>
              <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
                From simple polls to complex quizzes, Khelo Quiz provides all the tools you need to engage your audience.
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {features.map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className="card p-6 hover:shadow-medium transition-all duration-300 group"
                >
                  <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900 rounded-lg flex items-center justify-center text-primary-600 dark:text-primary-400 mb-4 group-hover:scale-110 transition-transform duration-300">
                    {feature.icon}
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300">
                    {feature.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Pricing Section */}
      {activeTab === 'pricing' && (
        <section className="py-24 bg-gray-50 dark:bg-gray-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
                Simple, Transparent Pricing
              </h2>
              <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
                Choose the plan that fits your needs. Upgrade or downgrade at any time.
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {pricingPlans.map((plan, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className={`card p-8 relative ${
                    plan.popular 
                      ? 'ring-2 ring-primary-500 shadow-large' 
                      : ''
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                      <span className="bg-primary-600 text-white px-4 py-1 rounded-full text-sm font-medium">
                        Most Popular
                      </span>
                    </div>
                  )}
                  
                  <div className="text-center mb-8">
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                      {plan.name}
                    </h3>
                    <div className="flex items-baseline justify-center mb-2">
                      <span className="text-4xl font-bold text-gray-900 dark:text-white">
                        {plan.price}
                      </span>
                      <span className="text-gray-500 dark:text-gray-400 ml-1">
                        {plan.period}
                      </span>
                    </div>
                    <p className="text-gray-600 dark:text-gray-300">
                      {plan.description}
                    </p>
                  </div>
                  
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-center">
                        <FaCheck className="w-4 h-4 text-success-500 mr-3 flex-shrink-0" />
                        <span className="text-gray-700 dark:text-gray-300">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  
                  <button className={`w-full btn btn-lg ${
                    plan.popular ? 'btn-primary' : 'btn-outline'
                  }`}>
                    {plan.cta}
                    <FaArrowRight className="ml-2" />
                  </button>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Testimonials Section */}
      <section className="py-24 bg-white dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Loved by Presenters Worldwide
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300">
              See what our users have to say about Khelo Quiz
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="card p-6"
              >
                <div className="flex items-center mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <FaStar key={i} className="w-4 h-4 text-warning-500" />
                  ))}
                </div>
                <p className="text-gray-600 dark:text-gray-300 mb-4">
                  "{testimonial.content}"
                </p>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {testimonial.name}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {testimonial.role} at {testimonial.company}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-r from-primary-600 to-secondary-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-4">
            Ready to Transform Your Presentations?
          </h2>
          <p className="text-xl text-primary-100 mb-8 max-w-3xl mx-auto">
            Join thousands of presenters who are already using Khelo Quiz to create engaging, interactive experiences.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {isAuthenticated ? (
              <Link to="/dashboard/presentations/create" className="btn btn-lg bg-white text-primary-600 hover:bg-gray-100">
                Create Your First Presentation
              </Link>
            ) : (
              <Link to="/auth/register" className="btn btn-lg bg-white text-primary-600 hover:bg-gray-100">
                Start Free Trial
              </Link>
            )}
            <button className="btn btn-lg border-2 border-white text-white hover:bg-white hover:text-primary-600">
              Schedule Demo
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center mb-4">
                <div className="w-8 h-8 bg-gradient-to-r from-primary-600 to-secondary-600 rounded-lg flex items-center justify-center">
                  <FaRocket className="w-5 h-5 text-white" />
                </div>
                <span className="ml-2 text-xl font-bold">Khelo Quiz</span>
              </div>
              <p className="text-gray-400">
                Transform your presentations into interactive experiences with real-time audience engagement.
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Product</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Pricing</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Templates</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Integrations</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Support</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact Us</a></li>
                <li><a href="#" className="hover:text-white transition-colors">API Documentation</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Status</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Company</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">About</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Privacy</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 Khelo Quiz. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
