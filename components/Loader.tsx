import React from 'react';

export const Loader: React.FC = () => {
  return (
    <div className="absolute inset-0 bg-slate-900/80 flex flex-col items-center justify-center z-50 backdrop-blur-sm">
      <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-cyan-500"></div>
      <p className="mt-4 text-lg font-semibold text-slate-300">AI is thinking...</p>
      <p className="text-sm text-slate-400">Generating your flowchart.</p>
    </div>
  );
};