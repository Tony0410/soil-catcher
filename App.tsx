
import React, { useState } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { Overlay } from './components/Overlay';
import { audioService } from './services/audioService';
import { PlantType } from './types';

export default function App() {
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [plantThought, setPlantThought] = useState<string>("I am a seed. I need soil.");
  const [isThinking, setIsThinking] = useState(false);
  const [gameActive, setGameActive] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [gameOverReason, setGameOverReason] = useState("");
  const [resetTrigger, setResetTrigger] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [plantType, setPlantType] = useState<PlantType>('classic');
  const [isCustomizing, setIsCustomizing] = useState(false);

  const handleStart = () => {
    setGameActive(true);
    setGameOver(false);
    setGameOverReason("");
    setLives(3); // Reset lives UI
    setPlantThought("Ready to grow!");
    setResetTrigger(prev => prev + 1);
    
    // Start music on first interaction
    audioService.start();
  };

  const handleGameOver = (reason: string) => {
    setGameActive(false);
    setGameOver(true);
    setGameOverReason(reason);
  };

  const toggleMute = () => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    audioService.toggleMute(newMuted);
  };

  // Background logic
  let bgClass = 'bg-sky-100';
  let blob1Class = 'bg-white/40';
  let blob2Class = 'bg-white/30';

  if (plantType === 'alien') {
    bgClass = 'bg-slate-900';
    blob1Class = 'bg-purple-500/20';
    blob2Class = 'bg-blue-500/20';
  } else if (plantType === 'halloween') {
    bgClass = 'bg-orange-950'; // Very dark orange/brown
    blob1Class = 'bg-purple-900/30';
    blob2Class = 'bg-orange-600/10';
  }

  return (
    <div className={`relative w-screen h-screen overflow-hidden transition-colors duration-700 ${bgClass}`}>
      {/* Background decoration */}
      <div className={`absolute top-10 left-10 w-20 h-20 rounded-full blur-xl transition-colors duration-700 ${blob1Class}`}></div>
      <div className={`absolute top-20 right-20 w-32 h-32 rounded-full blur-2xl transition-colors duration-700 ${blob2Class}`}></div>

      <GameCanvas 
        onScoreUpdate={setScore}
        onLivesUpdate={setLives}
        onThoughtUpdate={setPlantThought}
        onThinkingStateChange={setIsThinking}
        // Pause game loop if customizing
        gameActive={gameActive && !isCustomizing}
        onGameOver={handleGameOver}
        triggerReset={resetTrigger}
        plantType={plantType}
      />
      
      <Overlay 
        score={score}
        lives={lives}
        plantThought={plantThought}
        isThinking={isThinking}
        gameStarted={gameActive}
        gameOver={gameOver}
        gameOverReason={gameOverReason}
        onStart={handleStart}
        onRestart={handleStart}
        isMuted={isMuted}
        onToggleMute={toggleMute}
        plantType={plantType}
        setPlantType={setPlantType}
        isCustomizing={isCustomizing}
        setIsCustomizing={setIsCustomizing}
      />
    </div>
  );
}
