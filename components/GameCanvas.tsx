
import React, { useRef, useEffect, useCallback } from 'react';
import { Particle, Vector2, PlantType } from '../types';
import { generatePlantThought } from '../services/geminiService';

interface GameCanvasProps {
  onScoreUpdate: (score: number) => void;
  onLivesUpdate: (lives: number) => void;
  onThoughtUpdate: (thought: string) => void;
  onThinkingStateChange: (thinking: boolean) => void;
  gameActive: boolean;
  onGameOver: (reason: string) => void;
  triggerReset: number; // Increment to reset
  plantType: PlantType;
}

interface Vine {
  id: number;
  x: number;
  currentHeight: number;
  maxHeight: number;
  state: 'growing' | 'hanging' | 'retracting';
  hangTimer: number;
  hasHeart: boolean;
  shakeOffset: number; // For warning vibration
}

// Theme Configuration
const THEMES = {
  classic: {
    branchBase: '#5D4037',
    branchMid: '#689F38',
    branchTip: '#8BC34A',
    leaves: ['#4CAF50', '#81C784', '#388E3C'],
    flower: '#F48FB1',
    center: '#FFEB3B',
    ground: '#81C784',
    grass: '#4CAF50'
  },
  sakura: {
    branchBase: '#3E2723',
    branchMid: '#5D4037',
    branchTip: '#795548',
    leaves: ['#F48FB1', '#F8BBD0', '#F06292'],
    flower: '#FFCDD2',
    center: '#FFF176',
    ground: '#A5D6A7',
    grass: '#81C784'
  },
  pine: {
    branchBase: '#3E2723',
    branchMid: '#4E342E',
    branchTip: '#5D4037',
    leaves: ['#1B5E20', '#2E7D32', '#33691E'],
    flower: '#795548', // Pinecones
    center: '#5D4037',
    ground: '#558B2F',
    grass: '#33691E'
  },
  willow: {
    branchBase: '#4E342E',
    branchMid: '#8D6E63',
    branchTip: '#A1887F',
    leaves: ['#9E9D24', '#C0CA33', '#AFB42B'],
    flower: '#FFF59D',
    center: '#FFFFFF',
    ground: '#AED581',
    grass: '#9E9D24'
  },
  bamboo: {
    branchBase: '#33691E',
    branchMid: '#558B2F',
    branchTip: '#7CB342',
    leaves: ['#689F38', '#9CCC65', '#8BC34A'],
    flower: '#DCEDC8',
    center: '#F1F8E9',
    ground: '#C5E1A5',
    grass: '#7CB342'
  },
  cactus: {
    branchBase: '#1B5E20',
    branchMid: '#2E7D32',
    branchTip: '#43A047',
    leaves: [], 
    flower: '#FF5722',
    center: '#FFEB3B',
    ground: '#E6EE9C',
    grass: '#C0CA33'
  },
  alien: {
    branchBase: '#311B92',
    branchMid: '#4527A0',
    branchTip: '#673AB7',
    leaves: ['#00E5FF', '#18FFFF', '#00B8D4'],
    flower: '#E040FB',
    center: '#FFFFFF',
    ground: '#263238',
    grass: '#37474F'
  },
  succulent: {
    branchBase: '#00695C',
    branchMid: '#4DB6AC',
    branchTip: '#80CBC4',
    leaves: ['#B2DFDB', '#80CBC4', '#4DB6AC'],
    flower: '#FFAB91',
    center: '#FF7043',
    ground: '#B2DFDB',
    grass: '#80CBC4'
  },
  christmas: {
    branchBase: '#3E2723',
    branchMid: '#2E7D32',
    branchTip: '#388E3C',
    leaves: ['#D32F2F', '#FBC02D', '#1976D2', '#FFFFFF'], // Red, Gold, Blue, Silver (Ornaments)
    flower: '#FFD700', // Star
    center: '#FFEB3B',
    ground: '#E0F7FA', // Snow
    grass: '#B2EBF2'
  },
  halloween: {
    branchBase: '#212121', // Almost black
    branchMid: '#3E2723',
    branchTip: '#424242',
    leaves: ['#FF9800', '#000000', '#9C27B0'], // Orange, Black, Purple
    flower: '#FF5722', // Pumpkin color
    center: '#FFC107', // Light color
    ground: '#4A148C', // Deep purple ground
    grass: '#3E2723'  // Dead grass
  }
};

export const GameCanvas: React.FC<GameCanvasProps> = ({
  onScoreUpdate,
  onLivesUpdate,
  onThoughtUpdate,
  onThinkingStateChange,
  gameActive,
  onGameOver,
  triggerReset,
  plantType
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  
  // Game State Refs (Mutable for performance in game loop)
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const playerPosRef = useRef<Vector2>({ x: 0, y: 0 });
  const lastPlayerXRef = useRef(0); // For calculating speed
  const particlesRef = useRef<Particle[]>([]);
  const vinesRef = useRef<Vine[]>([]); // Track active vines
  const lastThoughtScoreRef = useRef(0);
  const potWidth = 80;
  const potHeight = 60;
  const gameActiveRef = useRef(gameActive); // Ref to track active state inside loop without dependency issues
  const hitFlashTimeRef = useRef(0); // Timestamp for hurt flash effect
  const healFlashTimeRef = useRef(0); // Timestamp for heal flash effect

  // Animation Refs
  const nextBlinkTimeRef = useRef(0);
  const isBlinkingRef = useRef(false);
  const walkCycleRef = useRef(0); // Tracks the walking sine wave

  // Update ref when prop changes
  useEffect(() => {
    gameActiveRef.current = gameActive;
  }, [gameActive]);

  // Helper: Draw Fractal Tree
  const drawBranch = (
    ctx: CanvasRenderingContext2D,
    startX: number,
    startY: number,
    length: number,
    angle: number,
    depth: number,
    branchWidth: number,
    time: number,
    maxDepth: number // Added to track relative depth for some plants
  ) => {
    const theme = THEMES[plantType];

    ctx.save();
    ctx.translate(startX, startY);
    
    // -- SPECIFIC PHYSICS & ROTATION LOGIC --
    let sway = Math.sin((time / 800) + depth) * 1.5; 
    
    if (plantType === 'willow') {
        const gravityBias = (maxDepth - depth) * 10;
        sway = Math.sin((time / 3000) + depth) * 0.3;
        if (maxDepth - depth > 1) {
             if (angle > 0) sway += gravityBias;
             else sway -= gravityBias;
        }
    } else if (plantType === 'bamboo') {
        sway = Math.sin((time / 500) + depth) * 0.5;
    } else if (plantType === 'cactus' || plantType === 'succulent') {
        // Cacti are rigid, very little sway
        sway = Math.sin((time / 1000) + depth) * 0.2;
    } else if (plantType === 'christmas') {
        // Stiff but slight sway for ornaments
        sway = Math.sin((time / 1200) + depth) * 0.8;
    } else if (plantType === 'halloween') {
        // Creepy slow sway
        sway = Math.sin((time / 1500) + depth) * 1.0;
    }

    const finalAngle = angle + sway;
    ctx.rotate((finalAngle * Math.PI) / 180);

    // -- DRAWING THE BRANCH SEGMENT --
    ctx.beginPath();
    ctx.moveTo(0, 0);
    
    // Curve Logic
    let endX = 0;
    let endY = -length;
    
    if (plantType === 'bamboo' || plantType === 'pine' || plantType === 'christmas') {
        ctx.lineTo(0, -length);
    } else if (plantType === 'cactus') {
        // Cacti are mostly straight but organic
        ctx.lineTo(0, -length);
    } else if (plantType === 'halloween') {
        // Crooked jagged branches
        ctx.lineTo(length * 0.1, -length * 0.5);
        ctx.lineTo(0, -length);
    } else {
        const curveStrength = length * 0.1 * Math.sin(depth + time / 1500);
        ctx.quadraticCurveTo(curveStrength, -length / 2, 0, -length);
    }

    // Color gradient
    if (depth > maxDepth * 0.6) {
      ctx.strokeStyle = theme.branchBase;
    } else if (depth > maxDepth * 0.3) {
      ctx.strokeStyle = theme.branchMid;
    } else {
      ctx.strokeStyle = theme.branchTip;
    }
    
    ctx.lineWidth = branchWidth;
    ctx.lineCap = (plantType === 'bamboo' || plantType === 'cactus' || plantType === 'halloween') ? 'round' : 'round'; 
    ctx.stroke();

    // -- SPECIAL DECORATIONS ON BRANCHES --
    
    // Cactus Spikes & Ridges
    if (plantType === 'cactus') {
         // Faint ridge down the center for volume
         ctx.save();
         ctx.strokeStyle = '#66BB6A'; // Lighter green highlight
         ctx.lineWidth = branchWidth * 0.3;
         ctx.globalAlpha = 0.3;
         ctx.beginPath();
         ctx.moveTo(0, 0);
         ctx.lineTo(0, -length);
         ctx.stroke();
         ctx.restore();

         // Spikes
         ctx.strokeStyle = '#F1F8E9'; // Off-white
         ctx.lineWidth = 1;
         const spikeCount = Math.ceil(length / 8); 
         for(let i=0; i<spikeCount; i++) {
             const yPos = -length * (i / spikeCount) - (length/spikeCount/2);
             
             // Left side spikes
             if (Math.random() > 0.4) {
                 ctx.beginPath();
                 ctx.moveTo(-branchWidth/2, yPos);
                 ctx.lineTo(-branchWidth/2 - 3, yPos - (Math.random()*2 - 1));
                 ctx.stroke();
             }
             // Right side spikes
             if (Math.random() > 0.4) {
                 ctx.beginPath();
                 ctx.moveTo(branchWidth/2, yPos);
                 ctx.lineTo(branchWidth/2 + 3, yPos - (Math.random()*2 - 1));
                 ctx.stroke();
             }
         }
    }

    // Bamboo Joints
    if (plantType === 'bamboo') {
        ctx.strokeStyle = '#2E7D32';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-branchWidth/2 - 1, 0);
        ctx.lineTo(branchWidth/2 + 1, 0);
        ctx.stroke();
    }

    // Pine Needles / Christmas Needles
    if ((plantType === 'pine' || plantType === 'christmas') && depth < maxDepth - 1) {
        ctx.strokeStyle = plantType === 'christmas' ? '#2E7D32' : theme.leaves[0];
        ctx.lineWidth = 1;
        const needleCount = 5;
        for(let i=0; i<needleCount; i++) {
            const yPos = -length * (i/needleCount);
            ctx.beginPath();
            ctx.moveTo(0, yPos);
            ctx.lineTo(-branchWidth - 5, yPos - 5);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, yPos);
            ctx.lineTo(branchWidth + 5, yPos - 5);
            ctx.stroke();
        }

        // Christmas Ornaments (Hanging from branches)
        if (plantType === 'christmas' && depth < maxDepth - 2) {
             // Deterministic random using depth and length to avoid flickering
             const hash = Math.sin(depth * 1337 + length) * 1000;
             const shouldHaveOrnament = Math.abs(hash % 10) > 6;
             
             if (shouldHaveOrnament) {
                 const colorIdx = Math.floor(Math.abs(hash)) % theme.leaves.length;
                 const ornColor = theme.leaves[colorIdx];
                 const ornY = -length * 0.5;
                 const ornSide = (hash > 0) ? 1 : -1;
                 const ornX = (branchWidth + 2) * ornSide;
                 
                 // String
                 ctx.strokeStyle = '#DAA520'; // Gold string
                 ctx.beginPath();
                 ctx.moveTo(0, ornY);
                 ctx.lineTo(ornX, ornY + 5);
                 ctx.stroke();
                 
                 // Ball
                 const swing = Math.sin(time/400 + depth) * 2;
                 ctx.fillStyle = ornColor;
                 ctx.beginPath();
                 ctx.arc(ornX + swing, ornY + 8, 3.5, 0, Math.PI * 2);
                 ctx.fill();
                 
                 // Shine
                 ctx.fillStyle = 'white';
                 ctx.beginPath();
                 ctx.arc(ornX + swing - 1, ornY + 7, 1, 0, Math.PI*2);
                 ctx.fill();
             }
             
             // Fairy Lights (Small glowing dots)
             if (Math.abs(hash % 10) < 3) {
                 const glowPhase = Math.sin(time/200 + depth * 5);
                 if (glowPhase > 0) {
                     ctx.fillStyle = Math.random() > 0.5 ? '#FFD700' : '#FF5252';
                     ctx.shadowBlur = 5;
                     ctx.shadowColor = ctx.fillStyle;
                     ctx.beginPath();
                     ctx.arc(0, -length * 0.7, 1.5, 0, Math.PI * 2);
                     ctx.fill();
                     ctx.shadowBlur = 0;
                 }
             }
        }
    }
    
    // Halloween Pumpkins (Hanging Jack-o'-lanterns)
    if (plantType === 'halloween' && depth < maxDepth - 1) {
         const hash = Math.sin(depth * 999 + length) * 1000;
         const shouldHavePumpkin = Math.abs(hash % 10) > 7;
         
         if (shouldHavePumpkin) {
             const ornY = -length * 0.6;
             const ornSide = (hash > 0) ? 1 : -1;
             const ornX = (branchWidth + 2) * ornSide;
             const swing = Math.sin(time/600 + depth) * 3;
             
             // String
             ctx.strokeStyle = '#3E2723';
             ctx.beginPath();
             ctx.moveTo(0, ornY);
             ctx.lineTo(ornX, ornY + 6);
             ctx.stroke();
             
             ctx.save();
             ctx.translate(ornX + swing, ornY + 11);
             
             // Pumpkin Body
             ctx.fillStyle = '#FF5722';
             ctx.beginPath();
             ctx.ellipse(0, 0, 5, 4, 0, 0, Math.PI*2);
             ctx.fill();
             
             // Eyes (Triangles)
             ctx.fillStyle = '#212121';
             ctx.beginPath();
             ctx.moveTo(-2, -1);
             ctx.lineTo(-1, -2.5);
             ctx.lineTo(0, -1);
             ctx.fill();
             
             ctx.beginPath();
             ctx.moveTo(2, -1);
             ctx.lineTo(3, -2.5);
             ctx.lineTo(4, -1);
             ctx.fill();
             
             // Mouth
             ctx.beginPath();
             ctx.moveTo(-2, 1);
             ctx.quadraticCurveTo(0, 3, 2, 1);
             ctx.closePath();
             ctx.fill();
             
             ctx.restore();
         }
    }

    // -- LEAVES & FLOWERS AT TIPS --
    if (depth === 0) {
        ctx.save();
        ctx.translate(0, -length);

        if (plantType === 'willow') {
            // Long trailing leaves
            ctx.strokeStyle = theme.leaves[0];
            ctx.lineWidth = 1.5;
            const wind = Math.sin(time/2000) * 0.5;
            for(let i=0; i<5; i++) {
                ctx.beginPath();
                ctx.moveTo(0,0);
                ctx.quadraticCurveTo(
                    Math.sin(i)*10 + wind*2, 
                    20, 
                    Math.cos(i)*5 + wind*5, 
                    40 + Math.random()*10
                );
                ctx.stroke();
            }
        } else if (plantType === 'pine' || plantType === 'christmas') {
            ctx.strokeStyle = plantType === 'christmas' ? '#388E3C' : theme.leaves[1];
            ctx.lineWidth = 1;
            for(let i=0; i<10; i++) {
                const ang = (Math.PI * 2 * i) / 10;
                ctx.beginPath();
                ctx.moveTo(0,0);
                ctx.lineTo(Math.cos(ang)*15, Math.sin(ang)*15);
                ctx.stroke();
            }
            
            // Christmas Star at tip
            if (plantType === 'christmas') {
                 ctx.fillStyle = theme.flower; // Gold
                 ctx.shadowBlur = 10;
                 ctx.shadowColor = theme.flower;
                 const starSize = 5;
                 ctx.beginPath();
                 for(let i=0; i<5; i++) {
                     ctx.lineTo(Math.cos((18 + i*72)/180*Math.PI)*starSize, 
                                -Math.sin((18 + i*72)/180*Math.PI)*starSize);
                     ctx.lineTo(Math.cos((54 + i*72)/180*Math.PI)*(starSize/2), 
                                -Math.sin((54 + i*72)/180*Math.PI)*(starSize/2));
                 }
                 ctx.closePath();
                 ctx.fill();
                 ctx.shadowBlur = 0;
            }

        } else if (plantType === 'bamboo') {
            ctx.fillStyle = theme.leaves[1];
            for(let i=0; i<3; i++) {
                 ctx.save();
                 ctx.rotate((i - 1) * 0.5);
                 ctx.beginPath();
                 ctx.ellipse(0, -10, 3, 12, 0, 0, Math.PI * 2);
                 ctx.fill();
                 ctx.restore();
            }
        } else if (plantType === 'cactus') {
             // Cactus Flower (Spiky Bloom)
             const bloomSize = 6 + Math.sin(time/300);
             ctx.fillStyle = theme.flower;
             // Layers of petals
             for(let j=0; j<2; j++) {
                 const petalCount = 8;
                 const offset = j * (Math.PI/petalCount);
                 const size = bloomSize - (j*2);
                 for(let i=0; i<petalCount; i++) {
                     ctx.save();
                     ctx.rotate(i * (Math.PI * 2 / petalCount) + offset);
                     ctx.beginPath();
                     ctx.ellipse(0, -size, 2, size, 0, 0, Math.PI*2);
                     ctx.fill();
                     ctx.restore();
                 }
             }
             ctx.fillStyle = theme.center;
             ctx.beginPath();
             ctx.arc(0, 0, 3, 0, Math.PI*2);
             ctx.fill();

        } else if (plantType === 'succulent') {
            // Rosette shape
            const leafCount = 8;
            for (let layer = 0; layer < 2; layer++) {
                ctx.fillStyle = theme.leaves[layer];
                const scale = 1 - (layer * 0.3);
                for(let i=0; i<leafCount; i++) {
                    ctx.save();
                    ctx.rotate((Math.PI * 2 * i) / leafCount + (layer * 0.4));
                    ctx.beginPath();
                    // Teardrop shape
                    ctx.moveTo(0, 0);
                    ctx.quadraticCurveTo(5*scale, -5*scale, 0, -10*scale);
                    ctx.quadraticCurveTo(-5*scale, -5*scale, 0, 0);
                    ctx.fill();
                    ctx.restore();
                }
            }
            // Flower stalk occasionally?
            if (Math.random() > 0.8) {
                ctx.fillStyle = theme.flower;
                ctx.beginPath();
                ctx.arc(0, 0, 3, 0, Math.PI*2);
                ctx.fill();
            }

        } else if (plantType === 'halloween') {
            // Bats/Spooky Shapes at tips
            const batCount = 1;
            for (let i = 0; i < batCount; i++) {
                ctx.fillStyle = '#000000';
                ctx.save();
                ctx.rotate(Math.sin(time/500 + i)*0.5);
                
                // Draw Bat
                ctx.beginPath();
                ctx.moveTo(0, 0);
                // Left Wing
                ctx.bezierCurveTo(-5, -5, -8, 0, -10, -2);
                ctx.bezierCurveTo(-8, 3, -4, 2, 0, 5);
                // Right Wing
                ctx.bezierCurveTo(4, 2, 8, 3, 10, -2);
                ctx.bezierCurveTo(8, 0, 5, -5, 0, 0);
                ctx.fill();
                ctx.restore();
            }

        } else {
            // Standard / Sakura / Alien
            const windLeaf = Math.sin(time / 400);
            
            // Leaf 1
            ctx.beginPath();
            ctx.fillStyle = theme.leaves[0];
            ctx.ellipse(0, -5, 4, 8, windLeaf * 0.2, 0, Math.PI * 2);
            ctx.fill();
            
            // Leaf 2
            ctx.beginPath();
            ctx.fillStyle = theme.leaves[1];
            ctx.ellipse(5, -2, 3, 6, 0.5 + windLeaf * 0.2, 0, Math.PI * 2);
            ctx.fill();

            // Leaf 3
            ctx.beginPath();
            ctx.fillStyle = theme.leaves[2];
            ctx.ellipse(-5, -2, 3, 6, -0.5 + windLeaf * 0.2, 0, Math.PI * 2);
            ctx.fill();
            
            // Flowers
            if (plantType === 'sakura' || plantType === 'classic' || plantType === 'alien') {
                ctx.fillStyle = theme.center;
                ctx.beginPath();
                ctx.arc(0, 0, plantType === 'alien' ? 3 : 2, 0, Math.PI * 2);
                if (plantType === 'alien') {
                     ctx.shadowBlur = 10;
                     ctx.shadowColor = theme.flower;
                }
                ctx.fill();
                ctx.shadowBlur = 0;
                
                ctx.fillStyle = theme.flower;
                for(let i=0; i<5; i++) {
                     const pAngle = (Math.PI * 2 * i) / 5 + (time / 1000);
                     ctx.beginPath();
                     ctx.arc(Math.cos(pAngle)*3.5, Math.sin(pAngle)*3.5, 2.5, 0, Math.PI*2);
                     ctx.fill();
                }
            }
        }

        ctx.restore();
    }

    // -- RECURSION --
    if (depth > 0) {
      let rightAngle = 25;
      let leftAngle = -25;
      let lenMult = 0.75;
      let widthMult = 0.7;

      // Species specific branching rules
      if (plantType === 'sakura') {
          rightAngle = 30;
          leftAngle = -30;
          lenMult = 0.8;
      } else if (plantType === 'willow') {
          rightAngle = 15;
          leftAngle = -15;
          lenMult = 0.85; 
      } else if (plantType === 'pine') {
          rightAngle = 50;
          leftAngle = -50;
          lenMult = 0.65;
          widthMult = 0.6;
      } else if (plantType === 'christmas') {
          rightAngle = 45;
          leftAngle = -45;
          lenMult = 0.68;
          widthMult = 0.6;
      } else if (plantType === 'bamboo') {
          rightAngle = 8;
          leftAngle = -8;
          lenMult = 0.9;
          widthMult = 0.5;
      } else if (plantType === 'cactus') {
          rightAngle = 25;
          leftAngle = -25;
          lenMult = 0.85;
          widthMult = 0.8; // Maintain thickness for cactus
      } else if (plantType === 'succulent') {
          rightAngle = 40;
          leftAngle = -40;
          lenMult = 0.7;
          widthMult = 0.85; // Very thick
      } else if (plantType === 'halloween') {
          rightAngle = 35;
          leftAngle = -35;
          lenMult = 0.8;
          // Random twist
          rightAngle += Math.sin(depth*100) * 10;
      }

      // Special rule: Pine/Christmas has a strong central leader
      if (plantType === 'pine' || plantType === 'christmas') {
           drawBranch(
            ctx,
            0,
            -length,
            length * 0.9,
            0,
            depth - 1,
            branchWidth * 0.8,
            time,
            maxDepth
          );
      }

      // Right branch
      drawBranch(
        ctx,
        0,
        -length,
        length * lenMult,
        rightAngle,
        depth - 1,
        branchWidth * widthMult,
        time,
        maxDepth
      );
      
      // Left branch
      drawBranch(
        ctx,
        0,
        -length,
        length * lenMult,
        leftAngle,
        depth - 1,
        branchWidth * widthMult,
        time,
        maxDepth
      );
    }
    
    ctx.restore();
  };

  const spawnParticle = (width: number) => {
    // Worm/Enemy chance increases slightly with score, capped at 30%
    const enemyChance = Math.min(0.30, 0.05 + (scoreRef.current * 0.005));
    const isEnemy = Math.random() < enemyChance;
    
    let type: 'soil' | 'worm' | 'butterfly' = 'soil';
    
    if (isEnemy) {
        // As score increases, chance of butterfly increases (up to 40% of enemies)
        const butterflyProb = Math.min(0.4, scoreRef.current * 0.015); 
        if (Math.random() < butterflyProb) {
            type = 'butterfly';
        } else {
            type = 'worm';
        }
    }

    const radius = type === 'soil' ? 6 + Math.random() * 6 : 5;
    
    // Colors
    const soilColors = ['#5D4037', '#795548', '#4E342E', '#3E2723', '#8D6E63'];
    const butterflyColors = ['#FFB74D', '#4FC3F7', '#BA68C8', '#FFF176', '#FF8A65']; // Orange, Blue, Purple, Yellow, Red-Orange
    let color = '';

    if (type === 'soil') {
        color = soilColors[Math.floor(Math.random() * soilColors.length)];
    } else if (type === 'worm') {
        color = '#F06292'; // Pink
    } else {
        color = butterflyColors[Math.floor(Math.random() * butterflyColors.length)];
    }

    // Generate irregular polygon vertices for soil
    const vertices: Vector2[] = [];
    if (type === 'soil') {
      const numPoints = 5 + Math.floor(Math.random() * 4); // 5 to 8 vertices
      for (let i = 0; i < numPoints; i++) {
        const angle = (i / numPoints) * Math.PI * 2;
        // Vary the radius for each point to make it "clumpy"
        const r = radius * (0.8 + Math.random() * 0.5); 
        vertices.push({
          x: Math.cos(angle) * r,
          y: Math.sin(angle) * r
        });
      }
    }
    
    // Velocity calculation
    let vy = 0;
    if (type === 'butterfly') {
        // Butterflies are moderately fast but floaty
        vy = 3 + Math.random() * 2 + (scoreRef.current * 0.05); 
    } else if (type === 'worm') {
        vy = 1.5 + Math.random() * 2;
    } else {
        vy = 2 + Math.random() * 3 + (scoreRef.current * 0.05);
    }

    particlesRef.current.push({
      id: Date.now() + Math.random(),
      position: { x: Math.random() * width, y: -20 },
      velocity: { 
        x: 0, 
        y: vy
      },
      radius,
      color,
      type,
      wigglePhase: Math.random() * Math.PI * 2,
      vertices
    });
  };

  const spawnVine = (width: number, height: number) => {
      // Random x position, but keep away from edges
      const x = 50 + Math.random() * (width - 100);
      
      // Grow all the way down!
      const maxHeight = height - 120;
      
      vinesRef.current.push({
          id: Date.now(),
          x,
          currentHeight: 0,
          maxHeight,
          state: 'growing',
          hangTimer: 0,
          hasHeart: true,
          shakeOffset: 0
      });
  };

  const update = (width: number, height: number) => {
    if (!gameActiveRef.current) return;

    // Spawn Logic: roughly every 60 frames (1 sec) but faster as score increases
    const spawnRate = Math.max(0.02, 0.015 + scoreRef.current * 0.002);
    if (Math.random() < spawnRate) {
      spawnParticle(width);
    }

    // Vine Spawn Logic: Randomly appear
    // 0.05% chance per frame (~once every 33 seconds on average)
    if (vinesRef.current.length === 0) {
        if (Math.random() < 0.0005) {
            spawnVine(width, height);
        }
    }

    const playerX = playerPosRef.current.x;
    
    // Calculate Speed for walking animation
    const speed = playerX - lastPlayerXRef.current;
    lastPlayerXRef.current = playerX;
    
    // Increment walk cycle if moving
    if (Math.abs(speed) > 0.1) {
      walkCycleRef.current += speed * 0.15;
    }

    const potBaseY = height - 20;
    const potTopY = potBaseY - potHeight; // height - 80

    // Update Particles
    let gameOverTriggered = false;

    particlesRef.current = particlesRef.current.filter(p => {
      if (gameOverTriggered) return true; // Stop processing if game over

      // Apply physics
      p.position.y += p.velocity.y;

      if (p.type === 'worm') {
        p.position.x += Math.sin((Date.now() / 150) + p.wigglePhase) * 1.5;
      } else if (p.type === 'butterfly') {
        // Butterflies flutter wider
        p.position.x += Math.sin((Date.now() / 200) + p.wigglePhase) * 3;
      }

      // Collision Detection
      const potLeft = playerX - potWidth / 2;
      const potRight = playerX + potWidth / 2;
      
      // Hit the pot opening (top)
      const hitPot = 
        p.position.y >= potTopY - 10 && // Slightly above visual top
        p.position.y <= potTopY + 20 && // Tolerance
        p.position.x >= potLeft && 
        p.position.x <= potRight;

      if (hitPot) {
        if (p.type === 'soil') {
          scoreRef.current += 1;
          onScoreUpdate(scoreRef.current);
          return false; // Remove particle (caught)
        } else if (p.type === 'worm' || p.type === 'butterfly') {
          livesRef.current -= 1;
          onLivesUpdate(livesRef.current);
          
          if (livesRef.current <= 0) {
            gameOverTriggered = true;
          } else {
            // Trigger visual hurt effect
            hitFlashTimeRef.current = Date.now() + 200;
          }
          return false; // Remove particle
        }
      }

      // Missed particles
      if (p.position.y > height) {
        return false;
      }

      return true;
    });

    // Update Vines
    vinesRef.current = vinesRef.current.filter(vine => {
        if (vine.state === 'growing') {
            vine.currentHeight += 4; // Slightly faster growth
            if (vine.currentHeight >= vine.maxHeight) {
                vine.currentHeight = vine.maxHeight;
                vine.state = 'hanging';
                vine.hangTimer = 300; // Hang for 5 seconds (60fps * 5)
            }
        } else if (vine.state === 'hanging') {
            vine.hangTimer--;
            
            // Shake warning in the last second (60 frames)
            if (vine.hangTimer < 60) {
               vine.shakeOffset = (Math.random() - 0.5) * 4; 
            } else {
               vine.shakeOffset = 0;
            }

            if (vine.hangTimer <= 0) {
                vine.state = 'retracting';
                vine.shakeOffset = 0;
            }
        } else if (vine.state === 'retracting') {
            vine.currentHeight -= 5;
            if (vine.currentHeight <= 0) return false; // Remove vine
        }

        // Collision with Vine Heart
        const tipY = vine.currentHeight;
        if (
            vine.hasHeart &&
            vine.state !== 'retracting' &&
            playerX - potWidth/2 < vine.x + 25 &&
            playerX + potWidth/2 > vine.x - 25 &&
            Math.abs(potTopY - tipY) < 60
        ) {
             if (livesRef.current < 3) {
                 livesRef.current += 1;
                 onLivesUpdate(livesRef.current);
                 healFlashTimeRef.current = Date.now() + 300;
             } else {
                 scoreRef.current += 5; 
                 onScoreUpdate(scoreRef.current);
                 healFlashTimeRef.current = Date.now() + 300; 
             }
             vine.state = 'retracting'; 
             vine.hasHeart = false; 
        }

        return true;
    });

    if (gameOverTriggered) {
      onGameOver("Eaten by bugs!");
      gameActiveRef.current = false;
      return;
    }

    // Trigger AI Thought every 10 points
    if (scoreRef.current > 0 && scoreRef.current % 10 === 0 && scoreRef.current !== lastThoughtScoreRef.current) {
      lastThoughtScoreRef.current = scoreRef.current;
      onThinkingStateChange(true);
      const level = Math.floor(scoreRef.current / 5) + 1;
      
      generatePlantThought(scoreRef.current, level).then(thought => {
        onThoughtUpdate(thought);
        onThinkingStateChange(false);
      });
    }

    // Blink Logic
    const now = Date.now();
    if (now > nextBlinkTimeRef.current) {
      isBlinkingRef.current = true;
      if (now > nextBlinkTimeRef.current + 150) { // Blink duration 150ms
        isBlinkingRef.current = false;
        nextBlinkTimeRef.current = now + 2000 + Math.random() * 3000;
      }
    }
  };

  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.clearRect(0, 0, width, height);
    const time = Date.now();
    const theme = THEMES[plantType];

    // Draw Ground
    ctx.fillStyle = theme.ground; 
    ctx.fillRect(0, height - 20, width, 20);
    // Draw Grass Tufts
    ctx.strokeStyle = theme.grass;
    ctx.lineWidth = 2;
    for(let i=0; i<width; i+=40) {
        const h = 5 + Math.sin(i + time/500)*3;
        ctx.beginPath();
        ctx.moveTo(i, height - 20);
        ctx.lineTo(i - 3, height - 20 - h);
        ctx.moveTo(i, height - 20);
        ctx.lineTo(i + 3, height - 20 - h);
        ctx.stroke();
    }
    
    // Draw Vines (Behind everything)
    vinesRef.current.forEach(vine => {
        const startX = vine.x + (vine.shakeOffset || 0);
        const endY = vine.currentHeight;
        
        // Draw Stem (Static Wavy & Cute)
        ctx.beginPath();
        ctx.moveTo(startX, 0);
        for (let y = 0; y <= endY; y += 10) {
            const xOffset = Math.sin((y / 50)) * 8; 
            ctx.lineTo(startX + xOffset, y);
        }
        ctx.strokeStyle = '#81C784'; // Pastel green stem
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Draw Cute Leaves along stem
        ctx.fillStyle = '#A5D6A7'; // Very soft green
        for (let y = 20; y < endY - 15; y += 30) {
            const xOffset = Math.sin(y / 50) * 8;
            const sway = Math.sin(y / 50) * 0.2; // Static angle
            
            ctx.save();
            ctx.translate(startX + xOffset, y);
            
            // Left Leaf (Rounded)
            ctx.beginPath();
            ctx.ellipse(-8, 0, 8, 5, -0.6 + sway, 0, Math.PI*2);
            ctx.fill();
            
            // Right Leaf
            ctx.beginPath();
            ctx.ellipse(8, 10, 8, 5, 0.6 + sway, 0, Math.PI*2);
            ctx.fill();
            
            ctx.restore();
        }

        if (vine.state !== 'retracting' || vine.currentHeight > 50) {
             const tipX = startX + Math.sin(endY / 50) * 8;
             
             // Big Cute Head
             ctx.fillStyle = '#66BB6A';
             ctx.beginPath();
             ctx.arc(tipX, endY, 16, 0, Math.PI * 2);
             ctx.fill();

             // Cheeks (Blush)
             ctx.fillStyle = '#F48FB1'; // Pink
             ctx.beginPath();
             ctx.ellipse(tipX - 9, endY + 3, 4, 2.5, 0, 0, Math.PI*2);
             ctx.fill();
             ctx.beginPath();
             ctx.ellipse(tipX + 9, endY + 3, 4, 2.5, 0, 0, Math.PI*2);
             ctx.fill();

             // Eyes (Kawaii Shiny)
             ctx.fillStyle = '#1B5E20'; 
             ctx.beginPath();
             ctx.arc(tipX - 6, endY - 2, 2.5, 0, Math.PI * 2);
             ctx.arc(tipX + 6, endY - 2, 2.5, 0, Math.PI * 2);
             ctx.fill();
             
             // Eye Highlights
             ctx.fillStyle = 'white';
             ctx.beginPath();
             ctx.arc(tipX - 7, endY - 3, 1, 0, Math.PI * 2);
             ctx.arc(tipX + 5, endY - 3, 1, 0, Math.PI * 2);
             ctx.fill();
             
             // Smile
             ctx.strokeStyle = '#1B5E20';
             ctx.lineWidth = 1.5;
             ctx.beginPath();
             ctx.arc(tipX, endY + 3, 3, 0.2*Math.PI, 0.8*Math.PI);
             ctx.stroke();

             // Daisy on Head
             const flowerAngle = time / 1000;
             ctx.save();
             ctx.translate(tipX, endY - 14);
             ctx.rotate(Math.sin(time/300) * 0.2);
             
             ctx.fillStyle = '#FFF59D'; // Yellow center
             ctx.beginPath();
             ctx.arc(0, 0, 3, 0, Math.PI*2);
             ctx.fill();
             
             ctx.fillStyle = 'white'; // Petals
             for(let i=0; i<5; i++) {
                 const ang = (i * Math.PI * 2) / 5;
                 ctx.beginPath();
                 ctx.ellipse(Math.cos(ang)*5, Math.sin(ang)*5, 2, 4, ang, 0, Math.PI*2);
                 ctx.fill();
             }
             ctx.restore();
             
             if (vine.hasHeart) {
                const pulse = Math.sin(time / 200) * 2;
                ctx.save();
                ctx.translate(tipX, endY + 22); // Hanging below chin
                
                // Draw Heart
                ctx.fillStyle = '#FF5252';
                ctx.shadowColor = '#FF1744';
                ctx.shadowBlur = 10 + pulse;
                
                const heartSize = 12 + pulse/2;
                ctx.beginPath();
                // Heart shape logic
                const topCurveHeight = heartSize * 0.3;
                ctx.moveTo(0, heartSize * 0.3);
                ctx.bezierCurveTo(0, 0, -heartSize/2, 0, -heartSize/2, topCurveHeight);
                ctx.bezierCurveTo(-heartSize/2, (heartSize + topCurveHeight)/2, 0, heartSize, 0, heartSize);
                ctx.bezierCurveTo(0, heartSize, heartSize/2, (heartSize + topCurveHeight)/2, heartSize/2, topCurveHeight);
                ctx.bezierCurveTo(heartSize/2, 0, 0, 0, 0, topCurveHeight);
                
                ctx.fill();
                ctx.restore();
             }
        }
    });

    // Pot & Plant Rendering
    const potX = playerPosRef.current.x;
    const potBaseY = height - 20;
    const potTopY = potBaseY - potHeight;

    // Legs
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 3;
    const walkOffset = Math.sin(walkCycleRef.current) * 10;
    
    // Left Leg
    ctx.beginPath();
    ctx.moveTo(potX - 20, potBaseY);
    ctx.lineTo(potX - 30 + walkOffset, potBaseY + 20); 
    ctx.stroke();
    // Left Foot
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(potX - 30 + walkOffset, potBaseY + 20, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Right Leg
    ctx.beginPath();
    ctx.moveTo(potX + 20, potBaseY);
    ctx.lineTo(potX + 30 - walkOffset, potBaseY + 20);
    ctx.stroke();
    // Right Foot
    ctx.beginPath();
    ctx.arc(potX + 30 - walkOffset, potBaseY + 20, 4, 0, Math.PI * 2);
    ctx.fill();

    // Bobbing Motion
    const bobY = Math.abs(Math.sin(walkCycleRef.current)) * 5;
    const breathingY = Math.sin(time / 1000) * 2;
    const drawY = potTopY - bobY + breathingY;

    // Pot Body
    ctx.save();
    ctx.translate(potX, drawY);

    // Hit Flash?
    if (Date.now() < hitFlashTimeRef.current) {
        ctx.shadowBlur = 20;
        ctx.shadowColor = 'red';
    } else if (Date.now() < healFlashTimeRef.current) {
        ctx.shadowBlur = 20;
        ctx.shadowColor = 'green';
    }

    // Main Pot Shape (Rounded & Cute)
    ctx.fillStyle = '#ffffff'; 
    ctx.beginPath();
    // Top Left
    ctx.moveTo(-potWidth / 2, 0);
    // Top Right
    ctx.lineTo(potWidth / 2, 0);
    // Right Side curving down
    ctx.bezierCurveTo(
        potWidth / 2, potHeight * 0.6, 
        potWidth / 3, potHeight,       
        potWidth / 4, potHeight        
    );
    // Bottom edge
    ctx.lineTo(-potWidth / 4, potHeight);
    // Left Side curving up
    ctx.bezierCurveTo(
        -potWidth / 3, potHeight,      
        -potWidth / 2, potHeight * 0.6,
        -potWidth / 2, 0               
    );
    ctx.closePath();
    ctx.fill();
    
    // Rim
    ctx.fillStyle = '#e0e0e0'; 
    ctx.beginPath();
    // Rounded rect manually
    const rimH = 15;
    const rimW = potWidth + 10;
    const rimX = -rimW/2;
    const rimY = -10;
    const rimR = 5;
    ctx.moveTo(rimX + rimR, rimY);
    ctx.lineTo(rimX + rimW - rimR, rimY);
    ctx.quadraticCurveTo(rimX + rimW, rimY, rimX + rimW, rimY + rimR);
    ctx.lineTo(rimX + rimW, rimY + rimH - rimR);
    ctx.quadraticCurveTo(rimX + rimW, rimY + rimH, rimX + rimW - rimR, rimY + rimH);
    ctx.lineTo(rimX + rimR, rimY + rimH);
    ctx.quadraticCurveTo(rimX, rimY + rimH, rimX, rimY + rimH - rimR);
    ctx.lineTo(rimX, rimY + rimR);
    ctx.quadraticCurveTo(rimX, rimY, rimX + rimR, rimY);
    ctx.fill();
    
    // Face (Eyes & Mouth)
    const eyeOffsetX = 14;
    const eyeOffsetY = 25;
    
    // Eyes
    if (isBlinkingRef.current) {
      // Blink lines
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-eyeOffsetX - 5, eyeOffsetY);
      ctx.lineTo(-eyeOffsetX + 5, eyeOffsetY);
      ctx.moveTo(eyeOffsetX - 5, eyeOffsetY);
      ctx.lineTo(eyeOffsetX + 5, eyeOffsetY);
      ctx.stroke();
    } else {
      // White sclera
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.arc(-eyeOffsetX, eyeOffsetY, 9, 0, Math.PI * 2);
      ctx.arc(eyeOffsetX, eyeOffsetY, 9, 0, Math.PI * 2);
      ctx.fill();

      // Pupils
      ctx.fillStyle = 'black';
      ctx.beginPath();
      ctx.arc(-eyeOffsetX, eyeOffsetY, 4, 0, Math.PI * 2);
      ctx.arc(eyeOffsetX, eyeOffsetY, 4, 0, Math.PI * 2);
      ctx.fill();
      
      // Highlight
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.arc(-eyeOffsetX + 2, eyeOffsetY - 2, 2.5, 0, Math.PI * 2);
      ctx.arc(eyeOffsetX + 2, eyeOffsetY - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Rosy Cheeks
    ctx.fillStyle = '#FFCDD2'; // Pink
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.ellipse(-eyeOffsetX - 2, eyeOffsetY + 9, 5, 3, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(eyeOffsetX + 2, eyeOffsetY + 9, 5, 3, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.globalAlpha = 1.0;

    // Mouth
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 32, 6, 0.1 * Math.PI, 0.9 * Math.PI); // Smaller, cuter smile
    ctx.stroke();
    
    // Arms (Always raised)
    ctx.strokeStyle = '#333';
    ctx.fillStyle = '#333';
    ctx.lineWidth = 3;
    const armSway = Math.sin(time / 500) * 5;
    
    // Left Arm
    ctx.beginPath();
    ctx.moveTo(-potWidth/2 + 5, 20); // Attached slightly lower
    const laX = -potWidth/2 - 15 + armSway;
    const laY = -30;
    ctx.bezierCurveTo(-potWidth/2 - 20, 10, -potWidth/2 - 30, -10, laX, laY);
    ctx.stroke();
    // Hand
    ctx.beginPath();
    ctx.arc(laX, laY, 4, 0, Math.PI*2);
    ctx.fill();

    // Right Arm
    ctx.beginPath();
    ctx.moveTo(potWidth/2 - 5, 20);
    const raX = potWidth/2 + 15 - armSway;
    const raY = -30;
    ctx.bezierCurveTo(potWidth/2 + 20, 10, potWidth/2 + 30, -10, raX, raY);
    ctx.stroke();
    // Hand
    ctx.beginPath();
    ctx.arc(raX, raY, 4, 0, Math.PI*2);
    ctx.fill();

    // --- DRAW PLANT ---
    // Start drawing from center of pot rim
    
    // Growth based on score (uncapped)
    const growthStage = scoreRef.current; 
    const treeSize = 50 + growthStage * 3; 
    const trunkWidth = Math.max(2, 6 + growthStage * 0.3); 
    const maxDepth = Math.min(11, Math.floor(Math.log(growthStage + 5)) + 3);

    // Initial Tree Trunk
    drawBranch(ctx, 0, 0, treeSize, 0, maxDepth, trunkWidth, time, maxDepth);

    ctx.restore();

    // Draw Falling Particles
    particlesRef.current.forEach(p => {
      ctx.save();
      ctx.translate(p.position.x, p.position.y);
      
      if (p.type === 'soil') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        if (p.vertices) {
          ctx.moveTo(p.vertices[0].x, p.vertices[0].y);
          for (let i = 1; i < p.vertices.length; i++) {
            ctx.lineTo(p.vertices[i].x, p.vertices[i].y);
          }
        } else {
          ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.type === 'butterfly') {
          // Draw Butterfly
          const wingFlap = Math.sin((time / 50) + p.wigglePhase);
          ctx.fillStyle = p.color;
          // Left Wing
          ctx.save();
          ctx.scale(Math.abs(wingFlap), 1); 
          ctx.beginPath();
          ctx.ellipse(-6, -3, 6, 8, -0.2, 0, Math.PI*2);
          ctx.fill();
          ctx.restore();

          // Right Wing
          ctx.save();
          ctx.scale(Math.abs(wingFlap), 1);
          ctx.beginPath();
          ctx.ellipse(6, -3, 6, 8, 0.2, 0, Math.PI*2);
          ctx.fill();
          ctx.restore();

          // Body
          ctx.fillStyle = '#333';
          ctx.beginPath();
          ctx.ellipse(0, 0, 2, 8, 0, 0, Math.PI*2);
          ctx.fill();
          
          // Antennae
          ctx.strokeStyle = '#333';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(-3, -10);
          ctx.moveTo(0, -6);
          ctx.lineTo(3, -10);
          ctx.stroke();

      } else {
        // Draw Worm
        ctx.fillStyle = p.color;
        const segments = 4;
        const wormLen = 20;
        
        // Wiggle body logic
        for (let i = 0; i < segments; i++) {
            const wiggle = Math.sin((Date.now() / 100) + p.wigglePhase + i) * 3;
            ctx.beginPath();
            ctx.arc(wiggle, -i * (wormLen/segments), 4, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Worm Face
        const headWiggle = Math.sin((Date.now() / 100) + p.wigglePhase) * 3;
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(headWiggle - 2, 0, 1.5, 0, Math.PI*2);
        ctx.arc(headWiggle + 2, 0, 1.5, 0, Math.PI*2);
        ctx.fill();
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(headWiggle - 2, 0, 0.5, 0, Math.PI*2);
        ctx.arc(headWiggle + 2, 0, 0.5, 0, Math.PI*2);
        ctx.fill();
      }
      ctx.restore();
    });
  };

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!gameActiveRef.current) return;
    if (!canvasRef.current) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    
    // Smooth Lerp for player position
    playerPosRef.current.x = x;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!gameActiveRef.current) return;
    if (!canvasRef.current) return;
    
    // Prevent scrolling
    // e.preventDefault(); // Warning: Passive event listener issue usually handled via CSS touch-action
    
    const rect = canvasRef.current.getBoundingClientRect();
    const touch = e.touches[0];
    const x = touch.clientX - rect.left;
    playerPosRef.current.x = x;
  }, []);

  useEffect(() => {
    // Reset game state
    scoreRef.current = 0;
    particlesRef.current = [];
    vinesRef.current = [];
    playerPosRef.current = { x: window.innerWidth / 2, y: 0 };
    livesRef.current = 3;
    lastThoughtScoreRef.current = 0;
    
    const loop = () => {
      if (canvasRef.current) {
        const { width, height } = canvasRef.current;
        update(width, height);
        draw(canvasRef.current.getContext('2d')!, width, height);
      }
      requestRef.current = requestAnimationFrame(loop);
    };
    requestRef.current = requestAnimationFrame(loop);

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [triggerReset, plantType]); // Re-run when reset triggered or plant type changes

  // Handle resize
  useEffect(() => {
      const handleResize = () => {
          if (canvasRef.current) {
              canvasRef.current.width = window.innerWidth;
              canvasRef.current.height = window.innerHeight;
          }
      };
      window.addEventListener('resize', handleResize);
      handleResize();
      return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={handlePointerMove}
      onTouchMove={handleTouchMove}
      className="absolute top-0 left-0 w-full h-full touch-none cursor-none"
    />
  );
};
