import React from 'react';

interface ColorSelectorProps {
    selectedColor: string;
    onSelect: (color: string) => void;
}

const colors = [
    '#0891b2', // cyan-600
    '#0d9488', // teal-600
    '#4338ca', // indigo-700
    '#3b82f6', // blue-500
    '#475569', // slate-600
    '#64748b', // slate-500
];

export const ColorSelector: React.FC<ColorSelectorProps> = ({ selectedColor, onSelect }) => {
    return (
        <div className="flex flex-wrap gap-2 mt-1">
            {colors.map(color => (
                <button
                    key={color}
                    onClick={() => onSelect(color)}
                    className={`w-8 h-8 rounded-full transition-transform duration-150 transform hover:scale-110 ${selectedColor.toLowerCase() === color ? 'ring-2 ring-offset-2 ring-offset-slate-800 ring-cyan-400' : ''}`}
                    style={{ backgroundColor: color }}
                    title={`Set color to ${color}`}
                />
            ))}
        </div>
    );
};