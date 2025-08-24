import React, { useMemo, useState, forwardRef } from 'react';
import type { FlowchartData, PortSide, Edge, Node, LayoutPreset } from '../types';
import { NODE_WIDTH, NODE_HEIGHT, LAYOUT_DIMENSIONS } from '../constants';
import { NodeComponent } from './NodeComponent';
import { ConnectorComponent } from './ConnectorComponent';
import type { HandlePosition } from './NodeComponent';


interface FlowchartProps {
  data: FlowchartData;
  layout: LayoutPreset;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  onNodeClick: (id: string | null) => void;
  onEdgeClick: (id: string | null) => void;
  onNodePositionChange: (id: string, newPosition: { x: number; y: number }) => void;
  onNodeResize: (nodeId: string, newGeometry: { x: number; y: number; width: number; height: number }) => void;
  onInteractionEnd: () => void;
  onEdgeAdd: (edge: Omit<Edge, 'id'>) => void;
  onEdgeUpdate: (edgeId: string, updatedEdge: Partial<Edge>) => void;
}

type DrawingConnectorState = {
    fromNodeId: string;
    fromPort: PortSide;
    toPoint: { x: number; y: number };
};

type ReconnectingEdgeState = {
    edgeId: string;
    end: 'from' | 'to';
    toPoint: { x: number; y: number };
};

type ResizingState = {
    nodeId: string;
    handle: HandlePosition;
    initialNode: Node;
    initialMouse: { x: number; y: number };
};

const getPortOffset = (port: PortSide, nodeWidth: number, nodeHeight: number): { x: number, y: number } => {
    switch (port) {
        case 'top': return { x: nodeWidth / 2, y: 0 };
        case 'right': return { x: nodeWidth, y: nodeHeight / 2 };
        case 'bottom': return { x: nodeWidth / 2, y: nodeHeight };
        case 'left': return { x: 0, y: nodeHeight / 2 };
        default: return { x: 0, y: 0 };
    }
};

const getOrthogonalPath = (startPoint: {x:number, y:number}, endPoint: {x:number, y:number}, startPort: PortSide) => {
    const points = [startPoint];
    const midX = (startPoint.x + endPoint.x) / 2;
    const midY = (startPoint.y + endPoint.y) / 2;
    if (startPort === 'top' || startPort === 'bottom') {
        points.push({ x: startPoint.x, y: midY });
        points.push({ x: endPoint.x, y: midY });
    } else {
        points.push({ x: midX, y: startPoint.y });
        points.push({ x: midX, y: endPoint.y });
    }
    points.push(endPoint);
    return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
}


export const Flowchart = forwardRef<SVGSVGElement, FlowchartProps>(({ 
    data, layout, selectedNodeId, selectedEdgeId, onNodeClick, onEdgeClick, onNodePositionChange, onNodeResize, onInteractionEnd, onEdgeAdd, onEdgeUpdate
}, ref) => {
  const { nodes, edges } = data;
  const [draggingNodeState, setDraggingNodeState] = useState<{ nodeId: string; offsetX: number; offsetY: number } | null>(null);
  const [drawingConnectorState, setDrawingConnectorState] = useState<DrawingConnectorState | null>(null);
  const [reconnectingEdgeState, setReconnectingEdgeState] = useState<ReconnectingEdgeState | null>(null);
  const [resizingState, setResizingState] = useState<ResizingState | null>(null);
  const [hoveredPort, setHoveredPort] = useState<{ nodeId: string; port: PortSide } | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const { width, height, nodeMap, layoutDims } = useMemo(() => {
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
    
    const contentWidth = maxX + 50;
    const contentHeight = maxY + 50;
    
    const layoutDims = layout !== 'auto' ? LAYOUT_DIMENSIONS[layout] : null;

    // The SVG element's dimensions should be large enough to contain either the content or the layout frame.
    const width = layoutDims ? Math.max(layoutDims.width, contentWidth) : contentWidth;
    const height = layoutDims ? Math.max(layoutDims.height, contentHeight) : contentHeight;

    return { width, height, nodeMap, layoutDims };
  }, [nodes, layout]);

  const drawingConnectorPath = useMemo(() => {
    if (!drawingConnectorState) return null;
    
    const fromNode = nodeMap.get(drawingConnectorState.fromNodeId);
    if (!fromNode) return null;

    const startOffset = getPortOffset(drawingConnectorState.fromPort, fromNode.width ?? NODE_WIDTH, fromNode.height ?? NODE_HEIGHT);
    const startPoint = {
        x: (fromNode.pixelX ?? 0) + startOffset.x,
        y: (fromNode.pixelY ?? 0) + startOffset.y
    };
    
    return getOrthogonalPath(startPoint, drawingConnectorState.toPoint, drawingConnectorState.fromPort);
  }, [drawingConnectorState, nodeMap]);

  const reconnectingPreview = useMemo(() => {
    if (!reconnectingEdgeState) return null;
    const edge = edges.find(e => e.id === reconnectingEdgeState.edgeId);
    if (!edge) return null;

    const movingPoint = reconnectingEdgeState.toPoint;

    if (reconnectingEdgeState.end === 'to') {
        const fromNode = nodeMap.get(edge.from);
        if (!fromNode) return null;
        const startPort = edge.fromPort;
        const startOffset = getPortOffset(startPort, fromNode.width ?? NODE_WIDTH, fromNode.height ?? NODE_HEIGHT);
        const startPoint = { x: (fromNode.pixelX ?? 0) + startOffset.x, y: (fromNode.pixelY ?? 0) + startOffset.y };
        const path = getOrthogonalPath(startPoint, movingPoint, startPort);
        return <path d={path} stroke="#22d3ee" strokeWidth="2.5" fill="none" markerEnd="url(#arrowhead-selected)" style={{ pointerEvents: 'none' }} />;
    } else { // 'from'
        const toNode = nodeMap.get(edge.to);
        if (!toNode) return null;
        const endPort = edge.toPort;
        const endOffset = getPortOffset(endPort, toNode.width ?? NODE_WIDTH, toNode.height ?? NODE_HEIGHT);
        const endPoint = { x: (toNode.pixelX ?? 0) + endOffset.x, y: (toNode.pixelY ?? 0) + endOffset.y };
        const guessStartPort: PortSide = (endPort === 'top' || endPort === 'bottom') ? 'left' : 'top';
        const path = getOrthogonalPath(movingPoint, endPoint, guessStartPort);
        return <path d={path} stroke="#22d3ee" strokeWidth="2.5" fill="none" markerEnd="url(#arrowhead-selected)" style={{ pointerEvents: 'none' }} />;
    }
  }, [reconnectingEdgeState, nodeMap, edges]);


  const getSVGPoint = (e: React.MouseEvent): { x: number; y: number } => {
    const svg = (ref as React.RefObject<SVGSVGElement>)?.current;
    if (!svg) return { x: 0, y: 0 };
    const point = svg.createSVGPoint();
    point.x = e.clientX;
    point.y = e.clientY;
    const ctm = svg.getScreenCTM()?.inverse();
    if (!ctm) return { x: 0, y: 0 };
    const svgPoint = point.matrixTransform(ctm);
    return { x: svgPoint.x, y: svgPoint.y };
  };

  const handleNodeMouseDown = (e: React.MouseEvent, nodeId: string) => {
    if (e.button !== 0) return;
    onNodeClick(nodeId);
    
    const point = getSVGPoint(e);
    const node = nodeMap.get(nodeId);
    if (!node) return;

    setDraggingNodeState({
        nodeId,
        offsetX: point.x - (node.pixelX ?? 0),
        offsetY: point.y - (node.pixelY ?? 0),
    });
    e.stopPropagation();
  };

  const handlePortMouseDown = (e: React.MouseEvent, nodeId: string, port: PortSide) => {
     if (e.button !== 0) return;
     const point = getSVGPoint(e);
     setDrawingConnectorState({
        fromNodeId: nodeId,
        fromPort: port,
        toPoint: point,
     });
     e.stopPropagation();
  };
  
  const handleConnectorHandleMouseDown = (e: React.MouseEvent, edgeId: string, end: 'from' | 'to') => {
    if (e.button !== 0) return;
    const point = getSVGPoint(e);
    setReconnectingEdgeState({
        edgeId,
        end,
        toPoint: point,
    });
    e.stopPropagation();
  };
  
  const handleResizeStart = (e: React.MouseEvent, handle: HandlePosition, nodeId: string) => {
    if (e.button !== 0) return;
    const node = nodeMap.get(nodeId);
    if (!node) return;
    
    setResizingState({
        nodeId,
        handle,
        initialNode: { ...node }, // Make a copy
        initialMouse: getSVGPoint(e),
    });
    e.stopPropagation();
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const point = getSVGPoint(e);
    if (draggingNodeState) {
        e.preventDefault();
        const newX = point.x - draggingNodeState.offsetX;
        const newY = point.y - draggingNodeState.offsetY;
        onNodePositionChange(draggingNodeState.nodeId, { x: newX, y: newY });
    } else if (resizingState) {
        e.preventDefault();
        const { initialNode, initialMouse, handle, nodeId } = resizingState;
        
        const MIN_SIZE = 40;
        
        const deltaX = point.x - initialMouse.x;
        const deltaY = point.y - initialMouse.y;

        let x = initialNode.pixelX ?? 0;
        let y = initialNode.pixelY ?? 0;
        let width = initialNode.width ?? NODE_WIDTH;
        let height = initialNode.height ?? NODE_HEIGHT;
        const initialWidth = initialNode.width ?? NODE_WIDTH;
        const initialHeight = initialNode.height ?? NODE_HEIGHT;
        
        if (handle.includes('right')) {
            width = Math.max(MIN_SIZE, initialWidth + deltaX);
        }
        if (handle.includes('left')) {
            width = Math.max(MIN_SIZE, initialWidth - deltaX);
            x = initialNode.pixelX + deltaX;
            if (width === MIN_SIZE) {
                x = initialNode.pixelX + initialWidth - MIN_SIZE;
            }
        }
        if (handle.includes('bottom')) {
            height = Math.max(MIN_SIZE, initialHeight + deltaY);
        }
        if (handle.includes('top')) {
            height = Math.max(MIN_SIZE, initialHeight - deltaY);
            y = initialNode.pixelY + deltaY;
            if (height === MIN_SIZE) {
                y = initialNode.pixelY + initialHeight - MIN_SIZE;
            }
        }
        onNodeResize(nodeId, { x, y, width, height });
    } else if (drawingConnectorState) {
        e.preventDefault();
        setDrawingConnectorState({ ...drawingConnectorState, toPoint: point });
    } else if (reconnectingEdgeState) {
        e.preventDefault();
        setReconnectingEdgeState({ ...reconnectingEdgeState, toPoint: point });
    }
  };

  const handleMouseUp = () => {
    if (draggingNodeState || resizingState) {
        onInteractionEnd();
    }
    if (drawingConnectorState && hoveredPort) {
        if (drawingConnectorState.fromNodeId !== hoveredPort.nodeId) {
            onEdgeAdd({
                from: drawingConnectorState.fromNodeId,
                to: hoveredPort.nodeId,
                fromPort: drawingConnectorState.fromPort,
                toPort: hoveredPort.port,
                label: ''
            });
        }
    } else if (reconnectingEdgeState && hoveredPort) {
        const { edgeId, end } = reconnectingEdgeState;
        const edge = edges.find(e => e.id === edgeId);
        if (edge) {
            const otherEndNodeId = end === 'from' ? edge.to : edge.from;
            if (hoveredPort.nodeId !== otherEndNodeId) {
                const updatedFields = end === 'from' 
                    ? { from: hoveredPort.nodeId, fromPort: hoveredPort.port } 
                    : { to: hoveredPort.nodeId, toPort: hoveredPort.port };
                onEdgeUpdate(edgeId, updatedFields);
            }
        }
    }
    setDraggingNodeState(null);
    setDrawingConnectorState(null);
    setReconnectingEdgeState(null);
    setResizingState(null);
  };
  
  const handleSVGMouseDown = () => {
    onNodeClick(null);
    onEdgeClick(null);
  };

  const showPortsOnNode = (nodeId: string): boolean => {
    // During a connection operation, ports are visible on all valid TARGETS.
    if (drawingConnectorState) {
        return drawingConnectorState.fromNodeId !== nodeId;
    }
    if (reconnectingEdgeState) {
        const edge = edges.find(e => e.id === reconnectingEdgeState.edgeId);
        if (!edge) return true; // Failsafe
        const staticNodeId = reconnectingEdgeState.end === 'from' ? edge.to : edge.from;
        return staticNodeId !== nodeId;
    }

    // When idle, show ports on selected or hovered node.
    // We also check !draggingNodeState so ports disappear while moving the node itself.
    if (!draggingNodeState && !resizingState && (selectedNodeId === nodeId || hoveredNodeId === nodeId)) {
        return true;
    }

    return false;
  }

  return (
    <div className="w-full h-full bg-slate-800/50 rounded-lg shadow-inner overflow-auto">
        <svg 
            ref={ref} 
            width={width} 
            height={height} 
            className="min-w-full min-h-full"
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp} 
            onMouseDown={handleSVGMouseDown}
        >
            <defs>
                <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
                    <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#334155" strokeWidth="1"/>
                </pattern>
                <marker
                    id="arrowhead"
                    viewBox="0 0 10 10"
                    refX="10"
                    refY="5"
                    markerWidth="8"
                    markerHeight="8"
                    orient="auto"
                    >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
                </marker>
                <marker
                    id="arrowhead-selected"
                    viewBox="0 0 10 10"
                    refX="10"
                    refY="5"
                    markerWidth="8"
                    markerHeight="8"
                    orient="auto"
                    >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#22d3ee" />
                </marker>
            </defs>
            
            <rect width="100%" height="100%" fill="url(#grid)" />

            {layoutDims && (
                <rect
                    x="0" y="0"
                    width={layoutDims.width}
                    height={layoutDims.height}
                    fill="#1e293b"
                    stroke="#475569"
                    strokeWidth="1"
                    style={{ pointerEvents: 'none' }}
                />
            )}

            {edges.map((edge) => {
                const fromNode = nodeMap.get(edge.from);
                const toNode = nodeMap.get(edge.to);
                if (!fromNode || !toNode) return null;
                const isHidden = reconnectingEdgeState?.edgeId === edge.id;
                if (isHidden) return null;

                return (
                    <ConnectorComponent 
                        key={edge.id} 
                        edge={edge}
                        fromNode={fromNode} 
                        toNode={toNode} 
                        isSelected={selectedEdgeId === edge.id}
                        onClick={() => onEdgeClick(edge.id)}
                        onHandleMouseDown={(e, end) => handleConnectorHandleMouseDown(e, edge.id, end)}
                    />
                );
            })}
            
            {drawingConnectorPath && (
                <path
                    d={drawingConnectorPath}
                    stroke="#22d3ee"
                    strokeWidth="2.5"
                    fill="none"
                    markerEnd="url(#arrowhead-selected)"
                    style={{ pointerEvents: 'none' }}
                />
            )}
            
            {reconnectingPreview}

            {nodes.map(node => (
                <NodeComponent
                    key={node.id}
                    node={node}
                    isSelected={selectedNodeId === node.id}
                    showPorts={showPortsOnNode(node.id)}
                    onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
                    onPortMouseDown={handlePortMouseDown}
                    onResizeStart={handleResizeStart}
                    onPortMouseEnter={setHoveredPort}
                    onPortMouseLeave={() => setHoveredPort(null)}
                    onNodeMouseEnter={() => !draggingNodeState && setHoveredNodeId(node.id)}
                    onNodeMouseLeave={() => setHoveredNodeId(null)}
                />
            ))}
        </svg>
    </div>
  );
});

Flowchart.displayName = "Flowchart";