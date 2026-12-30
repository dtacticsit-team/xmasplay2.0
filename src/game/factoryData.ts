import { AssistantElf, Rect, RoomDef, RoomId, Vec2, WallSegment } from './types';

// Classic 2:1 isometric tile dimensions (world pixels at zoom = 1)
export const TILE_W = 84;
export const TILE_H = 42;

export const GRID_W = 24;
export const GRID_H = 16;

// Consistent physical wall thickness (in grid tiles) used by BOTH rendering and collision!
export const WALL_THICK = 0.34;
export const PLAYER_RADIUS = 0.28;

export function gridToWorld(gx: number, gy: number): Vec2 {
  return {
    x: (gx - gy) * (TILE_W * 0.5),
    y: (gx + gy) * (TILE_H * 0.5),
  };
}

export function worldToGrid(wx: number, wy: number): Vec2 {
  const hw = TILE_W * 0.5;
  const hh = TILE_H * 0.5;
  return {
    x: (wx / hw + wy / hh) * 0.5,
    y: (wy / hh - wx / hw) * 0.5,
  };
}

export const FACTORY_CENTER: Vec2 = gridToWorld(12, 8);

export const ROOM_ORDER: RoomId[] = [
  'power',
  'boiler',
  'assembly',
  'wrapping',
  'inspection',
  'loading',
];

export const ROOMS: Record<RoomId, RoomDef> = {
  power: {
    id: 'power',
    name: 'Power Room',
    shortName: 'Power',
    missionTitle: 'Restore Main Dynamo',
    missionBrief: 'Reconnect four high-voltage braided wires to restore factory electricity.',
    floorType: 'iron',
    bounds: { x1: 0.38, y1: 0.38, x2: 7.56, y2: 7.56 },
    center: { x: 4.0, y: 4.0 },
    stationPos: { x: 3.85, y: 1.7 },
    interactPos: { x: 3.85, y: 3.2 },
    interactRadius: 1.75,
    orderIndex: 0,
    accentColor: '#f2b84b',
  },
  boiler: {
    id: 'boiler',
    name: 'Boiler Room',
    shortName: 'Boiler',
    missionTitle: 'Stabilize Steam Furnace',
    missionBrief: 'Tune the brass intake, release, and damper valves to hold safe pressure.',
    floorType: 'iron',
    bounds: { x1: 7.94, y1: 0.38, x2: 15.56, y2: 7.56 },
    center: { x: 11.75, y: 4.0 },
    stationPos: { x: 11.75, y: 1.85 },
    interactPos: { x: 11.75, y: 3.4 },
    interactRadius: 1.8,
    orderIndex: 1,
    accentColor: '#ef7b45',
  },
  inspection: {
    id: 'inspection',
    name: 'Inspection Room',
    shortName: 'Inspection',
    missionTitle: 'Calibrate Optical Scanners',
    missionBrief: 'Match three oscilloscope frequencies to verify every wrapped gift.',
    floorType: 'iron',
    bounds: { x1: 15.94, y1: 0.38, x2: 23.5, y2: 7.56 },
    center: { x: 19.75, y: 4.0 },
    stationPos: { x: 19.55, y: 1.8 },
    interactPos: { x: 19.55, y: 3.35 },
    interactRadius: 1.8,
    orderIndex: 4,
    accentColor: '#3cd08b',
  },
  assembly: {
    id: 'assembly',
    name: 'Assembly Room',
    shortName: 'Assembly',
    missionTitle: 'Clear Conveyor Jam',
    missionBrief: 'Drag four heavy obstructions off the slatted belt to restart toy assembly.',
    floorType: 'oak',
    bounds: { x1: 0.38, y1: 7.94, x2: 7.56, y2: 15.5 },
    center: { x: 4.0, y: 11.5 },
    stationPos: { x: 4.8, y: 12.95 },
    interactPos: { x: 4.8, y: 11.35 },
    interactRadius: 1.85,
    orderIndex: 2,
    accentColor: '#d99152',
  },
  wrapping: {
    id: 'wrapping',
    name: 'Wrapping Room',
    shortName: 'Wrapping',
    missionTitle: 'Run Stamping Press',
    missionBrief: 'Wrap three gifts and slam the brass bow press on the golden mark.',
    floorType: 'oak',
    bounds: { x1: 7.94, y1: 7.94, x2: 15.56, y2: 15.5 },
    center: { x: 11.75, y: 11.5 },
    stationPos: { x: 11.75, y: 12.95 },
    interactPos: { x: 11.75, y: 11.1 },
    interactRadius: 1.9,
    orderIndex: 3,
    accentColor: '#d94d54',
  },
  loading: {
    id: 'loading',
    name: 'Loading Dock',
    shortName: 'Loading Dock',
    missionTitle: 'Launch Santa’s Sleigh',
    missionBrief: 'Enable all three safety interlocks and pull the crimson launch lever.',
    floorType: 'dock',
    bounds: { x1: 15.94, y1: 7.94, x2: 23.5, y2: 15.5 },
    center: { x: 19.75, y: 11.5 },
    stationPos: { x: 20.5, y: 10.15 },
    interactPos: { x: 19.1, y: 10.95 },
    interactRadius: 1.95,
    orderIndex: 5,
    accentColor: '#f0ca7d',
  },
};

export function getRoomAt(gx: number, gy: number): RoomId {
  const row = gy < 7.75 ? 'top' : 'bottom';
  if (gx < 7.75) return row === 'top' ? 'power' : 'assembly';
  if (gx < 15.75) return row === 'top' ? 'boiler' : 'wrapping';
  return row === 'top' ? 'inspection' : 'loading';
}

export interface DoorwayDef {
  id: string;
  axis: 'x' | 'y'; // 'x' = opening along X axis inside horizontal wall y = c; 'y' = opening along Y inside vertical wall x = c
  c: number;
  start: number;
  end: number;
  label: string;
}

// Single source of truth for EVERY doorway (generous 2.6–2.8 tiles wide so Elf walks through effortlessly!)
export const DOORWAYS: DoorwayDef[] = [
  // Horizontal divider wall y = 7.75
  { id: 'power-assembly', axis: 'x', c: 7.75, start: 2.75, end: 5.55, label: 'ASSEMBLY' },
  { id: 'boiler-wrapping', axis: 'x', c: 7.75, start: 10.45, end: 13.25, label: 'WRAPPING' },
  { id: 'inspection-loading', axis: 'x', c: 7.75, start: 18.2, end: 20.8, label: 'LOADING' },

  // Vertical divider wall x = 7.75
  { id: 'power-boiler', axis: 'y', c: 7.75, start: 2.85, end: 5.65, label: 'BAY 01' },
  { id: 'assembly-wrapping', axis: 'y', c: 7.75, start: 9.45, end: 12.05, label: 'BAY 02' },

  // Vertical divider wall x = 15.75
  { id: 'boiler-inspection', axis: 'y', c: 15.75, start: 2.85, end: 5.65, label: 'BAY 03' },
  { id: 'wrapping-loading', axis: 'y', c: 15.75, start: 9.45, end: 12.05, label: 'BAY 04' },
];

// Raised flush oak-and-brass crossover footbridges spanning over the moving conveyor runs!
// Players walk cleanly across these bridges while gifts slide underneath!
export const CONVEYOR_BRIDGES: Rect[] = [
  // Inspection ↔ Loading Dock bridge (straight south from doorway x: 18.2..20.8, clear of Scanner Arch at x: 20.7..21.55)
  { x1: 18.2, y1: 4.88, x2: 20.38, y2: 6.16 },
  // Wrapping ↔ Loading Dock bridge (straight east from doorway y: 9.45..12.05 over conveyor riser at x = 17.35)
  { x1: 16.72, y1: 9.48, x2: 18.02, y2: 12.02 },
];

export type PropDef =
  | { kind: 'crate'; id: string; x: number; y: number; w: number; d: number; h: number; accent: string; collide: Rect }
  | { kind: 'barrel'; id: string; x: number; y: number; h: number; collide: Rect }
  | { kind: 'coal'; id: string; x: number; y: number; collide: Rect }
  | { kind: 'paperRack'; id: string; x: number; y: number; collide: Rect }
  | { kind: 'rope'; id: string; x: number; y: number; collide: Rect }
  | { kind: 'workbench'; id: string; x1: number; y1: number; x2: number; y2: number; h: number; collide: Rect }
  | { kind: 'tree'; id: string; x: number; y: number; scale: number; collide: Rect }
  | { kind: 'giftStack'; id: string; x: number; y: number; alwaysRibbon: boolean; collide: Rect }
  | { kind: 'signalTower'; id: string; x: number; y: number; collide: Rect };

// Single source of truth for props so rendered footprint & collision box ALWAYS match identically!
export const ROOM_PROPS: PropDef[] = [
  // Power Room
  { kind: 'crate', id: 'pw-crate-1', x: 6.1, y: 1.0, w: 0.82, d: 0.82, h: 26, accent: '#a5763f', collide: { x1: 6.07, y1: 0.97, x2: 6.95, y2: 1.85 } },
  { kind: 'crate', id: 'pw-crate-2', x: 6.42, y: 1.96, w: 0.68, d: 0.68, h: 18, accent: '#8f6536', collide: { x1: 6.39, y1: 1.93, x2: 7.13, y2: 2.67 } },
  { kind: 'barrel', id: 'pw-barrel-1', x: 1.25, y: 5.75, h: 30, collide: { x1: 0.9, y1: 5.4, x2: 1.6, y2: 6.1 } },
  { kind: 'crate', id: 'pw-crate-3', x: 1.0, y: 6.32, w: 0.72, d: 0.72, h: 20, accent: '#876037', collide: { x1: 0.97, y1: 6.29, x2: 1.75, y2: 7.07 } },

  // Boiler Room
  { kind: 'coal', id: 'bl-coal-1', x: 14.35, y: 6.35, collide: { x1: 13.8, y1: 5.85, x2: 14.95, y2: 6.95 } },
  { kind: 'barrel', id: 'bl-barrel-1', x: 8.85, y: 6.5, h: 32, collide: { x1: 8.5, y1: 6.15, x2: 9.2, y2: 6.85 } },
  { kind: 'crate', id: 'bl-crate-1', x: 14.25, y: 1.15, w: 0.85, d: 0.85, h: 24, accent: '#9c6a38', collide: { x1: 14.22, y1: 1.12, x2: 15.13, y2: 2.03 } },

  // Inspection Room
  { kind: 'crate', id: 'in-crate-1', x: 16.25, y: 6.4, w: 0.72, d: 0.72, h: 20, accent: '#8f6536', collide: { x1: 16.22, y1: 6.37, x2: 17.0, y2: 7.15 } },
  { kind: 'crate', id: 'in-crate-2', x: 22.55, y: 1.25, w: 0.76, d: 0.76, h: 22, accent: '#9c6a38', collide: { x1: 22.52, y1: 1.22, x2: 23.34, y2: 2.04 } },
  { kind: 'barrel', id: 'in-barrel-1', x: 22.9, y: 2.55, h: 28, collide: { x1: 22.55, y1: 2.2, x2: 23.25, y2: 2.9 } },

  // Assembly Room — Toy Workbench now HAS exact solid collision!
  { kind: 'workbench', id: 'as-bench-1', x1: 0.9, y1: 8.6, x2: 2.5, y2: 9.85, h: 28, collide: { x1: 0.88, y1: 8.58, x2: 2.52, y2: 9.88 } },
  { kind: 'crate', id: 'as-crate-1', x: 5.5, y: 13.9, w: 0.88, d: 0.88, h: 20, accent: '#7d5c36', collide: { x1: 5.47, y1: 13.87, x2: 6.41, y2: 14.81 } },
  { kind: 'crate', id: 'as-crate-2', x: 6.55, y: 14.25, w: 0.72, d: 0.72, h: 16, accent: '#a5763f', collide: { x1: 6.52, y1: 14.22, x2: 7.3, y2: 15.0 } },

  // Wrapping Room
  { kind: 'tree', id: 'wr-tree-1', x: 9.2, y: 14.35, scale: 1.18, collide: { x1: 8.65, y1: 13.8, x2: 9.75, y2: 14.9 } },
  { kind: 'giftStack', id: 'wr-gifts-1', x: 14.25, y: 14.3, alwaysRibbon: false, collide: { x1: 13.85, y1: 14.0, x2: 15.05, y2: 14.95 } },
  { kind: 'paperRack', id: 'wr-rack-1', x: 14.65, y: 10.15, collide: { x1: 14.25, y1: 9.8, x2: 15.1, y2: 10.5 } },

  // Loading Dock
  { kind: 'signalTower', id: 'ld-signal-1', x: 22.7, y: 9.15, collide: { x1: 22.4, y1: 8.85, x2: 23.0, y2: 9.45 } },
  { kind: 'giftStack', id: 'ld-gifts-1', x: 18.8, y: 14.35, alwaysRibbon: true, collide: { x1: 18.4, y1: 14.05, x2: 19.6, y2: 15.0 } },
  { kind: 'crate', id: 'ld-crate-1', x: 16.3, y: 13.85, w: 0.8, d: 0.8, h: 24, accent: '#9c6a38', collide: { x1: 16.27, y1: 13.82, x2: 17.13, y2: 14.68 } },
  { kind: 'barrel', id: 'ld-barrel-1', x: 21.45, y: 13.85, h: 30, collide: { x1: 21.1, y1: 13.5, x2: 21.8, y2: 14.2 } },
  { kind: 'rope', id: 'ld-rope-1', x: 21.45, y: 8.75, collide: { x1: 21.12, y1: 8.42, x2: 21.78, y2: 9.08 } },
];

// Helper to build wall segments cleanly around doorways along a wall line
function buildWallLine(
  axis: 'x' | 'y',
  c: number,
  minCoord: number,
  maxCoord: number,
  height: number
): WallSegment[] {
  const openings = DOORWAYS.filter((d) => d.axis === axis && Math.abs(d.c - c) < 0.01)
    .sort((a, b) => a.start - b.start);

  const segs: WallSegment[] = [];
  let cursor = minCoord;
  for (const op of openings) {
    if (op.start > cursor + 0.05) {
      segs.push(
        axis === 'x'
          ? { x1: cursor, y1: c, x2: op.start, y2: c, axis: 'x', height, exterior: false, hasGarland: op.start - cursor > 2.2 && c === 7.75 && cursor < 15 }
          : { x1: c, y1: cursor, x2: c, y2: op.start, axis: 'y', height, exterior: false }
      );
    }
    cursor = op.end;
  }
  if (maxCoord > cursor + 0.05) {
    segs.push(
      axis === 'x'
        ? { x1: cursor, y1: c, x2: maxCoord, y2: c, axis: 'x', height, exterior: false }
        : { x1: c, y1: cursor, x2: c, y2: maxCoord, axis: 'y', height, exterior: false }
    );
  }
  return segs;
}

// Architectural cutaway wall segments (back outer walls tall with windows, interior divider walls thick cutaway)
export const WALL_SEGMENTS: WallSegment[] = [
  // Back North-East wall (y = 0.2) — full height brick with snow-draped arched windows
  { x1: 0.2, y1: 0.2, x2: 7.75, y2: 0.2, axis: 'x', height: 120, exterior: true, hasWindows: true, hasGarland: true },
  { x1: 7.75, y1: 0.2, x2: 15.75, y2: 0.2, axis: 'x', height: 120, exterior: true, hasWindows: true, hasGarland: true },
  { x1: 15.75, y1: 0.2, x2: 23.7, y2: 0.2, axis: 'x', height: 120, exterior: true, hasWindows: true, hasGarland: true },

  // Back North-West wall (x = 0.2) — full height brick with snow-draped arched windows
  { x1: 0.2, y1: 0.2, x2: 0.2, y2: 7.75, axis: 'y', height: 120, exterior: true, hasWindows: true, hasGarland: true },
  { x1: 0.2, y1: 7.75, x2: 0.2, y2: 15.7, axis: 'y', height: 120, exterior: true, hasWindows: true, hasGarland: true },

  // Interior walls derived strictly from DOORWAYS single source of truth!
  ...buildWallLine('x', 7.75, 0.2, 23.7, 44),
  ...buildWallLine('y', 7.75, 0.2, 15.7, 44),
  ...buildWallLine('y', 15.75, 0.2, 15.7, 44),
];

function buildWallColliders(): Rect[] {
  const half = WALL_THICK * 0.5;
  const cols: Rect[] = [];
  for (const seg of WALL_SEGMENTS) {
    if (seg.exterior) continue;
    if (seg.axis === 'x') {
      cols.push({
        x1: seg.x1,
        y1: seg.y1 - half,
        x2: seg.x2,
        y2: seg.y1 + half,
      });
    } else {
      cols.push({
        x1: seg.x1 - half,
        y1: seg.y1,
        x2: seg.x1 + half,
        y2: seg.y2,
      });
    }
  }
  return cols;
}

// Machine base footprints (matching isometricRenderer 1:1!)
export const MACHINE_OBSTACLES: Rect[] = [
  // Power Room Dynamo Switchboard cabinet
  { x1: 2.38, y1: 0.98, x2: 5.32, y2: 2.32 },
  // Boiler Room Furnace hearth base
  { x1: 9.83, y1: 0.98, x2: 13.62, y2: 2.58 },
  // Inspection Room CRT Console
  { x1: 18.28, y1: 1.02, x2: 20.92, y2: 2.48 },
  // Wrapping Press gantry pillars (north & south of conveyor)
  { x1: 11.08, y1: 12.1, x2: 12.42, y2: 12.56 },
  { x1: 11.08, y1: 13.34, x2: 12.42, y2: 13.8 },
  // Optical Scanner Arch pillars (shifted east of Inspection↔Loading bridge x: 18.2..20.38!)
  { x1: 20.68, y1: 4.88, x2: 21.52, y2: 5.18 },
  { x1: 20.68, y1: 5.86, x2: 21.52, y2: 6.16 },
  // Loading Dock Launch Pedestal
  { x1: 19.78, y1: 9.58, x2: 21.12, y2: 10.78 },
];

// Conveyor bed solid obstacles (split accurately around the two flush crossover bridges!)
export const CONVEYOR_OBSTACLES: Rect[] = [
  // Assembly → Wrapping → Loading Dock horizontal main belt
  { x1: 1.05, y1: 12.56, x2: 17.55, y2: 13.34 },
  // Vertical riser south of Wrapping↔Loading bridge (y: 12.02..13.34)
  { x1: 16.95, y1: 12.02, x2: 17.75, y2: 13.34 },
  // Vertical riser north of Wrapping↔Loading bridge (y: 5.14..9.48)
  { x1: 16.95, y1: 5.14, x2: 17.75, y2: 9.48 },
  // Inspection conveyor west of bridge (x: 17.0..18.2)
  { x1: 17.0, y1: 5.14, x2: 18.2, y2: 5.9 },
  // Inspection conveyor east of bridge (x: 20.38..22.62)
  { x1: 20.38, y1: 5.14, x2: 22.62, y2: 5.9 },
  // Loading Dock east delivery chute north → sleigh ramp
  { x1: 21.88, y1: 5.88, x2: 22.58, y2: 11.75 },
  // Final belt exit apron heading out wall into sleigh
  { x1: 22.25, y1: 10.95, x2: 23.6, y2: 11.75 },
];

// Complete unified collision list derived directly from walls, machines, conveyors & props!
export const SOLID_OBSTACLES: Rect[] = [
  ...buildWallColliders(),
  ...MACHINE_OBSTACLES,
  ...CONVEYOR_OBSTACLES,
  ...ROOM_PROPS.map((p) => p.collide),
];

// Walkable outer boundary matching inner faces of thick exterior walls (x=0.2, y=0.2)
export const WORLD_BOUNDS: Rect = {
  x1: 0.42,
  y1: 0.42,
  x2: 23.28,
  y2: 15.18,
};

// Continuous main conveyor spline carrying gifts from Assembly → Wrapping → Inspection → Loading Dock → Santa's Sleigh!
export const CONVEYOR_PATH: Vec2[] = [
  { x: 1.2, y: 12.95 },
  { x: 4.8, y: 12.95 }, // Assembly Jam point
  { x: 11.75, y: 12.95 }, // Wrapping Press
  { x: 16.9, y: 12.95 },
  { x: 17.35, y: 12.45 },
  { x: 17.35, y: 5.52 },
  { x: 21.1, y: 5.52 }, // Inspection Scanner Arch (clear of bridge at 18.2..20.38!)
  { x: 21.95, y: 5.52 },
  { x: 22.25, y: 6.1 },
  { x: 22.25, y: 11.35 },
  { x: 25.0, y: 11.35 }, // Directly into Santa's Sleigh!
];

// Precompute cumulative arc lengths along conveyor spline in grid units
const CONVEYOR_SEGMENTS: { p0: Vec2; p1: Vec2; len: number; start: number }[] = [];
let CONVEYOR_TOTAL_LEN = 0;
for (let i = 0; i < CONVEYOR_PATH.length - 1; i++) {
  const p0 = CONVEYOR_PATH[i];
  const p1 = CONVEYOR_PATH[i + 1];
  const len = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  CONVEYOR_SEGMENTS.push({ p0, p1, len, start: CONVEYOR_TOTAL_LEN });
  CONVEYOR_TOTAL_LEN += len;
}

export function sampleConveyor(t: number): { pos: Vec2; dir: Vec2 } {
  const clamped = Math.max(0, Math.min(1, t));
  const dist = clamped * CONVEYOR_TOTAL_LEN;
  for (let i = 0; i < CONVEYOR_SEGMENTS.length; i++) {
    const seg = CONVEYOR_SEGMENTS[i];
    if (dist <= seg.start + seg.len || i === CONVEYOR_SEGMENTS.length - 1) {
      const local = seg.len > 0 ? Math.min(1, (dist - seg.start) / seg.len) : 0;
      const dx = seg.p1.x - seg.p0.x;
      const dy = seg.p1.y - seg.p0.y;
      const inv = seg.len > 0 ? 1 / seg.len : 1;
      return {
        pos: { x: seg.p0.x + dx * local, y: seg.p0.y + dy * local },
        dir: { x: dx * inv, y: dy * inv },
      };
    }
  }
  return { pos: CONVEYOR_PATH[0], dir: { x: 1, y: 0 } };
}

export const CONVEYOR_T_ASSEMBLY_JAM = 0.118;
export const CONVEYOR_T_WRAPPING_PRESS = 0.345;
export const CONVEYOR_T_SCANNER_ARCH = 0.725;

// Overhead lamp positions in grid space
export const ROOM_LAMPS: { room: RoomId; x: number; y: number; color: string; radius: number }[] = [
  { room: 'power', x: 3.9, y: 3.9, color: '#ffd98a', radius: 360 },
  { room: 'boiler', x: 11.75, y: 3.9, color: '#ffad66', radius: 375 },
  { room: 'inspection', x: 19.65, y: 3.8, color: '#78f0bc', radius: 360 },
  { room: 'assembly', x: 4.1, y: 11.2, color: '#ffe0a3', radius: 365 },
  { room: 'wrapping', x: 11.75, y: 11.2, color: '#ffd187', radius: 375 },
  { room: 'loading', x: 19.8, y: 11.3, color: '#ffdf9e', radius: 410 },
];

export function createInitialAssistantElves(): AssistantElf[] {
  return [
    {
      id: 'elf-assembly',
      room: 'assembly',
      x: 3.15,
      y: 10.55,
      facing: 1,
      tunicColor: '#255c47',
      hatColor: '#b53336',
      bobPhase: 0.4,
      celebrateTimer: 0,
    },
    {
      id: 'elf-wrapping',
      room: 'wrapping',
      x: 13.7,
      y: 10.2,
      facing: -1,
      tunicColor: '#7a2c38',
      hatColor: '#255c47',
      bobPhase: 1.7,
      celebrateTimer: 0,
    },
    {
      id: 'elf-inspection',
      room: 'inspection',
      x: 17.6,
      y: 3.4,
      facing: 1,
      tunicColor: '#2b4a69',
      hatColor: '#c98e3a',
      bobPhase: 2.8,
      celebrateTimer: 0,
    },
    {
      id: 'elf-loading',
      room: 'loading',
      x: 20.1,
      y: 13.25,
      facing: 1,
      tunicColor: '#2c5a3f',
      hatColor: '#a82c31',
      bobPhase: 3.9,
      celebrateTimer: 0,
    },
  ];
}
