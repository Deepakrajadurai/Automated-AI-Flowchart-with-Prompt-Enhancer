import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { FlowchartData, Node, Edge, Orientation, Complexity, TimelineAnalysisData, LayoutPreset } from './types';
import { Sidebar } from './components/Sidebar';
import { Flowchart } from './components/Flowchart';
import { Loader } from './components/Loader';
import { ExportControls } from './components/ExportControls';
import { HistoryModal } from './components/HistoryModal';
import { UndoRedoControls } from './components/UndoRedoControls';
import { TimelineAnalysis } from './components/TimelineAnalysis';
import { generateFlowchartData, generateEnhancedPrompt, relayoutFlowchartData, generateTimelineAnalysis } from './services/geminiService';
import { useHistoryState } from './useHistoryState';
import { NODE_WIDTH, NODE_HEIGHT, GRID_GAP_X, GRID_GAP_Y, LAYOUT_DIMENSIONS } from './constants';
import { FlowchartIcon } from './components/icons';

/**
 * Normalizes the coordinate system of the flowchart data.
 * This function takes the potentially sparse coordinates from the AI
 * and remaps them to a compact, 0-indexed grid.
 * @param data The raw flowchart data from the AI.
 * @returns Flowchart data with normalized node coordinates.
 */
const normalizeFlowchartData = (data: FlowchartData): FlowchartData => {
  if (!data || !data.nodes || data.nodes.length === 0) {
    return data;
  }

  // Get unique, sorted x and y coordinates from the AI's output
  const uniqueX = [...new Set(data.nodes.map(n => n.x))].sort((a, b) => a - b);
  const uniqueY = [...new Set(data.nodes.map(n => n.y))].sort((a, b) => a - b);

  // Create a mapping from the original coordinate to a new, compact, 0-indexed coordinate
  const xMap = new Map(uniqueX.map((val, index) => [val, index]));
  const yMap = new Map(uniqueY.map((val, index) => [val, index]));

  // Apply the new coordinates to each node
  const normalizedNodes = data.nodes.map(node => ({
    ...node,
    x: xMap.get(node.x) ?? 0, // Fallback to 0 if undefined
    y: yMap.get(node.y) ?? 0,
  }));

  return { ...data, nodes: normalizedNodes };
};


/**
 * Converts flowchart data into a structured text format by concatenating the
 * content of each node in a logical, breadth-first order.
 * @param data The flowchart data to convert.
 * @returns A string representation of the flowchart's content.
 */
const convertFlowchartToText = (data: FlowchartData): string => {
  if (!data || !data.nodes || data.nodes.length === 0) {
    return "No flowchart data available.";
  }

  const { nodes, edges } = data;
  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  const edgesFrom = new Map<string, Edge[]>();
  edges.forEach(edge => {
    if (!edgesFrom.has(edge.from)) {
      edgesFrom.set(edge.from, []);
    }
    edgesFrom.get(edge.from)!.push(edge);
  });
  const edgesTo = new Set(edges.map(e => e.to));

  // Find start node
  let startNode = nodes.find(n => n.shape === 'oval' && n.text.toLowerCase().includes('start'));
  if (!startNode) {
    startNode = nodes.find(n => !edgesTo.has(n.id));
  }
  if (!startNode && nodes.length > 0) {
      startNode = nodes[0];
  }
  
  if (!startNode) {
    return "Could not determine a start node for the flowchart.";
  }

  const output: string[] = [];
  const queue: string[] = [startNode.id];
  const queued = new Set<string>([startNode.id]);

  while(queue.length > 0) {
      const nodeId = queue.shift()!;
      const node = nodeMap.get(nodeId);
      if(!node) continue;

      output.push(node.text);

      const outgoingEdges = edgesFrom.get(nodeId) || [];
      // Sort edges for consistency, especially from diamonds (e.g., 'Yes' before 'No')
      outgoingEdges.sort((a, b) => {
        const aLabel = (a.label || '').toLowerCase();
        const bLabel = (b.label || '').toLowerCase();
        if (aLabel.includes('yes') && bLabel.includes('no')) return -1;
        if (aLabel.includes('no') && bLabel.includes('yes')) return 1;
        return aLabel.localeCompare(bLabel);
      });
      
      for (const edge of outgoingEdges) {
          if (!queued.has(edge.to)) {
              queued.add(edge.to);
              queue.push(edge.to);
          }
      }
  }

  return output.join('\n\n---\n\n');
};

const App: React.FC = () => {
  const [userInput, setUserInput] = useState<string>('A user logs in. If the login is successful, they are shown the dashboard. If it fails, they are shown an error message and can try again.');
  const [promptKeywords, setPromptKeywords] = useState<string>('');
  const [orientation, setOrientation] = useState<Orientation>('vertical');
  const [complexity, setComplexity] = useState<Complexity>('standard');
  const [layout, setLayout] = useState<LayoutPreset>('auto');
  const { 
    state: flowchartData, 
    setState: setFlowchartData, 
    resetState: resetFlowchartData, 
    undo, 
    redo, 
    canUndo, 
    canRedo 
  } = useHistoryState(null);
  const [flowchartHistory, setFlowchartHistory] = useState<FlowchartData[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isEnhancing, setIsEnhancing] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [timelineAnalysis, setTimelineAnalysis] = useState<TimelineAnalysisData | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState<boolean>(false);
  const svgRef = useRef<SVGSVGElement>(null);
  
  const analyzeTimeline = useCallback(async (data: FlowchartData) => {
    setIsAnalyzing(true);
    setTimelineAnalysis(null);
    setAnalysisError(null);
    try {
        const analysis = await generateTimelineAnalysis(data);
        setTimelineAnalysis(analysis);
    } catch (e) {
        console.error("Timeline analysis failed:", e);
        const errorMessage = e instanceof Error ? e.message : "The AI model may be unavailable.";
        setAnalysisError(`Could not generate timeline analysis. ${errorMessage}`);
    } finally {
        setIsAnalyzing(false);
    }
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!userInput) {
      setError('Please enter a description for the flowchart.');
      return;
    }
    
    // Save the current flowchart to history before generating a new one
    if (flowchartData) {
        setFlowchartHistory(prev => [flowchartData, ...prev].slice(0, 5));
    }

    setIsLoading(true);
    setError(null);
    resetFlowchartData(null); // Clear the canvas and history
    setTimelineAnalysis(null); // Clear previous analysis
    setAnalysisError(null);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);

    try {
      const data = await generateFlowchartData(userInput, orientation, complexity);
      const normalizedData = normalizeFlowchartData(data as FlowchartData);
      
      // Initialize pixel coordinates and size based on the normalized grid
      const nodesWithPixels = normalizedData.nodes.map(node => ({
        ...node,
        pixelX: node.x * (NODE_WIDTH + GRID_GAP_X) + GRID_GAP_X,
        pixelY: node.y * (NODE_HEIGHT + GRID_GAP_Y) + GRID_GAP_Y,
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
      }));
      
      const newFlowchartData = { ...normalizedData, nodes: nodesWithPixels };
      resetFlowchartData(newFlowchartData);

    } catch (e) {
      console.error(e);
      setError('Failed to generate flowchart. The AI model might be unavailable or the response was invalid.');
    } finally {
      setIsLoading(false);
    }
  }, [userInput, orientation, complexity, flowchartData, resetFlowchartData]);

  const handleOrientationChange = useCallback(async (newOrientation: Orientation) => {
    // Always update the selected orientation in the UI
    setOrientation(newOrientation);

    // If there's no flowchart to re-layout, we're done.
    if (!flowchartData) {
      return;
    }
    
    // Add current state to version history before changing it
    setFlowchartHistory(prev => [flowchartData, ...prev].slice(0, 5));

    setIsLoading(true);
    setError(null);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setTimelineAnalysis(null);
    setAnalysisError(null);

    try {
      const data = await relayoutFlowchartData(flowchartData, newOrientation);
      const normalizedData = normalizeFlowchartData(data as FlowchartData);

      // Preserve existing node properties (text, color, size) to prevent AI from overwriting customizations.
      const nodePropsMap = new Map(flowchartData.nodes.map(n => [n.id, { text: n.text, shape: n.shape, color: n.color, width: n.width, height: n.height }]));
      
      const nodesWithPixelsAndOldProps = normalizedData.nodes.map(node => {
        const oldProps = nodePropsMap.get(node.id);
        if (!oldProps) {
           return {
                ...node,
                pixelX: node.x * (NODE_WIDTH + GRID_GAP_X) + GRID_GAP_X,
                pixelY: node.y * (NODE_HEIGHT + GRID_GAP_Y) + GRID_GAP_Y,
                width: NODE_WIDTH,
                height: NODE_HEIGHT,
            };
        }
        return {
          ...node,     // New x, y from AI
          ...oldProps,  // Original text, shape, color, width, height
          pixelX: node.x * (NODE_WIDTH + GRID_GAP_X) + GRID_GAP_X,
          pixelY: node.y * (NODE_HEIGHT + GRID_GAP_Y) + GRID_GAP_Y,
        };
      });
      
      // Ensure the AI didn't add or remove nodes
      if (nodesWithPixelsAndOldProps.length !== flowchartData.nodes.length) {
        console.error("AI modified the node set during relayout. Reverting.");
        throw new Error("AI returned a different number of nodes than expected.");
      }
      
      const newFlowchartData = { ...normalizedData, nodes: nodesWithPixelsAndOldProps };
      setFlowchartData(newFlowchartData);

    } catch (e) {
      console.error(e);
      setError('Failed to re-layout flowchart. The AI model might be unavailable or the response was invalid.');
      // NOTE: We don't need to revert state here. Because setFlowchartData was not called on error,
      // the undo stack remains correct. The user will see the error and still be on the previous state.
    } finally {
      setIsLoading(false);
    }
  }, [flowchartData, setFlowchartData]);

  const handleEnhancePrompt = useCallback(async () => {
    if (!promptKeywords) return;
    
    setIsEnhancing(true);
    setError(null);
    try {
        const enhancedPrompt = await generateEnhancedPrompt(promptKeywords);
        setUserInput(enhancedPrompt);
        setPromptKeywords(''); // Clear the keywords input
    } catch(e) {
        console.error(e);
        const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
        setError(`Failed to enhance prompt. ${errorMessage}`);
    } finally {
        setIsEnhancing(false);
    }
  }, [promptKeywords]);

  const handleNodeUpdate = (updatedNode: Partial<Node>) => {
    if (!selectedNodeId || !flowchartData) return;

    const newNodes = flowchartData.nodes.map(node =>
      node.id === selectedNodeId ? { ...node, ...updatedNode } : node
    );
    setFlowchartData({ ...flowchartData, nodes: newNodes });
  };
  
  const handleNodePositionUpdate = useCallback((nodeId: string, newPosition: { x: number; y: number }) => {
    if (!flowchartData) return;
    const newNodes = flowchartData.nodes.map(node =>
      node.id === nodeId ? { ...node, pixelX: newPosition.x, pixelY: newPosition.y } : node
    );
    setFlowchartData({ ...flowchartData, nodes: newNodes }, { commit: false });
  }, [flowchartData, setFlowchartData]);

  const handleNodeResize = useCallback((nodeId: string, newGeometry: { x: number, y: number, width: number, height: number }) => {
    if (!flowchartData) return;
    const newNodes = flowchartData.nodes.map(node =>
      node.id === nodeId ? { 
          ...node, 
          pixelX: newGeometry.x, 
          pixelY: newGeometry.y, 
          width: newGeometry.width, 
          height: newGeometry.height 
      } : node
    );
    setFlowchartData({ ...flowchartData, nodes: newNodes }, { commit: false });
  }, [flowchartData, setFlowchartData]);

  const handleInteractionEnd = useCallback(() => {
    if (flowchartData) {
      const finalData = JSON.parse(JSON.stringify(flowchartData));
      setFlowchartData(finalData, { commit: true });
    }
  }, [flowchartData, setFlowchartData]);

  const handleEdgeUpdate = (edgeId: string, updatedEdge: Partial<Edge>) => {
    if (!flowchartData) return;
    const newEdges = flowchartData.edges.map(edge =>
      edge.id === edgeId ? { ...edge, ...updatedEdge } : edge
    );
    setFlowchartData({ ...flowchartData, edges: newEdges });
  };
  
  const handleEdgeDelete = useCallback((edgeId: string) => {
    if (!flowchartData) return;
    const newEdges = flowchartData.edges.filter(edge => edge.id !== edgeId);
    setFlowchartData({ ...flowchartData, edges: newEdges });
    setSelectedEdgeId(null);
  }, [flowchartData, setFlowchartData]);

  const handleEdgeAdd = (newEdge: Omit<Edge, 'id'>) => {
    if (!flowchartData) return;
    const edgeWithId: Edge = {
      ...newEdge,
      id: `edge-${Date.now()}-${Math.random()}`
    };
    const newEdges = [...flowchartData.edges, edgeWithId];
    setFlowchartData({ ...flowchartData, edges: newEdges });
  };

  const handleSelectNode = (nodeId: string | null) => {
    setSelectedNodeId(nodeId);
    setSelectedEdgeId(null); // Deselect any edge when a node is selected
  };
  
  const handleSelectEdge = (edgeId: string | null) => {
    setSelectedEdgeId(edgeId);
    setSelectedNodeId(null); // Deselect any node when an edge is selected
  };

  // Keyboard listener for undo, redo, and deleting elements
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const isUndo = (isMac ? e.metaKey : e.ctrlKey) && e.key === 'z' && !e.shiftKey;
      const isRedo = (isMac ? e.metaKey : e.ctrlKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'));
      
      // Prevent browser default shortcuts
      if (isUndo || isRedo) {
        e.preventDefault();
      }
      
      if (isUndo) {
        undo();
        return;
      }
      if (isRedo) {
        redo();
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedEdgeId) {
        handleEdgeDelete(selectedEdgeId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    }
  }, [selectedEdgeId, undo, redo, handleEdgeDelete]);
  
  const triggerDownload = (href: string, filename: string) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (href.startsWith('blob:')) {
      URL.revokeObjectURL(href);
    }
  };

  const handleExport = async (format: 'png' | 'jpeg' | 'svg' | 'text') => {
    if (format === 'text') {
        if (!flowchartData) {
            alert("No flowchart data to copy.");
            return;
        }
        const textRepresentation = convertFlowchartToText(flowchartData);
        try {
            await navigator.clipboard.writeText(textRepresentation);
            alert('Flowchart copied to clipboard as text!');
        } catch (err) {
            console.error('Failed to copy text: ', err);
            alert('Failed to copy flowchart to clipboard.');
        }
        return;
    }
    
    if (!svgRef.current) {
        console.error("SVG element reference not found for export.");
        return;
    }

    const layoutDims = layout !== 'auto' ? LAYOUT_DIMENSIONS[layout] : null;
    const svgNode = svgRef.current;
    
    const width = layoutDims ? layoutDims.width : parseInt(svgNode.getAttribute('width') || '1024');
    const height = layoutDims ? layoutDims.height : parseInt(svgNode.getAttribute('height') || '768');

    // Create a clone to modify for export, ensuring original SVG is untouched
    const clonedSvgNode = svgNode.cloneNode(true) as SVGSVGElement;
    
    // Add a background rect to the SVG itself for consistent export backgrounds
    const backgroundRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    backgroundRect.setAttribute('width', '100%');
    backgroundRect.setAttribute('height', '100%');
    backgroundRect.setAttribute('fill', '#0f172a'); // slate-900 to match the app body
    clonedSvgNode.insertBefore(backgroundRect, clonedSvgNode.firstChild);

    // When exporting with a specific layout, set the viewBox to crop the image.
    if (layoutDims) {
      clonedSvgNode.setAttribute('viewBox', `0 0 ${width} ${height}`);
      clonedSvgNode.setAttribute('width', width.toString());
      clonedSvgNode.setAttribute('height', height.toString());
    }

    // Embed necessary Tailwind styles for foreignObject content. This is crucial for correct rendering in exported images.
    const styleEl = document.createElement('style');
    styleEl.textContent = `
        /* Base styles from NodeComponent's foreignObject div */
        .w-full { width: 100%; }
        .h-full { height: 100%; }
        .flex { display: flex; }
        .items-center { align-items: center; }
        .justify-center { justify-content: center; }
        .text-center { text-align: center; }
        .text-slate-200 { color: #e2e8f0; }
        .font-medium { font-weight: 500; }
        .text-sm { font-size: 14px; }
        .p-2 { padding: 8px; }
        .break-words { overflow-wrap: break-word; }
        .select-none { user-select: none; }
        .whitespace-pre-wrap { white-space: pre-wrap; }
        
        /* Other potentially used styles (e.g., for connector labels) */
        .font-sans { font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"; }
        .font-semibold { font-weight: 600; }
    `;
    // Add styles to defs block for better SVG compatibility
    const defs = clonedSvgNode.querySelector('defs') || document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.appendChild(styleEl);
    clonedSvgNode.insertBefore(defs, clonedSvgNode.firstChild);

    const svgString = new XMLSerializer().serializeToString(clonedSvgNode);
    const filename = `flowchart-${new Date().toISOString().slice(0, 10)}.${format}`;
    
    if (format === 'svg') {
        const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        triggerDownload(url, filename);
        return;
    }

    // For PNG/JPEG, use canvas
    const canvas = document.createElement('canvas');
    const scaleFactor = 2; // For higher resolution output
    canvas.width = width * scaleFactor;
    canvas.height = height * scaleFactor;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
        console.error("Could not get canvas context.");
        return;
    }

    // The background is now part of the SVG, so we don't need to fill the canvas.

    const img = new Image();
    
    // FIX: Use a data URI to prevent tainting the canvas.
    // By encoding the SVG as a data URI, it's treated as a same-origin resource,
    // avoiding the security error when exporting the canvas.
    const svgDataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString);
    
    img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
        const dataUrl = canvas.toDataURL(mimeType, 0.95);
        triggerDownload(dataUrl, filename);
    };
    
    img.onerror = (err) => {
        console.error("Failed to load SVG into image for canvas conversion.", err);
    };
    
    img.src = svgDataUrl;
  };
  
  const handleRestoreVersion = (versionData: FlowchartData) => {
      if (flowchartData) {
        // Add the current version to history, and remove the one being restored to avoid duplicates
        setFlowchartHistory(prev => [flowchartData, ...prev.filter(h => h !== versionData)].slice(0, 5));
      }
      resetFlowchartData(versionData);
      setIsHistoryModalOpen(false);
  };

  const selectedNode = flowchartData?.nodes.find(node => node.id === selectedNodeId) || null;
  const selectedEdge = flowchartData?.edges.find(edge => edge.id === selectedEdgeId) || null;

  return (
    <div className="flex h-screen font-sans bg-slate-900 text-slate-200 overflow-hidden">
      <Sidebar
        userInput={userInput}
        setUserInput={setUserInput}
        promptKeywords={promptKeywords}
        setPromptKeywords={setPromptKeywords}
        onEnhancePrompt={handleEnhancePrompt}
        isEnhancing={isEnhancing}
        orientation={orientation}
        onOrientationChange={handleOrientationChange}
        complexity={complexity}
        onComplexityChange={setComplexity}
        layout={layout}
        onLayoutChange={setLayout}
        onGenerate={handleGenerate}
        isLoading={isLoading}
        selectedNode={selectedNode}
        onNodeUpdate={handleNodeUpdate}
        selectedEdge={selectedEdge}
        onEdgeUpdate={handleEdgeUpdate}
        onEdgeDelete={handleEdgeDelete}
        historyCount={flowchartHistory.length}
        onShowHistory={() => setIsHistoryModalOpen(true)}
      />
      <main className="flex-1 flex flex-col items-center justify-center p-4 relative overflow-hidden">
        {isLoading && <Loader />}
        {error && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 text-red-300 bg-red-500/20 border border-red-500/30 p-4 rounded-lg z-10 shadow-lg max-w-md text-center">
                <p className="font-semibold">An error occurred</p>
                <p className="text-sm">{error}</p>
            </div>
        )}
        {flowchartData && <ExportControls onExport={handleExport} />}
        {flowchartData && <UndoRedoControls onUndo={undo} onRedo={redo} canUndo={canUndo} canRedo={canRedo} />}
        {!isLoading && !error && flowchartData && (
          <Flowchart
            ref={svgRef}
            data={flowchartData}
            layout={layout}
            selectedNodeId={selectedNodeId}
            selectedEdgeId={selectedEdgeId}
            onNodeClick={handleSelectNode}
            onEdgeClick={handleSelectEdge}
            onNodePositionChange={handleNodePositionUpdate}
            onNodeResize={handleNodeResize}
            onInteractionEnd={handleInteractionEnd}
            onEdgeAdd={handleEdgeAdd}
            onEdgeUpdate={handleEdgeUpdate}
          />
        )}
        {!isLoading && !error && !flowchartData && (
          <div className="text-center text-slate-500 flex flex-col items-center">
            <FlowchartIcon />
            <h2 className="text-2xl font-semibold mt-4 mb-2 text-slate-300">Welcome to the AI Flowchart Generator</h2>
            <p>Describe your process in the sidebar, choose your settings, and let AI visualize your ideas.</p>
          </div>
        )}
        {isHistoryModalOpen && (
            <HistoryModal
                isOpen={isHistoryModalOpen}
                onClose={() => setIsHistoryModalOpen(false)}
                history={flowchartHistory}
                onRestore={handleRestoreVersion}
            />
        )}
      </main>
      <TimelineAnalysis 
        analysis={timelineAnalysis}
        isLoading={isAnalyzing}
        error={analysisError}
        hasFlowchart={!!flowchartData}
        onAnalyze={() => flowchartData && analyzeTimeline(flowchartData)}
      />
    </div>
  );
};

export default App;