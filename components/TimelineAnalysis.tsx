import React from 'react';
import { ProjectIcon } from './icons';
import type { TimelineAnalysisData } from '../types';

interface TimelineAnalysisProps {
  analysis: TimelineAnalysisData | null;
  isLoading: boolean;
  hasFlowchart: boolean;
  error: string | null;
  onAnalyze: () => void;
}

const TimelineBar: React.FC<{ analysis: TimelineAnalysisData }> = ({ analysis }) => {
    let lastPct = 0;
    const colors = ['bg-cyan-500', 'bg-cyan-600', 'bg-cyan-700', 'bg-cyan-800', 'bg-cyan-900'];
    
    return (
        <div className="w-full bg-slate-700 rounded-full h-4 flex overflow-hidden shadow-inner">
            {analysis.map((phase, index) => {
                const width = phase.completionPercentage - lastPct;
                lastPct = phase.completionPercentage;
                const colorClass = colors[index % colors.length];
                
                return (
                    <div 
                        key={index} 
                        className={`${colorClass} h-4 transition-all duration-500`} 
                        style={{ width: `${width}%` }}
                        title={`${phase.phaseName} (~${width.toFixed(0)}% of project)`}
                    ></div>
                );
            })}
        </div>
    );
};


export const TimelineAnalysis: React.FC<TimelineAnalysisProps> = ({ analysis, isLoading, hasFlowchart, error, onAnalyze }) => {
  return (
    <aside className="w-80 bg-slate-900/70 backdrop-blur-sm border-l border-slate-800 p-6 flex-col space-y-4 overflow-y-auto h-full shadow-2xl hidden lg:flex">
      <div>
        <h2 className="text-xl font-bold text-cyan-400 flex items-center">
          <ProjectIcon />
          <span className="ml-2">Project Timeline Analysis</span>
        </h2>
      </div>
      
      <div className="flex-grow pt-4 border-t border-slate-700 min-h-0">
        {!hasFlowchart ? (
          <div className="text-center text-slate-500 mt-10 px-4">
            <p>Generate a flowchart to get an estimated project timeline.</p>
          </div>
        ) : isLoading ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400">
            <div className="w-12 h-12 border-4 border-dashed rounded-full animate-spin border-cyan-500"></div>
            <p className="mt-4 font-semibold">Analyzing complexity...</p>
          </div>
        ) : error ? (
           <div className="text-center text-red-300 bg-red-500/10 rounded-lg p-4 mt-10 border border-red-500/20">
            <p className="font-semibold">Analysis Failed</p>
            <p className="text-sm">{error}</p>
            <button
                onClick={onAnalyze}
                className="mt-4 w-full py-2 px-4 bg-cyan-600 text-white font-bold rounded-md hover:bg-cyan-500 transition-colors duration-200"
            >
                Try Again
            </button>
          </div>
        ) : analysis && analysis.length > 0 ? (
          <div className="space-y-6">
            <TimelineBar analysis={analysis} />
            <div className="mt-6 space-y-6">
              {analysis.map((phase, index) => (
                <div key={index} className="relative pl-6">
                  {/* Vertical line connector */}
                  <div className="absolute left-[5px] top-1 w-0.5 h-full bg-slate-700"></div>
                  {/* Circle for phase */}
                  <div className="absolute left-0 top-1 w-3 h-3 bg-cyan-500 rounded-full border-2 border-slate-800 z-10"></div>
                  
                  <div className="flex justify-between items-baseline">
                    <h4 className="font-semibold text-cyan-300">{phase.phaseName}</h4>
                    <span className="text-sm font-medium text-slate-400 whitespace-nowrap">{phase.durationMinWeeks}-{phase.durationMaxWeeks} Weeks</span>
                  </div>
                  <p className="text-slate-400 text-sm mt-2 mb-4">{phase.description}</p>
                  
                   {/* NEW PROGRESS BAR SECTION */}
                  <div className="w-full group" title={`Cumulative progress: ${phase.completionPercentage}%`}>
                     <div className="flex justify-between mb-1">
                        <span className="text-xs font-medium text-cyan-400">Completion</span>
                        <span className="text-sm font-bold text-slate-300">{phase.completionPercentage}%</span>
                     </div>
                     <div className="w-full bg-slate-700 rounded-full h-2.5 shadow-inner">
                        <div 
                           className="bg-gradient-to-r from-cyan-500 to-teal-500 h-2.5 rounded-full transition-all duration-500 ease-out" 
                           style={{ width: `${phase.completionPercentage}%` }}
                        ></div>
                     </div>
                  </div>

                </div>
              ))}
            </div>
          </div>
        ) : (
           <div className="text-center text-slate-400 mt-10 px-4 space-y-4">
             <p>Get an estimated project timeline based on your flowchart's complexity.</p>
             <button
                 onClick={onAnalyze}
                 disabled={isLoading}
                 className="w-full py-2 px-4 bg-cyan-600 text-white font-bold rounded-md hover:bg-cyan-500 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors duration-200"
             >
                 Analyze Project Timeline
             </button>
           </div>
        )}
      </div>
    </aside>
  );
};