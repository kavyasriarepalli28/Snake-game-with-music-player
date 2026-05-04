/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Volume2, 
  Trophy, 
  Gamepad2, 
  Music,
  RotateCcw,
  Zap
} from 'lucide-react';

// --- Constants & Types ---

const GRID_SIZE = 20;
const INITIAL_SPEED = 150;
const SPEED_INCREMENT = 2;

type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

interface Track {
  id: string;
  title: string;
  artist: string;
  duration: number; // in seconds
  bpm: number;
}

const DUMMY_TRACKS: Track[] = [
  { id: '1', title: 'NEON NIGHTS', artist: 'NEURAL_WAVE', duration: 235, bpm: 128 },
  { id: '2', title: 'CYBER PULSE', artist: 'BIT_CRUSHER', duration: 215, bpm: 90 },
  { id: '3', title: 'GLITCH CORE', artist: 'VOID_WALKER', duration: 162, bpm: 140 },
];

// --- Utilities ---

const getRandomPoint = (): Point => ({
  x: Math.floor(Math.random() * GRID_SIZE),
  y: Math.floor(Math.random() * GRID_SIZE),
});

// --- Main App Component ---

export default function App() {
  // --- Game State ---
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Point>(getRandomPoint());
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  const [isPaused, setIsPaused] = useState(true);

  // --- Music State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [trackProgress, setTrackProgress] = useState(0);

  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

  // --- Music Logic ---
  const currentTrack = DUMMY_TRACKS[currentTrackIndex];

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlayingMusic) {
      interval = setInterval(() => {
        setTrackProgress((prev) => {
          if (prev >= currentTrack.duration) {
            handleSkip(1);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlayingMusic, currentTrack]);

  const handleSkip = (dir: number) => {
    setCurrentTrackIndex((prev) => (prev + dir + DUMMY_TRACKS.length) % DUMMY_TRACKS.length);
    setTrackProgress(0);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // --- Game Logic ---
  const moveSnake = useCallback(() => {
    if (isGameOver || isPaused) return;

    setSnake((prevSnake) => {
      const head = prevSnake[0];
      const newHead = { ...head };

      switch (direction) {
        case 'UP': newHead.y -= 1; break;
        case 'DOWN': newHead.y += 1; break;
        case 'LEFT': newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
      }

      // Wall collision
      if (
        newHead.x < 0 || newHead.x >= GRID_SIZE ||
        newHead.y < 0 || newHead.y >= GRID_SIZE
      ) {
        setIsGameOver(true);
        return prevSnake;
      }

      // Self collision
      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setIsGameOver(true);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Food collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore((s) => {
          const newScore = s + 10;
          if (newScore > highScore) setHighScore(newScore);
          return newScore;
        });
        setFood(getRandomPoint());
        setSpeed((s) => Math.max(50, s - SPEED_INCREMENT));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, isGameOver, isPaused, highScore]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (direction !== 'DOWN') setDirection('UP'); break;
        case 'ArrowDown': if (direction !== 'UP') setDirection('DOWN'); break;
        case 'ArrowLeft': if (direction !== 'RIGHT') setDirection('LEFT'); break;
        case 'ArrowRight': if (direction !== 'LEFT') setDirection('RIGHT'); break;
        case 'w': case 'W': if (direction !== 'DOWN') setDirection('UP'); break;
        case 's': case 'S': if (direction !== 'UP') setDirection('DOWN'); break;
        case 'a': case 'A': if (direction !== 'RIGHT') setDirection('LEFT'); break;
        case 'd': case 'D': if (direction !== 'LEFT') setDirection('RIGHT'); break;
        case ' ': 
          if (isGameOver) resetGame();
          else setIsPaused(!isPaused);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, isGameOver, isPaused]);

  useEffect(() => {
    if (!isPaused && !isGameOver) {
      gameLoopRef.current = setInterval(moveSnake, speed);
    } else {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    }
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [moveSnake, speed, isPaused, isGameOver]);

  const resetGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    setFood(getRandomPoint());
    setDirection('RIGHT');
    setIsGameOver(false);
    setScore(0);
    setSpeed(INITIAL_SPEED);
    setIsPaused(false);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col font-sans overflow-hidden p-8 border-8 border-black relative">
      {/* Header Section */}
      <header className="flex justify-between items-end mb-8 relative z-10">
        <div>
          <h1 className="text-6xl font-display font-bold tracking-tighter neon-text-cyan uppercase italic">Synth-Snake</h1>
          <p className="text-xs font-mono text-cyan-400 tracking-widest opacity-70">SYSTEM v4.0.2 // MULTIMEDIA INTERFACE</p>
        </div>
        <div className="flex gap-12 text-right">
          <div>
            <p className="text-[10px] font-mono text-gray-500 uppercase">Connection</p>
            <p className="text-sm font-mono text-lime-400">STABLE // {currentTrack.bpm} BPM</p>
          </div>
          <div>
            <p className="text-[10px] font-mono text-gray-500 uppercase">Environment</p>
            <p className="text-sm font-mono text-fuchsia-500 underline decoration-fuchsia-500/30">NEON_VOID.EXE</p>
          </div>
        </div>
      </header>

      {/* Main Content Grid */}
      <div className="flex-1 grid grid-cols-12 gap-8 items-stretch relative z-10 overflow-hidden">
        
        {/* Left Sidebar: Audio Queue */}
        <div className="col-span-3 flex flex-col overflow-hidden">
          <h2 className="text-xs font-mono text-gray-400 uppercase tracking-[0.3em] mb-6 border-b border-gray-800 pb-2 flex items-center gap-2">
            <Music className="w-3 h-3" /> Audio Queue
          </h2>
          <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar">
            {DUMMY_TRACKS.map((track, idx) => (
              <div 
                key={track.id}
                onClick={() => {
                  setCurrentTrackIndex(idx);
                  setTrackProgress(0);
                  setIsPlayingMusic(true);
                }}
                className={`p-4 border-l-2 transition-all cursor-pointer group ${
                  currentTrackIndex === idx 
                  ? 'border-cyan-400 bg-cyan-400/5' 
                  : 'border-transparent hover:border-gray-700 bg-white/2 hover:bg-white/5'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className={`text-[10px] font-mono mb-1 ${currentTrackIndex === idx ? 'text-cyan-400' : 'text-gray-500'}`}>
                      0{idx + 1} / {currentTrackIndex === idx ? 'ACTIVE' : 'QUEUED'}
                    </p>
                    <h3 className={`text-lg font-display font-bold ${currentTrackIndex === idx ? 'text-white' : 'text-gray-400 group-hover:text-gray-200'}`}>
                      {track.title}
                    </h3>
                    <p className={`text-xs font-mono ${currentTrackIndex === idx ? 'text-gray-400' : 'text-gray-600 group-hover:text-gray-500'}`}>
                      AI Artist: {track.artist.replace(' ', '_').toUpperCase()}
                    </p>
                  </div>
                  {currentTrackIndex === idx && isPlayingMusic && (
                    <div className="flex gap-1 mt-1">
                      {[...Array(3)].map((_, i) => (
                        <motion.div
                          key={i}
                          animate={{ scaleY: [1, 2, 1, 1.5, 1] }}
                          transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.1 }}
                          className="w-0.5 h-3 bg-cyan-400 shadow-[0_0_5px_cyan]"
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Center: Snake Game */}
        <div className="col-span-6 flex flex-col items-center justify-center">
          <div className="relative p-1 border-2 border-cyan-500/30 neon-border-cyan rounded-sm bg-black/40">
            <div 
              className="w-[440px] h-[440px] bg-[#0a0a0a] game-grid relative grid"
              style={{
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`,
              }}
            >
              {[...Array(GRID_SIZE * GRID_SIZE)].map((_, i) => {
                const x = i % GRID_SIZE;
                const y = Math.floor(i / GRID_SIZE);
                const isSnake = snake.some(s => s.x === x && s.y === y);
                const isHead = snake[0].x === x && snake[0].y === y;
                const isFood = food.x === x && food.y === y;

                return (
                  <div key={i} className="relative">
                    {isSnake && (
                      <motion.div
                        layoutId={`snake-${x}-${y}`}
                        className={`absolute inset-0 shadow-[0_0_8px_#22d3ee] ${
                          isHead ? 'bg-cyan-400 z-10 shadow-[0_0_15px_#22d3ee]' : 'bg-cyan-400/60'
                        }`}
                        style={{
                          opacity: isHead ? 1 : 1 - (snake.findIndex(s => s.x === x && s.y === y) / snake.length) * 0.8
                        }}
                      />
                    )}
                    {isFood && (
                      <motion.div 
                        initial={{ scale: 0.8 }}
                        animate={{ 
                          scale: [1, 1.2, 1],
                          boxShadow: ["0 0 10px #e879f9", "0 0 20px #e879f9", "0 0 10px #e879f9"]
                        }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                        className="absolute inset-[15%] bg-fuchsia-500 rounded-full z-20"
                      />
                    )}
                  </div>
                );
              })}

              {/* Overlays */}
              <AnimatePresence>
                {(isPaused || isGameOver) && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center text-center p-8 border border-cyan-500/20"
                  >
                    {isGameOver ? (
                      <div className="space-y-6">
                        <h2 className="text-5xl font-display font-bold uppercase italic neon-text-cyan tracking-tighter">System Offline</h2>
                        <div className="space-y-1">
                          <p className="text-gray-500 text-[10px] font-mono uppercase tracking-[0.3em]">Final Cache</p>
                          <p className="text-6xl font-display font-bold neon-text-pink leading-none">{score.toString().padStart(4, '0')}</p>
                        </div>
                        <button 
                          onClick={resetGame}
                          className="mt-4 px-10 py-3 bg-cyan-400 text-black font-display font-bold uppercase tracking-[0.2em] text-xs hover:bg-white transition-colors"
                        >
                          Reboot Interface
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-6">
                         <h2 className="text-4xl font-display font-bold uppercase italic neon-text-cyan opacity-80">Standby Mode</h2>
                        <p className="text-gray-500 font-mono text-[10px] uppercase tracking-widest pb-4">[ Press SPACE to Resume ]</p>
                        <button 
                          onClick={() => setIsPaused(false)}
                          className="w-16 h-16 bg-cyan-400/10 border border-cyan-400/30 flex items-center justify-center mx-auto hover:bg-cyan-400/20 transition-colors"
                        >
                          <Play className="w-8 h-8 text-cyan-400 fill-cyan-400/20" />
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            {/* Input Overlay Hint */}
            <div className="absolute -bottom-10 left-0 right-0 text-center">
              <p className="text-[10px] font-mono text-gray-600 tracking-widest uppercase">Use [ W A S D ] or Arrows to Navigate</p>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Stats */}
        <div className="col-span-3 flex flex-col text-right">
          <h2 className="text-xs font-mono text-gray-400 uppercase tracking-[0.3em] mb-6 border-b border-gray-800 pb-2">Session Data</h2>
          <div className="space-y-8 mt-4">
            <div>
              <p className="text-[10px] font-mono text-fuchsia-500 uppercase mb-1">Current Score</p>
              <p className="text-5xl font-display font-bold neon-text-pink leading-none tracking-tighter">
                {score.toString().padStart(4, '0')}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-mono text-gray-500 uppercase mb-1">High Score</p>
              <p className="text-3xl font-display font-bold text-gray-300 tracking-tighter">
                {highScore.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-mono text-gray-500 uppercase mb-1">Process Status</p>
              <p className="text-xl font-mono text-cyan-400 italic">
                {isGameOver ? 'HALTED' : score > 100 ? 'HYPER_DRIVE' : score > 50 ? 'OVERDRIVE' : 'STABLE'}
              </p>
            </div>
          </div>
          
          <div className="mt-auto pb-4">
            <div className="inline-block p-4 border border-dashed border-gray-800 rounded-lg text-left w-full bg-white/2">
              <p className="text-[10px] font-mono text-gray-600 leading-relaxed italic">
                SYSTEM_LOG: Snake velocity adjusted to {Math.round(1000/speed)}hz. Collect fuchsia nodes to prevent system latency surge.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Player Controls Footer */}
      <footer className="h-24 mt-8 flex items-center border-t border-gray-800 relative z-10 bg-[#050505]">
        <div className="flex items-center gap-6 w-full">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => handleSkip(-1)}
              className="w-12 h-12 bg-gray-900 border border-gray-800 flex items-center justify-center hover:bg-gray-800 group"
            >
              <SkipBack className="w-5 h-5 text-gray-500 group-hover:text-cyan-400 transition-colors" />
            </button>
            <button 
              onClick={() => setIsPlayingMusic(!isPlayingMusic)}
              className="w-12 h-12 bg-gray-900 border border-gray-700 flex items-center justify-center group hover:bg-gray-800"
            >
              {isPlayingMusic ? (
                <div className="flex gap-1">
                  <div className="w-1.5 h-6 bg-cyan-400 shadow-[0_0_5px_cyan]"></div>
                  <div className="w-1.5 h-6 bg-cyan-400 shadow-[0_0_5px_cyan]"></div>
                </div>
              ) : (
                <div className="w-0 h-0 border-t-[10px] border-t-transparent border-l-[15px] border-l-cyan-400 border-b-[10px] border-b-transparent translate-x-0.5 ml-1"></div>
              )}
            </button>
            <button 
              onClick={() => handleSkip(1)}
              className="w-12 h-12 bg-gray-900 border border-gray-800 flex items-center justify-center hover:bg-gray-800 group"
            >
              <SkipForward className="w-5 h-5 text-gray-500 group-hover:text-cyan-400 transition-colors" />
            </button>
          </div>

          <div className="flex-1 mx-8">
            <div className="flex justify-between items-end mb-2">
              <p className="text-xs font-mono text-cyan-400 tracking-tighter uppercase">
                {currentTrack.title} <span className="text-gray-700 ml-2">—</span> <span className="text-gray-500 ml-2">{currentTrack.artist}</span>
              </p>
              <p className="text-[10px] font-mono text-gray-500 tracking-widest">{formatTime(trackProgress)} / {formatTime(currentTrack.duration)}</p>
            </div>
            <div className="w-full h-1 bg-gray-900 relative rounded-full overflow-hidden">
              <motion.div 
                className="absolute top-0 left-0 h-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]"
                initial={false}
                animate={{ width: `${(trackProgress / currentTrack.duration) * 100}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-lime-400 rounded-full animate-pulse shadow-[0_0_5px_#a3e635]"></div>
              <p className="text-[10px] font-mono tracking-widest text-gray-500 uppercase">Input Status: Active</p>
            </div>
            <button 
              onClick={resetGame}
              className="px-6 py-2 bg-cyan-400 text-black font-display font-bold text-[10px] uppercase tracking-[0.2em] hover:bg-white transition-colors"
            >
              Hard Reset
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
