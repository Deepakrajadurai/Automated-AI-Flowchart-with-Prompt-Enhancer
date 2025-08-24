import React from 'react';
import type { Node, Edge, PortSide } from '../types';
import { NODE_WIDTH, NODE_HEIGHT, GRID_GAP_X, GRID_GAP_Y } from '../constants';

interface ConnectorProps {
  edge: Edge;
  fromNode: Node;
  toNode: Node;
  isSelected: boolean;
  onClick: () => void;
  onHandleMouseDown: (e: React.MouseEvent, end: 'from' | 'to') => void;
}

const getPortOffset = (port: PortSide, nodeWidth: number, nodeHeight: number): { x: number, y: number } => {
    switch (port) {
        case 'top': return { x: nodeWidth / 2, y: 0 };
        case 'right': return { x: nodeWidth, y: nodeHeight / 2 };
        case 'bottom': return { x: nodeWidth / 2, y: nodeHeight };
        case 'left': return { x: 0, y: nodeHeight / 2 };
        default: return { x: 0, y: 0 };
    }
};

export const ConnectorComponent: React.FC<ConnectorProps> = ({ edge, fromNode, toNode, isSelected, onClick, onHandleMouseDown }) => {
  const { label, fromPort, toPort } = edge;

  const startOffset = getPortOffset(fromPort, fromNode.width ?? NODE_WIDTH, fromNode.height ?? NODE_HEIGHT);
  const endOffset = getPortOffset(toPort, toNode.width ?? NODE_WIDTH, toNode.height ?? NODE_HEIGHT);

  const startPoint = {
    x: (fromNode.pixelX ?? 0) + startOffset.x,
    y: (fromNode.pixelY ?? 0) + startOffset.y
  };
  const endPoint = {
    x: (toNode.pixelX ?? 0) + endOffset.x,
    y: (toNode.pixelY ?? 0) + endOffset.y,
  };

  // --- NEW ORTHOGONAL ROUTING LOGIC ---
  const points = [startPoint];
  const STUB_LENGTH = Math.min(GRID_GAP_X, GRID_GAP_Y) / 2;

  const p1 = { ...startPoint };
  switch (fromPort) {
      case 'top':    p1.y -= STUB_LENGTH; break;
      case 'bottom': p1.y += STUB_LENGTH; break;
      case 'left':   p1.x -= STUB_LENGTH; break;
      case 'right':  p1.x += STUB_LENGTH; break;
  }

  const p2 = { ...endPoint };
  switch (toPort) {
      case 'top':    p2.y -= STUB_LENGTH; break;
      case 'bottom': p2.y += STUB_LENGTH; break;
      case 'left':   p2.x -= STUB_LENGTH; break;
      case 'right':  p2.x += STUB_LENGTH; break;
  }
  
  points.push(p1);

  if (fromPort === 'top' || fromPort === 'bottom') {
    const corner = { x: p2.x, y: p1.y };
    points.push(corner);
  } else { 
    const corner = { x: p1.x, y: p2.y };
    points.push(corner);
  }
  
  points.push(p2);
  points.push(endPoint);

  const pathData = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  
  const segment1Length = Math.abs(fromPort === 'top' || fromPort === 'bottom' ? points[2].x - points[1].x : points[2].y - points[1].y);
  const segment2Length = Math.abs(fromPort === 'top' || fromPort === 'bottom' ? points[3].y - points[2].y : points[3].x - points[2].x);

  const labelP1 = segment1Length > segment2Length ? points[1] : points[2];
  const labelP2 = segment1Length > segment2Length ? points[2] : points[3];
  const labelPos = { x: (labelP1.x + labelP2.x) / 2, y: (labelP1.y + labelP2.y) / 2 - 8 };

  const strokeColor = isSelected ? '#22d3ee' : '#64748b'; // cyan-400 or slate-500
  const markerId = isSelected ? 'arrowhead-selected' : 'arrowhead';
  const HANDLE_RADIUS = 8;

  return (
    <g onClick={(e) => { onClick(); e.stopPropagation(); }} className="cursor-pointer">
      <path
        d={pathData}
        stroke="transparent"
        strokeWidth="15"
        fill="none"
      />
      <path
        d={pathData}
        stroke={strokeColor}
        strokeWidth="2.5"
        fill="none"
        strokeLinejoin="round"
        strokeLinecap="round"
        markerEnd={`url(#${markerId})`}
        className="transition-colors duration-200"
      />
      {label && (
        <text
          x={labelPos.x}
          y={labelPos.y}
          fill="#cbd5e1"
          textAnchor="middle"
          fontSize="13"
          className="font-sans font-semibold select-none"
          paintOrder="stroke"
          stroke="#1e293b" // bg-slate-800
          strokeWidth="3px"
          strokeLinejoin="round"
        >
          {label}
        </text>
      )}

      {isSelected && (
        <>
            <circle
                cx={startPoint.x}
                cy={startPoint.y}
                r={HANDLE_RADIUS}
                fill="#22d3ee"
                stroke="#0f172a"
                strokeWidth="2"
                className="cursor-move"
                onMouseDown={(e) => { e.stopPropagation(); onHandleMouseDown(e, 'from'); }}
            />
            <circle
                cx={endPoint.x}
                cy={endPoint.y}
                r={HANDLE_RADIUS}
                fill="#22d3ee"
                stroke="#0f172a"
                strokeWidth="2"
                className="cursor-move"
                onMouseDown={(e) => { e.stopPropagation(); onHandleMouseDown(e, 'to'); }}
            />
        </>
      )}
    </g>
  );
};