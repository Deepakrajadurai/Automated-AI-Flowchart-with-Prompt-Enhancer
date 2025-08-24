export const NODE_WIDTH = 140;
export const NODE_HEIGHT = 70;
export const GRID_GAP_X = 40;
export const GRID_GAP_Y = 40;

export const LAYOUT_DIMENSIONS: Record<'a4-portrait' | 'a4-landscape' | '16:9-landscape' | '4:3-landscape' | '1:1-square', { width: number; height: number }> = {
    'a4-portrait': { width: 794, height: 1123 },
    'a4-landscape': { width: 1123, height: 794 },
    '16:9-landscape': { width: 1280, height: 720 },
    '4:3-landscape': { width: 1024, height: 768 },
    '1:1-square': { width: 1000, height: 1000 },
};
