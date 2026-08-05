import React from 'react';
import { useNavigate } from 'react-router-dom';

const NotFound: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background text-foreground">
      <div className="max-w-md w-full p-8 rounded-xl border border-card-border bg-card shadow-sm text-center space-y-6">
        <h1 className="text-8xl font-extrabold tracking-widest text-primary/40 font-brand">404</h1>
        <div className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight font-brand">Page Not Found</h2>
          <p className="text-sm text-muted-foreground">
            The page you are looking for does not exist or has been relocated to another workspace.
          </p>
        </div>
        
        <button
          onClick={() => navigate('/dashboard')}
          className="w-full inline-flex justify-center items-center px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-sm font-semibold rounded-lg transition-colors shadow-sm"
        >
          Return to Dashboard
        </button>
      </div>
    </div>
  );
};

export default NotFound;
