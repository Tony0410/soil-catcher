
import React from 'react';
import { PlantType } from '../types';

interface OverlayProps {
  score: number;
  lives: number;
  plantThought: string;
  isThinking: boolean;
  gameStarted: boolean;
  gameOver: boolean;
  gameOverReason?: string;
  onStart: () => void;
  onRestart: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  plantType: PlantType;
  setPlantType: (type: PlantType) => void;
  isCustomizing: boolean;
  setIsCustomizing: (val: boolean) => void;
}

export const Overlay: React.FC<OverlayProps> = ({
  score,
  lives,
  plantThought,
  isThinking,
  gameStarted,
  gameOver,
  gameOverReason,
  onStart,
  onRestart,
  isMuted,
  onToggleMute,
  plantType,
  setPlantType,
  isCustomizing,
  setIsCustomizing
}) => {
  
  // Helper to render hearts
  const renderHearts = () => {
    const hearts = [];
    for (let i = 0; i < 3; i++) {
      hearts.push(
        <span key={i} className={`text-3xl transition-opacity duration-300 ${i < lives ? 'opacity-100 text-red-500' : 'opacity-30 text-gray-400'}`}>
          ♥
        </span>
      );
    }
    return hearts;
  };

  const getThemeColor = () => {
    switch(plantType) {
      case 'alien': return 'text-purple-300';
      case 'sakura': return 'text-pink-600';
      case 'cactus': return 'text-emerald-700';
      case 'pine': return 'text-green-900';
      case 'willow': return 'text-lime-700';
      case 'bamboo': return 'text-green-600';
      case 'succulent': return 'text-teal-600';
      case 'christmas': return 'text-red-600';
      case 'halloween': return 'text-orange-600';
      default: return 'text-green-700';
    }
  };

  const getButtonClass = (type: PlantType) => {
     const isSelected = plantType === type;
     let base = "flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ";
     if (isSelected) {
         base += "border-blue-500 bg-blue-50 scale-105 shadow-md ";
     } else {
         base += "border-gray-200 hover:border-blue-300 hover:bg-gray-50 ";
     }
     return base;
  };

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6 z-10">
      
      {/* Top Bar: Score, Lives & Thought */}
      <div className="relative flex flex-col items-center gap-4 mt-4">
        
        {/* Lives Display - Top Left */}
        <div className="absolute left-0 top-0 flex gap-1">
          {renderHearts()}
        </div>

        {/* Top Right Controls */}
        <div className="absolute right-0 top-0 flex gap-2">
            {/* Customization Button */}
            <button
                onClick={() => setIsCustomizing(true)}
                className="pointer-events-auto bg-white/60 hover:bg-white/90 p-2 rounded-full backdrop-blur-sm transition-all shadow-sm"
                aria-label="Customize Plant"
            >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-gray-700">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 0 0-5.78 1.128 2.25 2.25 0 0 1-2.4 2.245 4.5 4.5 0 0 0 8.4-2.245c0-.399-.078-.78-.22-1.128Zm0 0a15.998 15.998 0 0 0 3.388-1.62m-5.043-.025a15.994 15.994 0 0 1 1.622-3.395m3.42 3.42a15.995 15.995 0 0 0 4.764-4.648l3.876-5.814a1.151 1.151 0 0 0-1.597-1.597L14.146 6.32a15.996 15.996 0 0 0-4.649 4.763m3.42 3.42a6.776 6.776 0 0 0-3.42-3.42" />
                </svg>
            </button>

            {/* Mute Button */}
            <button 
              onClick={onToggleMute}
              className="pointer-events-auto bg-white/60 hover:bg-white/90 p-2 rounded-full backdrop-blur-sm transition-all shadow-sm"
              aria-label={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? (
                // Muted Icon
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-gray-700">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
                </svg>
              ) : (
                // Speaker Icon
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-gray-700">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
                </svg>
              )}
            </button>
        </div>

        <div className="bg-white/80 backdrop-blur-md px-6 py-2 rounded-full shadow-lg border border-green-200">
          <span className="text-green-800 font-bold text-xl">Soil Collected: {score}</span>
        </div>

        {/* Thought Bubble */}
        {(plantThought || isThinking) && (
          <div className="animate-bounce relative bg-white px-6 py-4 rounded-2xl shadow-xl border-2 border-green-400 max-w-xs text-center">
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white border-b-2 border-r-2 border-green-400 transform rotate-45"></div>
            <p className="text-green-900 font-medium text-lg leading-tight font-serif italic">
              {isThinking ? (
                <span className="flex items-center justify-center gap-1">
                  Growing neurons
                  <span className="animate-pulse">.</span>
                  <span className="animate-pulse delay-75">.</span>
                  <span className="animate-pulse delay-150">.</span>
                </span>
              ) : (
                `"${plantThought}"`
              )}
            </p>
          </div>
        )}
      </div>

      {/* Center: Start/Game Over/Settings Screens */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        
        {/* Main Start Menu */}
        {!gameStarted && !gameOver && !isCustomizing && (
          <div className="bg-white/90 backdrop-blur-sm p-8 rounded-3xl shadow-2xl text-center pointer-events-auto max-w-md mx-4 animate-fade-in">
            <h1 className={`text-4xl font-extrabold mb-2 ${getThemeColor()}`}>Soil Catcher</h1>
            <p className="text-gray-600 mb-6">
              You are a plant. You hunger for earth.<br/>
              <span className="text-red-500 font-bold">Avoid the bugs!</span><br/>
              Drag left/right to catch the falling soil.
            </p>
            
            <div className="flex flex-col gap-3">
              <button
                onClick={onStart}
                className="bg-green-600 hover:bg-green-700 text-white text-xl font-bold py-3 px-8 rounded-full transition-transform hover:scale-105 shadow-lg shadow-green-600/30"
              >
                Sprout Now
              </button>
              
              <button
                onClick={() => setIsCustomizing(true)}
                className="bg-blue-100 hover:bg-blue-200 text-blue-800 font-bold py-2 px-8 rounded-full transition-colors"
              >
                Customize Plant
              </button>
            </div>
          </div>
        )}

        {/* Customization Menu */}
        {isCustomizing && !gameOver && (
          <div className="bg-white/95 backdrop-blur-md p-8 rounded-3xl shadow-2xl text-center pointer-events-auto max-w-lg mx-4 z-20 overflow-hidden">
             <h2 className="text-2xl font-bold text-gray-800 mb-6">Choose Your Species</h2>
             
             <div className="grid grid-cols-3 gap-3 mb-8 max-h-[60vh] overflow-y-auto p-2">
                <button onClick={() => setPlantType('classic')} className={getButtonClass('classic')}>
                    <div className="w-10 h-10 rounded-full bg-green-700 mb-1 border border-green-900"></div>
                    <span className="font-bold text-gray-700 text-sm">Oak</span>
                </button>

                <button onClick={() => setPlantType('sakura')} className={getButtonClass('sakura')}>
                    <div className="w-10 h-10 rounded-full bg-pink-300 mb-1 border border-pink-500"></div>
                    <span className="font-bold text-gray-700 text-sm">Sakura</span>
                </button>

                <button onClick={() => setPlantType('pine')} className={getButtonClass('pine')}>
                    <div className="w-10 h-10 rounded-t-full bg-green-900 mb-1 border border-green-950 clip-triangle" style={{clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)'}}></div>
                    <span className="font-bold text-gray-700 text-sm">Pine</span>
                </button>

                <button onClick={() => setPlantType('christmas')} className={getButtonClass('christmas')}>
                    <div className="w-10 h-10 bg-green-900 mb-1 border border-red-500 relative" style={{clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)'}}>
                        <div className="absolute top-2 left-4 w-2 h-2 bg-red-500 rounded-full"></div>
                        <div className="absolute top-5 left-2 w-2 h-2 bg-yellow-400 rounded-full"></div>
                    </div>
                    <span className="font-bold text-gray-700 text-sm">Xmas Tree</span>
                </button>

                <button onClick={() => setPlantType('halloween')} className={getButtonClass('halloween')}>
                    <div className="w-10 h-10 bg-slate-800 mb-1 border border-orange-500 relative flex items-center justify-center rounded-lg">
                        <div className="w-6 h-6 bg-orange-500 rounded-full"></div>
                    </div>
                    <span className="font-bold text-gray-700 text-sm">Halloween</span>
                </button>

                <button onClick={() => setPlantType('willow')} className={getButtonClass('willow')}>
                    <div className="w-10 h-10 rounded-full bg-lime-600 mb-1 border border-lime-800"></div>
                    <span className="font-bold text-gray-700 text-sm">Willow</span>
                </button>

                <button onClick={() => setPlantType('bamboo')} className={getButtonClass('bamboo')}>
                    <div className="w-4 h-10 bg-green-500 mb-1 border-x border-green-700 mx-auto"></div>
                    <span className="font-bold text-gray-700 text-sm">Bamboo</span>
                </button>

                <button onClick={() => setPlantType('succulent')} className={getButtonClass('succulent')}>
                    <div className="w-10 h-10 rounded-full bg-teal-400 mb-1 border border-teal-600"></div>
                    <span className="font-bold text-gray-700 text-sm">Succulent</span>
                </button>

                <button onClick={() => setPlantType('cactus')} className={getButtonClass('cactus')}>
                    <div className="w-10 h-10 rounded-full bg-emerald-700 mb-1 border border-emerald-900"></div>
                    <span className="font-bold text-gray-700 text-sm">Cactus</span>
                </button>

                <button onClick={() => setPlantType('alien')} className={getButtonClass('alien')}>
                    <div className="w-10 h-10 rounded-full bg-indigo-900 mb-1 border border-cyan-400 shadow-glow"></div>
                    <span className="font-bold text-gray-700 text-sm">Alien</span>
                </button>
             </div>

             <button
                onClick={() => setIsCustomizing(false)}
                className="bg-gray-800 hover:bg-gray-900 text-white font-bold py-2 px-6 rounded-full shadow-lg"
              >
                {gameStarted ? "Resume Game" : "Done"}
              </button>
          </div>
        )}

        {/* Game Over Screen */}
        {gameOver && (
          <div className="bg-white/90 backdrop-blur-sm p-8 rounded-3xl shadow-2xl text-center pointer-events-auto max-w-md mx-4">
            <h2 className="text-3xl font-bold text-red-600 mb-2">Oh no!</h2>
            <p className="text-xl text-gray-700 font-bold mb-4">{gameOverReason || "Game Over"}</p>
            <p className="text-gray-600 mb-6">
              Final Size: <span className="font-bold text-green-700">{score}</span>
            </p>
            
            <div className="flex flex-col gap-3">
              <button
                onClick={onRestart}
                className="bg-green-600 hover:bg-green-700 text-white text-xl font-bold py-3 px-8 rounded-full transition-transform hover:scale-105 shadow-lg"
              >
                Grow Again
              </button>
              
              <button
                onClick={() => setIsCustomizing(true)}
                className="bg-blue-100 hover:bg-blue-200 text-blue-800 font-bold py-2 px-8 rounded-full transition-colors"
              >
                Change Plant
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
