import React from 'react';
import { UndoIcon, RedoIcon } from './icons';

interface UndoRedoControlsProps {
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export const UndoRedoControls: React.FC<UndoRedoControlsProps> = ({ onUndo, onRedo, canUndo, canRedo }) => {
  return (
    <div className="absolute top-4 right-40 z-20 flex space-x-2">
      <button
        onClick={onUndo}
        disabled={!canUndo}
        className="px-3 py-2 bg-slate-700 text-white font-semibold rounded-md hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors duration-200 flex items-center space-x-2 shadow-lg"
        title="Undo (Ctrl+Z)"
      >
        <UndoIcon />
      </button>
      <button
        onClick={onRedo}
        disabled={!canRedo}
        className="px-3 py-2 bg-slate-700 text-white font-semibold rounded-md hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors duration-200 flex items-center space-x-2 shadow-lg"
        title="Redo (Ctrl+Y)"
      >
        <RedoIcon />
      </button>
    </div>
  );
};