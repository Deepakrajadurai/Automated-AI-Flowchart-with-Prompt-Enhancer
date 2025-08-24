import React from 'react';
import type { Node, PortSide } from '../types';
import { NODE_WIDTH, NODE_HEIGHT } from '../constants';

export type HandlePosition = 'top-left' | 'top' | 'top-right' | 'right' | 'bottom-right' | 'bottom' | 'bottom-left' | 'left';

interface ResizeHandlesProps {
  onResizeStart: (e: React.MouseEvent, handle: HandlePosition) => void;
}

const HANDLE_SIZE = 8;
const HANDLE_OFFSET = HANDLE_SIZE / 2;

const handlePositions: { pos: HandlePosition; cursor: string }[] = [
    { pos: 'top-left', cursor: 'nwse-resize' },
    { pos: 'top', cursor: 'ns-resize' },
    { pos: 'top-right', cursor: 'nesw-resize' },
    { pos: 'right', cursor: 'ew-resize' },
    { pos: 'bottom-right', cursor: 'nwse-resize' },
    { pos: 'bottom', cursor: 'ns-resize' },
    { pos: 'bottom-left', cursor: 'nesw-resize' },
    { pos: 'left', cursor: 'ew-resize' },
];

const ResizeHandles: React.FC<ResizeHandlesProps> = ({ onResizeStart }) => {
    const getHandleStyle = (handle: HandlePosition): React.CSSProperties => {
        const style: React.CSSProperties = {
            position: 'absolute',
            width: `${HANDLE_SIZE}px`,
            height: `${HANDLE_SIZE}px`,
            border: '1.5px solid #22d3ee', // cyan-400
            backgroundColor: '#0f172a', // slate-900
            borderRadius: '2px',
        };
        switch (handle) {
            case 'top-left': style.top = `-${HANDLE_OFFSET}px`; style.left = `-${HANDLE_OFFSET}px`; break;
            case 'top': style.top = `-${HANDLE_OFFSET}px`; style.left = `calc(50% - ${HANDLE_OFFSET}px)`; break;
            case 'top-right': style.top = `-${HANDLE_OFFSET}px`; style.right = `-${HANDLE_OFFSET}px`; break;
            case 'right': style.top = `calc(50% - ${HANDLE_OFFSET}px)`; style.right = `-${HANDLE_OFFSET}px`; break;
            case 'bottom-right': style.bottom = `-${HANDLE_OFFSET}px`; style.right = `-${HANDLE_OFFSET}px`; break;
            case 'bottom': style.bottom = `-${HANDLE_OFFSET}px`; style.left = `calc(50% - ${HANDLE_OFFSET}px)`; break;
            case 'bottom-left': style.bottom = `-${HANDLE_OFFSET}px`; style.left = `-${HANDLE_OFFSET}px`; break;
            case 'left': style.top = `calc(50% - ${HANDLE_OFFSET}px)`; style.left = `-${HANDLE_OFFSET}px`; break;
        }
        return style;
    };
    
    const handleMouseDown = (e: React.MouseEvent, handle: HandlePosition) => {
        e.stopPropagation();
        onResizeStart(e, handle);
    }
    
    return (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%'}}>
            {/* Bounding box */}
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    pointerEvents: 'none',
                    border: '1.5px dashed #22d3ee',
                    boxSizing: 'border-box',
                }}
            />
            {/* Handles */}
            {handlePositions.map(({ pos, cursor }) => (
                <div
                    key={pos}
                    style={{ ...getHandleStyle(pos), cursor }}
                    onMouseDown={(e) => handleMouseDown(e, pos)}
                />
            ))}
        </div>
    );
};

interface NodeComponentProps {
  node: Node;
  isSelected: boolean;
  showPorts: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onPortMouseDown: (e: React.MouseEvent, nodeId: string, port: PortSide) => void;
  onResizeStart: (e: React.MouseEvent, handle: HandlePosition, nodeId: string) => void;
  onPortMouseEnter: (port: { nodeId: string; port: PortSide }) => void;
  onPortMouseLeave: () => void;
  onNodeMouseEnter: () => void;
  onNodeMouseLeave: () => void;
}

const getPorts = (width: number, height: number): { id: PortSide; x: number; y: number }[] => [
    { id: 'top', x: width / 2, y: 0 },
    { id: 'right', x: width, y: height / 2 },
    { id: 'bottom', x: width / 2, y: height },
    { id: 'left', x: 0, y: height / 2 },
];
const PORT_RADIUS = 6;

export const NodeComponent: React.FC<NodeComponentProps> = ({ 
    node, isSelected, showPorts, onMouseDown, onPortMouseDown, 
    onResizeStart, onPortMouseEnter, onPortMouseLeave, onNodeMouseEnter, onNodeMouseLeave
}) => {
  const { shape, text, color } = node;

  const width = node.width ?? NODE_WIDTH;
  const height = node.height ?? NODE_HEIGHT;
  const ports = getPorts(width, height);

  const posX = node.pixelX ?? 0;
  const posY = node.pixelY ?? 0;

  const strokeColor = isSelected ? '#22d3ee' : '#475569'; // cyan-400 or slate-600
  const strokeWidth = isSelected ? 3 : 2;

  const commonProps = {
    x: posX,
    y: posY,
    width: width,
    height: height,
    fill: color,
    stroke: strokeColor,
    strokeWidth: strokeWidth,
    className: "transition-all duration-200"
  };

  const renderShape = () => {
    switch (shape) {
      case 'oval':
        return <ellipse cx={posX + width / 2} cy={posY + height / 2} rx={width / 2} ry={height / 2} {...commonProps} />;
      case 'diamond':
        const points = `${posX + width / 2},${posY} ${posX + width},${posY + height / 2} ${posX + width / 2},${posY + height} ${posX},${posY + height / 2}`;
        return <polygon points={points} {...commonProps} />;
      case 'rectangle':
      default:
        return <rect rx="8" ry="8" {...commonProps} />;
    }
  };

  return (
    <g 
      onMouseDown={onMouseDown} 
      onMouseEnter={onNodeMouseEnter}
      onMouseLeave={onNodeMouseLeave}
      className="cursor-grab active:cursor-grabbing group"
      // Stop propagation so clicking a node doesn't deselect it by triggering the SVG's onMouseDown
      onClick={(e) => e.stopPropagation()}
    >
      {renderShape()}
      <foreignObject 
        x={posX} y={posY} 
        width={width} height={height}
        style={{ pointerEvents: 'none' }}
      >
        <div
          className="w-full h-full flex items-center justify-center text-center text-slate-200 font-medium text-sm p-2 break-words select-none whitespace-pre-wrap"
        >
          {text}
        </div>
      </foreignObject>
      
      {isSelected && (
         <foreignObject
            x={posX}
            y={posY}
            width={width}
            height={height}
            style={{ overflow: 'visible' }}
          >
            <ResizeHandles
                onResizeStart={(e, handle) => onResizeStart(e, handle, node.id)}
            />
          </foreignObject>
      )}

      {showPorts && ports.map(port => (
        <circle
            key={port.id}
            cx={posX + port.x}
            cy={posY + port.y}
            r={PORT_RADIUS}
            fill="#22d3ee"
            stroke="#0f172a"
            strokeWidth="2"
            className="cursor-crosshair"
            onMouseDown={(e) => onPortMouseDown(e, node.id, port.id)}
            onMouseEnter={() => onPortMouseEnter({ nodeId: node.id, port: port.id })}
            onMouseLeave={onPortMouseLeave}
        />
      ))}
    </g>
  );
};