import React from 'react';
import type { FlowchartData, Node, Edge, PortSide } from '../types';
import { NODE_WIDTH, NODE_HEIGHT, GRID_GAP_X, GRID_GAP_Y } from '../constants';

// Simplified port offset logic for preview
const getPortOffset = (port: PortSide, node: Node): { x: number, y: number } => {
    const width = node.width ?? NODE_WIDTH;
    const height = node.height ?? NODE_HEIGHT;
    switch (port) {
        case 'top': return { x: width / 2, y: 0 };
        case 'right': return { x: width, y: height / 2 };
        case 'bottom': return { x: width / 2, y: height };
        case 'left': return { x: 0, y: height / 2 };
        default: return { x: 0, y: 0 };
    }
};

interface FlowchartPreviewProps {
  data: FlowchartData;
}

const FlowchartPreview: React.FC<FlowchartPreviewProps> = ({ data }) => {
  const { nodes, edges } = data;

  if (!nodes || nodes.length === 0) {
    return <div className="w-full h-full bg-slate-800 rounded flex items-center justify-center text-slate-500">No data</div>;
  }
  
  let maxX = 0;
  let maxY = 0;
  const nodeMap = new Map<string, Node>();
  nodes.forEach(node => {
    const nodeWidth = node.width ?? NODE_WIDTH;
    const nodeHeight = node.height ?? NODE_HEIGHT;
    const nodeRight = (node.pixelX ?? 0) + nodeWidth;
    const nodeBottom = (node.pixelY ?? 0) + nodeHeight;
    if (nodeRight > maxX) maxX = nodeRight;
    if (nodeBottom > maxY) maxY = nodeBottom;
    nodeMap.set(node.id, node);
  });
  
  const width = maxX + GRID_GAP_X;
  const height = maxY + GRID_GAP_Y;

  const renderPreviewShape = (node: Node) => {
    const nodeWidth = node.width ?? NODE_WIDTH;
    const nodeHeight = node.height ?? NODE_HEIGHT;
    const commonProps = {
        x: node.pixelX ?? 0,
        y: node.pixelY ?? 0,
        width: nodeWidth,
        height: nodeHeight,
        fill: node.color,
        stroke: '#475569',
        strokeWidth: 2,
    };
    switch (node.shape) {
        case 'oval':
            return <ellipse cx={(node.pixelX ?? 0) + nodeWidth / 2} cy={(node.pixelY ?? 0) + nodeHeight / 2} rx={nodeWidth / 2} ry={nodeHeight / 2} {...commonProps} />;
        case 'diamond':
            const points = `${(node.pixelX ?? 0) + nodeWidth / 2},${node.pixelY ?? 0} ${(node.pixelX ?? 0) + nodeWidth},${(node.pixelY ?? 0) + nodeHeight / 2} ${(node.pixelX ?? 0) + nodeWidth / 2},${(node.pixelY ?? 0) + nodeHeight} ${node.pixelX ?? 0},${(node.pixelY ?? 0) + nodeHeight / 2}`;
            return <polygon points={points} {...commonProps} />;
        case 'rectangle':
        default:
            return <rect rx="8" ry="8" {...commonProps} />;
    }
  };
  
  return (
    <svg viewBox={`-10 -10 ${width} ${height}`} className="w-full h-full bg-slate-900/50 rounded-md">
      <defs>
        <marker id="preview-arrowhead" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="8" markerHeight="8" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
        </marker>
      </defs>
      {edges.map(edge => {
        const fromNode = nodeMap.get(edge.from);
        const toNode = nodeMap.get(edge.to);
        if (!fromNode || !toNode) return null;

        const startOffset = getPortOffset(edge.fromPort, fromNode);
        const endOffset = getPortOffset(edge.toPort, toNode);

        const startPoint = { x: (fromNode.pixelX ?? 0) + startOffset.x, y: (fromNode.pixelY ?? 0) + startOffset.y };
        const endPoint = { x: (toNode.pixelX ?? 0) + endOffset.x, y: (toNode.pixelY ?? 0) + endOffset.y };
        
        const midX = (startPoint.x + endPoint.x) / 2;
        const midY = (startPoint.y + endPoint.y) / 2;
        
        let pathData = `M ${startPoint.x} ${startPoint.y} `;
        if (edge.fromPort === 'top' || edge.fromPort === 'bottom') {
            pathData += `L ${startPoint.x} ${midY} L ${endPoint.x} ${midY} `;
        } else {
            pathData += `L ${midX} ${startPoint.y} L ${midX} ${endPoint.y} `;
        }
        pathData += `L ${endPoint.x} ${endPoint.y}`;

        return <path key={edge.id} d={pathData} stroke="#64748b" strokeWidth="2" fill="none" markerEnd="url(#preview-arrowhead)" />;
      })}
      {nodes.map(node => (
        <g key={node.id}>
            {renderPreviewShape(node)}
            <text x={(node.pixelX ?? 0) + (node.width ?? NODE_WIDTH) / 2} y={(node.pixelY ?? 0) + (node.height ?? NODE_HEIGHT) / 2} textAnchor="middle" dy=".3em" fill="white" fontSize="14px" fontWeight="500" style={{ fontFamily: 'sans-serif' }}>
                {node.text.length > 12 ? node.text.substring(0, 11) + '…' : node.text}
            </text>
        </g>
      ))}
    </svg>
  );
};


interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: FlowchartData[];
  onRestore: (version: FlowchartData) => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({ isOpen, onClose, history, onRestore }) => {
  if (!isOpen) return null;

  return (
    <div 
        className="fixed inset-0 bg-slate-900/80 flex items-center justify-center z-50 backdrop-blur-sm animate-fade-in-fast"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-modal-title"
    >
      <div 
        className="bg-slate-800 rounded-lg shadow-2xl p-6 w-full max-w-5xl max-h-[90vh] flex flex-col border border-slate-700"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4 pb-4 border-b border-slate-700">
          <h2 id="history-modal-title" className="text-2xl font-bold text-cyan-400">Previous Versions</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-3xl leading-none" aria-label="Close modal">&times;</button>
        </div>
        {history.length === 0 ? (
          <p className="text-slate-500 text-center py-10">No previous versions saved yet.</p>
        ) : (
          <div className="overflow-y-auto pr-2">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {history.map((version, index) => (
                <div key={index} className="bg-slate-700/50 p-3 rounded-lg flex flex-col space-y-3 shadow-md">
                  <h3 className="font-semibold text-slate-300">Version {history.length - index} <span className="text-xs text-slate-400">(Most Recent)</span></h3>
                  <div className="aspect-video w-full border border-slate-600 rounded-md overflow-hidden">
                    <FlowchartPreview data={version} />
                  </div>
                  <button
                    onClick={() => onRestore(version)}
                    className="w-full py-2 px-4 bg-cyan-600 text-white font-bold rounded-md hover:bg-cyan-500 transition-colors duration-200"
                  >
                    Restore This Version
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};