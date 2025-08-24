
export type Shape = 'rectangle' | 'oval' | 'diamond';

export type Orientation = 'vertical' | 'horizontal' | 'hybrid';

export type Complexity = 'basic' | 'standard' | 'professional';

export type PortSide = 'top' | 'right' | 'bottom' | 'left';

export type LayoutPreset = 'auto' | 'a4-portrait' | 'a4-landscape' | '16:9-landscape' | '4:3-landscape' | '1:1-square';

export interface Node {
  id: string;
  text: string;
  shape: Shape;
  x: number; // Original grid x for initial layout
  y: number; // Original grid y for initial layout
  pixelX?: number; // Pixel-based x for rendering and dragging
  pixelY?: number; // Pixel-based y for rendering and dragging
  color: string;
  width?: number;
  height?: number;
}

export interface Edge {
  id: string;
  from: string;
  to: string;
  label?: string;
  fromPort: PortSide;
  toPort: PortSide;
}

export interface FlowchartData {
  nodes: Node[];
  edges: Edge[];
}

export interface TimelinePhase {
  phaseName: string;
  description: string;
  durationMinWeeks: number;
  durationMaxWeeks: number;
  completionPercentage: number;
}

export type TimelineAnalysisData = TimelinePhase[];