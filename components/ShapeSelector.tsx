import React from 'react';
import type { Shape } from '../types';
import { RectangleIcon, OvalIcon, DiamondIcon } from './icons';

interface ShapeSelectorProps {
  selectedShape: Shape;
  onSelect: (shape: Shape) => void;
}

const shapeOptions: { name: Shape; icon: React.ReactNode }[] = [
  { name: 'rectangle', icon: <RectangleIcon /> },
  { name: 'oval', icon: <OvalIcon /> },
  { name: 'diamond', icon: <DiamondIcon /> },
];

export const ShapeSelector: React.FC<ShapeSelectorProps> = ({ selectedShape, onSelect }) => {
  return (
    <div className="flex space-x-2 mt-1">
      {shapeOptions.map(({ name, icon }) => (
        <button
          key={name}
          onClick={() => onSelect(name)}
          className={`flex-1 flex items-center justify-center p-2 rounded-md transition-colors duration-200 ${
            selectedShape === name
              ? 'bg-cyan-600 text-white'
              : 'bg-slate-700 hover:bg-slate-600 text-slate-300'
          }`}
          title={`Set shape to ${name}`}
        >
          {icon}
        </button>
      ))}
    </div>
  );
};