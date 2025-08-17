import React from 'react';
import { cn } from '../../utils/cn';

const LoadingSpinner = ({ 
  size = 'md', 
  variant = 'primary', 
  className,
  text,
  fullScreen = false 
}) => {
  const sizeClasses = {
    xs: 'w-3 h-3',
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
    xl: 'w-12 h-12'
  };

  const variantClasses = {
    primary: 'border-t-primary-600',
    secondary: 'border-t-secondary-600',
    white: 'border-t-white',
    gray: 'border-t-gray-600'
  };

  const spinner = (
    <div className={cn(
      'loading-spinner',
      sizeClasses[size],
      variantClasses[variant],
      className
    )} />
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm">
        <div className="text-center">
          {spinner}
          {text && (
            <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
              {text}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (text) {
    return (
      <div className="flex flex-col items-center justify-center space-y-3">
        {spinner}
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {text}
        </p>
      </div>
    );
  }

  return spinner;
};

export default LoadingSpinner;
