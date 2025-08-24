import React from 'react';
import type { Node, Orientation, Shape, Edge, Complexity, LayoutPreset } from '../types';
import { ShapeSelector } from './ShapeSelector';
import { ColorSelector } from './ColorSelector';
import { HistoryIcon, SparkleIcon } from './icons';
import { NODE_WIDTH, NODE_HEIGHT } from '../constants';

interface SidebarProps {
  userInput: string;
  setUserInput: (value: string) => void;
  promptKeywords: string;
  setPromptKeywords: (value: string) => void;
  onEnhancePrompt: () => void;
  isEnhancing: boolean;
  orientation: Orientation;
  onOrientationChange: (value: Orientation) => void;
  complexity: Complexity;
  onComplexityChange: (value: Complexity) => void;
  layout: LayoutPreset;
  onLayoutChange: (value: LayoutPreset) => void;
  onGenerate: () => void;
  isLoading: boolean;
  selectedNode: Node | null;
  onNodeUpdate: (updatedNode: Partial<Node>) => void;
  selectedEdge: Edge | null;
  onEdgeUpdate: (edgeId: string, updatedEdge: Partial<Edge>) => void;
  onEdgeDelete: (edgeId: string) => void;
  historyCount: number;
  onShowHistory: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  userInput,
  setUserInput,
  promptKeywords,
  setPromptKeywords,
  onEnhancePrompt,
  isEnhancing,
  orientation,
  onOrientationChange,
  complexity,
  onComplexityChange,
  layout,
  onLayoutChange,
  onGenerate,
  isLoading,
  selectedNode,
  onNodeUpdate,
  selectedEdge,
  onEdgeUpdate,
  onEdgeDelete,
  historyCount,
  onShowHistory,
}) => {
  return (
    <aside className="w-96 bg-slate-900/70 backdrop-blur-sm border-r border-slate-800 p-6 flex flex-col space-y-6 overflow-y-auto h-full shadow-2xl">
      <div>
        <h1 className="text-2xl font-bold text-cyan-400">AI Flowchart Generator</h1>
        <p className="text-slate-400 text-sm mt-1">Describe your process, and let AI bring it to life.</p>
      </div>

      <div className="flex-grow flex flex-col space-y-6">
        {/* -- INPUT SECTION -- */}
        <div className="space-y-2">
          <label htmlFor="description" className="font-semibold text-slate-300">
            1. Describe your process
          </label>
          <textarea
            id="description"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            className="w-full h-40 p-3 bg-slate-800 border border-slate-700 rounded-md focus:ring-2 focus:ring-cyan-500 focus:outline-none transition duration-200 resize-none placeholder:text-slate-500"
            placeholder="e.g., A user authenticates. If successful, show the dashboard. If not, show an error."
          />
          {/* -- PROMPT DEVELOPER MODULE -- */}
          <div className="mt-4 p-3 bg-slate-800/50 rounded-lg border border-slate-700/80 space-y-2">
            <h3 className="font-semibold text-cyan-400 text-sm flex items-center">
              <SparkleIcon />
              <span className="ml-2">Prompt Developer</span>
            </h3>
            <p className="text-xs text-slate-400">
                Enter keywords and let AI create a detailed prompt for you.
            </p>
            <div className="flex space-x-2">
                <input
                    type="text"
                    value={promptKeywords}
                    onChange={(e) => setPromptKeywords(e.target.value)}
                    className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md focus:ring-2 focus:ring-cyan-500 focus:outline-none transition duration-200 text-sm placeholder:text-slate-500"
                    placeholder="e.g., login, dashboard, error"
                    disabled={isLoading || isEnhancing}
                />
                <button
                    onClick={onEnhancePrompt}
                    disabled={!promptKeywords || isLoading || isEnhancing}
                    className="px-3 py-2 bg-cyan-700 text-white font-semibold rounded-md hover:bg-cyan-600 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors duration-200 flex items-center justify-center shadow-md text-sm"
                    title="Enhance your prompt keywords"
                >
                    {isEnhancing ? (
                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                           <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                           <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    ) : (
                        'Enhance'
                    )}
                </button>
            </div>
          </div>
        </div>


        {/* -- SETTINGS SECTION -- */}
        <div className="space-y-4">
            <div className="space-y-2">
              <label className="font-semibold text-slate-300">2. Choose Orientation</label>
              <div className="flex space-x-2">
                {(['vertical', 'horizontal', 'hybrid'] as Orientation[]).map((o) => (
                  <button
                    key={o}
                    onClick={() => onOrientationChange(o)}
                    className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all duration-200 capitalize ${
                      orientation === o
                        ? 'bg-cyan-600 text-white shadow-md'
                        : 'bg-slate-700 hover:bg-slate-600'
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <label className="font-semibold text-slate-300">3. Detail Level</label>
              <div className="flex space-x-2">
                {(['basic', 'standard', 'professional'] as Complexity[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => onComplexityChange(c)}
                    className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all duration-200 capitalize ${
                      complexity === c
                        ? 'bg-cyan-600 text-white shadow-md'
                        : 'bg-slate-700 hover:bg-slate-600'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <label className="font-semibold text-slate-300">4. Choose Layout</label>
              <div className="grid grid-cols-3 gap-2">
                {(['auto', 'a4-portrait', 'a4-landscape', '16:9-landscape', '4:3-landscape', '1:1-square'] as LayoutPreset[]).map((l) => (
                  <button
                    key={l}
                    onClick={() => onLayoutChange(l)}
                    className={`py-2 px-2 text-center rounded-md text-xs font-medium transition-all duration-200 capitalize ${
                      layout === l
                        ? 'bg-cyan-600 text-white shadow-md'
                        : 'bg-slate-700 hover:bg-slate-600'
                    }`}
                  >
                    {l.replace(/-/g, ' ')}
                  </button>
                ))}
              </div>
            </div>
        </div>
        
        {/* -- ACTION BUTTONS -- */}
        <div className="space-y-3 pt-2">
            <button
              onClick={onGenerate}
              disabled={isLoading || isEnhancing}
              className="w-full py-3 px-4 bg-cyan-600 text-white font-bold rounded-md hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center space-x-2 shadow-lg transform hover:scale-105"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Generating...
                </>
              ) : (
                'Generate Flowchart'
              )}
            </button>
            <button
                onClick={onShowHistory}
                disabled={historyCount === 0 || isLoading || isEnhancing}
                className="w-full py-2 px-4 bg-slate-700 text-white font-semibold rounded-md hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors duration-200 flex items-center justify-center space-x-2"
            >
                <HistoryIcon />
                <span>Previous Versions ({historyCount})</span>
            </button>
        </div>
      </div>
      
      {/* -- CUSTOMIZATION SECTION -- */}
      <div className="border-t border-slate-700 pt-4">
        <h2 className="text-lg font-semibold text-slate-300">5. Customize</h2>
         {selectedNode ? (
          <div className="space-y-4 mt-2">
             <p className="text-sm text-slate-400">Editing Node: <span className="font-bold text-slate-200">{selectedNode.id}</span></p>
             <div>
                 <label htmlFor="node-text" className="text-sm font-medium text-slate-400">Text</label>
                 <input
                    id="node-text"
                    type="text"
                    value={selectedNode.text}
                    onChange={(e) => onNodeUpdate({ text: e.target.value })}
                    className="w-full mt-1 p-2 bg-slate-800 border border-slate-700 rounded-md focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                 />
             </div>
             <div>
                <label className="text-sm font-medium text-slate-400">Shape</label>
                <ShapeSelector 
                    selectedShape={selectedNode.shape} 
                    onSelect={(shape: Shape) => onNodeUpdate({ shape })} 
                />
             </div>
             <div>
                <label className="text-sm font-medium text-slate-400">Color</label>
                <ColorSelector 
                    selectedColor={selectedNode.color}
                    onSelect={(color: string) => onNodeUpdate({ color })}
                />
             </div>
             <div>
                <label className="text-sm font-medium text-slate-400">Size</label>
                <div className="flex space-x-2 mt-1">
                    <div className="flex-1">
                        <label htmlFor="node-width" className="text-xs text-slate-500">Width</label>
                        <input
                            id="node-width"
                            type="number"
                            min="50"
                            value={Math.round(selectedNode.width || NODE_WIDTH)}
                            onChange={(e) => onNodeUpdate({ width: parseInt(e.target.value, 10) || NODE_WIDTH })}
                            className="w-full mt-1 p-2 bg-slate-800 border border-slate-700 rounded-md focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                        />
                    </div>
                    <div className="flex-1">
                        <label htmlFor="node-height" className="text-xs text-slate-500">Height</label>
                        <input
                            id="node-height"
                            type="number"
                            min="30"
                            value={Math.round(selectedNode.height || NODE_HEIGHT)}
                            onChange={(e) => onNodeUpdate({ height: parseInt(e.target.value, 10) || NODE_HEIGHT })}
                            className="w-full mt-1 p-2 bg-slate-800 border border-slate-700 rounded-md focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                        />
                    </div>
                </div>
             </div>
          </div>
        ) : selectedEdge ? (
          <div className="space-y-4 mt-2">
            <p className="text-sm text-slate-400">Editing Connector</p>
            <div>
                 <label htmlFor="edge-label" className="text-sm font-medium text-slate-400">Label</label>
                 <input
                    id="edge-label"
                    type="text"
                    value={selectedEdge.label || ''}
                    onChange={(e) => onEdgeUpdate(selectedEdge.id, { label: e.target.value })}
                    className="w-full mt-1 p-2 bg-slate-800 border border-slate-700 rounded-md focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                 />
            </div>
            <button
                onClick={() => onEdgeDelete(selectedEdge.id)}
                className="w-full py-2 px-4 bg-red-600/80 text-white font-bold rounded-md hover:bg-red-600 transition-colors duration-200"
            >
                Delete Connector
            </button>
          </div>
        ) : (
          <p className="text-slate-500 text-sm mt-2">Select a node or connector to edit its properties.</p>
        )}
      </div>
    </aside>
  );
};