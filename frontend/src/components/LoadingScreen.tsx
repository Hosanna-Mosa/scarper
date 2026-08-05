import React from 'react';

const LoadingScreen: React.FC = () => {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-background z-50">
      <div className="relative flex items-center justify-center">
        {/* Pulsing Outer Glow Ring */}
        <div className="absolute w-16 h-16 rounded-full border-4 border-primary/20 animate-ping" />
        {/* Spinning Primary Accent Ring */}
        <div className="w-12 h-12 rounded-full border-t-4 border-r-4 border-primary animate-spin" />
      </div>
      <p className="mt-6 text-sm font-semibold tracking-wider text-muted-foreground uppercase animate-pulse">
        Initializing CRM...
      </p>
    </div>
  );
};

export default LoadingScreen;
