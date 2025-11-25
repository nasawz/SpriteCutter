import React, { useRef, useState, useEffect } from 'react';
import { GridConfig } from '../types';

interface GridOverlayProps {
  config: GridConfig;
  onUpdateLines: (type: 'vertical' | 'horizontal', index: number, newValue: number) => void;
}

export const GridOverlay: React.FC<GridOverlayProps> = ({ config, onUpdateLines }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<{ type: 'vertical' | 'horizontal', index: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent, type: 'vertical' | 'horizontal', index: number) => {
    e.preventDefault();
    e.stopPropagation(); // Prevent drag initiating on image
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragging({ type, index });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    let percent = 0;

    if (dragging.type === 'vertical') {
      const x = e.clientX - rect.left;
      percent = (x / rect.width) * 100;
    } else {
      const y = e.clientY - rect.top;
      percent = (y / rect.height) * 100;
    }

    // Clamp between 0 and 100
    percent = Math.max(0, Math.min(100, percent));
    
    onUpdateLines(dragging.type, dragging.index, percent);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragging) {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      setDragging(null);
    }
  };

  return (
    <div 
      ref={containerRef}
      className="absolute inset-0 select-none touch-none"
    >
      {/* Outer Border */}
      <div className="absolute inset-0 border-2 border-indigo-500 pointer-events-none shadow-[0_0_15px_rgba(99,102,241,0.3)]" />

      {/* Vertical Lines */}
      {config.verticalLines.map((pos, i) => (
        <div
          key={`v-${i}`}
          className="absolute top-0 bottom-0 w-4 -ml-2 group cursor-col-resize flex justify-center z-10 hover:z-20"
          style={{ left: `${pos}%` }}
          onPointerDown={(e) => handlePointerDown(e, 'vertical', i)}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          {/* Visual Line */}
          <div className={`h-full w-[1px] bg-indigo-400 group-hover:bg-white group-hover:w-[2px] transition-all shadow-[0_0_2px_rgba(0,0,0,0.5)] ${dragging?.type === 'vertical' && dragging.index === i ? 'bg-white w-[2px]' : ''}`} />
          {/* Handle knob (optional, good for touch) */}
          <div className={`absolute top-1/2 -mt-3 w-6 h-6 rounded-full bg-indigo-600/50 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm border border-white/50 flex items-center justify-center ${dragging?.type === 'vertical' && dragging.index === i ? 'opacity-100' : ''}`}>
             <div className="w-1 h-3 border-l border-r border-white/80" />
          </div>
        </div>
      ))}

      {/* Horizontal Lines */}
      {config.horizontalLines.map((pos, i) => (
        <div
          key={`h-${i}`}
          className="absolute left-0 right-0 h-4 -mt-2 group cursor-row-resize flex flex-col justify-center z-10 hover:z-20"
          style={{ top: `${pos}%` }}
          onPointerDown={(e) => handlePointerDown(e, 'horizontal', i)}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          {/* Visual Line */}
          <div className={`w-full h-[1px] bg-indigo-400 group-hover:bg-white group-hover:h-[2px] transition-all shadow-[0_0_2px_rgba(0,0,0,0.5)] ${dragging?.type === 'horizontal' && dragging.index === i ? 'bg-white h-[2px]' : ''}`} />
          {/* Handle knob */}
          <div className={`absolute left-1/2 -ml-3 w-6 h-6 rounded-full bg-indigo-600/50 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm border border-white/50 flex items-center justify-center ${dragging?.type === 'horizontal' && dragging.index === i ? 'opacity-100' : ''}`}>
             <div className="h-1 w-3 border-t border-b border-white/80" />
          </div>
        </div>
      ))}
    </div>
  );
};