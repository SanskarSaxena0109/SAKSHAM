import { useState, useEffect } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
  videoSrc?: string;
  duration?: number;
}

export function SplashScreen({
  onComplete,
  videoSrc = '/assets/splash.mp4.mp4',
  duration = 3000
}: SplashScreenProps) {
  const [displayedText, setDisplayedText] = useState('');
  const [showCursor, setShowCursor] = useState(true);

  const fullText = 'INITIALIZING SAKSHAM SURVEILLANCE ENGINE...';
  const typingSpeed = duration / fullText.length; // Distribute typing across video duration

  // Typing animation effect
  useEffect(() => {
    if (displayedText.length < fullText.length) {
      const timer = setTimeout(() => {
        setDisplayedText(fullText.slice(0, displayedText.length + 1));
      }, typingSpeed);

      return () => clearTimeout(timer);
    }
  }, [displayedText, typingSpeed]);

  // Blinking cursor effect
  useEffect(() => {
    const cursorTimer = setInterval(() => {
      setShowCursor(prev => !prev);
    }, 500);

    return () => clearInterval(cursorTimer);
  }, []);

  // Complete splash screen after duration
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onComplete]);

  // Allow clicking to skip splash
  const handleClick = () => {
    onComplete();
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center overflow-hidden" onClick={handleClick}>
      {/* Background Video (or gradient fallback) */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950 via-black to-blue-950"></div>
      <video
        autoPlay
        muted
        playsInline
        className="min-w-full min-h-full object-cover absolute inset-0 opacity-50"
        onError={() => { }} // Gracefully handle missing video
      >
        <source src={videoSrc} type="video/mp4" />
      </video>

      {/* Typing Animation Overlay */}
      <div className="relative z-10 flex flex-col items-center justify-center gap-8 bg-black/50 backdrop-blur-sm w-full h-full">
        {/* Main Typing Text */}
        <div className="flex items-center justify-center gap-1">
          <h1 className="font-mono text-2xl md:text-3xl lg:text-4xl text-cyan-500 font-bold tracking-widest">
            {displayedText}
            {displayedText.length < fullText.length && (
              <span className={`ml-1 inline-block w-2 h-8 bg-cyan-500 ${showCursor ? 'opacity-100' : 'opacity-0'} transition-opacity`} />
            )}
          </h1>
        </div>

        {/* Status Text after typing completes */}
        {displayedText.length === fullText.length && (
          <div className="flex flex-col items-center gap-4 mt-4">
            <div className="flex gap-1">
              <span className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
              <span className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '0.15s' }} />
              <span className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
            </div>
            <p className="text-cyan-400 text-sm font-mono mt-2">Click anywhere to continue...</p>
          </div>
        )}
      </div>
    </div>
  );
}

