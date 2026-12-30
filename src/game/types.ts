export type RoomId =
  | 'power'
  | 'boiler'
  | 'inspection'
  | 'assembly'
  | 'wrapping'
  | 'loading';

export type GameLang = 'en' | 'ta';

export type ToastKey =
  | 'start'
  | 'resume'
  | 'reset'
  | 'power'
  | 'boiler'
  | 'assembly'
  | 'wrapping'
  | 'inspection'
  | 'loading';

export type GamePhase = 'title' | 'playing' | 'mission' | 'paused' | 'finale';

export type CameraMode = 'follow' | 'overview';

export type ElfAnimState = 'idle' | 'walk' | 'run' | 'repair' | 'celebrate';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface RoomDef {
  id: RoomId;
  name: string;
  shortName: string;
  missionTitle: string;
  missionBrief: string;
  floorType: 'iron' | 'oak' | 'dock';
  bounds: Rect; // walkable inner floor bounds
  center: Vec2;
  stationPos: Vec2; // machine base position
  interactPos: Vec2; // where player stands/interacts
  interactRadius: number;
  orderIndex: number;
  accentColor: string;
}

export interface WallSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  axis: 'x' | 'y'; // constant coordinate axis? 'x' means horizontal along x (y constant)
  height: number;
  exterior: boolean;
  hasWindows?: boolean;
  hasGarland?: boolean;
}

export interface ConveyorGift {
  id: number;
  progress: number; // 0..1 along main conveyor spline
  toyKind: 'train' | 'bear' | 'block' | 'nutcracker';
  wrapColor: string;
  ribbonColor: string;
  wrapped: boolean;
  scanned: boolean;
  bobOffset: number;
}

export interface AssistantElf {
  id: string;
  room: RoomId;
  x: number;
  y: number;
  facing: number; // -1 left, 1 right
  tunicColor: string;
  hatColor: string;
  bobPhase: number;
  celebrateTimer: number;
}

export interface Particle {
  x: number; // world screen-space wx
  y: number; // world screen-space wy (elevation subtracted)
  z: number; // elevation above ground (visual)
  vx: number;
  vy: number;
  vz: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'steam' | 'spark' | 'dust' | 'ember' | 'confetti' | 'star' | 'snow' | 'glow';
  rotation?: number;
  vRot?: number;
}

export interface AmbientSnowflake {
  x: number;
  y: number;
  size: number;
  speedY: number;
  driftX: number;
  phase: number;
  alpha: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number; // -1 left, 1 right
  aimAngle: number;
  anim: ElfAnimState;
  animTime: number;
  footstepTimer: number;
  scarfTrail: Vec2[];
  pomOffset: Vec2;
  pomVel: Vec2;
  path: Vec2[];
  targetMarker: Vec2 | null;
  targetMarkerAlpha: number;
  pendingMission: RoomId | null;
  celebrateTimer: number;
  repairTarget: RoomId | null;
}

export interface CompletedMap {
  power: boolean;
  boiler: boolean;
  assembly: boolean;
  wrapping: boolean;
  inspection: boolean;
  loading: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  completed: CompletedMap;
  completedCount: number;
  outputPercent: number;
  giftsPerSec: number;
  totalGiftsLoaded: number;
  currentRoom: RoomId;
  nearbyMission: RoomId | null;
  activeMission: RoomId | null;
  cameraMode: CameraMode;
  muted: boolean;
  toast: { id: number; key: ToastKey; accent: string } | null;
  shiftTimeSec: number;
  isTouch: boolean;
}
