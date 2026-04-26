import React from 'react';

export default function Loader() {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60">
      <div className="relative w-[200px] h-[60px]">
        {/* Circles */}
        <div className="absolute left-[15%] animate-bounce-circle bg-white rounded-full w-5 h-5" style={{animationDelay: '0s'}} />
        <div className="absolute left-[45%] animate-bounce-circle bg-white rounded-full w-5 h-5" style={{animationDelay: '.2s'}} />
        <div className="absolute right-[15%] animate-bounce-circle bg-white rounded-full w-5 h-5" style={{animationDelay: '.3s'}} />
        {/* Shadows */}
        <div className="absolute left-[15%] top-[62px] w-5 h-1 rounded-full bg-black/90 blur-sm z-[-1] animate-bounce-shadow" style={{animationDelay: '0s'}} />
        <div className="absolute left-[45%] top-[62px] w-5 h-1 rounded-full bg-black/90 blur-sm z-[-1] animate-bounce-shadow" style={{animationDelay: '.2s'}} />
        <div className="absolute right-[15%] top-[62px] w-5 h-1 rounded-full bg-black/90 blur-sm z-[-1] animate-bounce-shadow" style={{animationDelay: '.3s'}} />
      </div>
      <style jsx>{`
        @keyframes bounce-circle {
          0% {
            top: 60px;
            height: 5px;
            border-radius: 50px 50px 25px 25px;
            transform: scaleX(1.7);
          }
          40% {
            height: 20px;
            border-radius: 50%;
            transform: scaleX(1);
          }
          100% {
            top: 0%;
          }
        }
        .animate-bounce-circle {
          animation: bounce-circle 0.5s alternate infinite ease;
        }
        @keyframes bounce-shadow {
          0% {
            transform: scaleX(1.5);
          }
          40% {
            transform: scaleX(1);
            opacity: .7;
          }
          100% {
            transform: scaleX(.2);
            opacity: .4;
          }
        }
        .animate-bounce-shadow {
          animation: bounce-shadow 0.5s alternate infinite ease;
        }
      `}</style>
    </div>
  );
} 