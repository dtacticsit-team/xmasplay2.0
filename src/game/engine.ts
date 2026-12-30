import { audio } from './audio';
import { resetRunEventDedupe, trackEvent } from '../analytics/dtAnalytics';
import {
  CONVEYOR_T_ASSEMBLY_JAM,
  CONVEYOR_T_WRAPPING_PRESS,
  CONVEYOR_T_SCANNER_ARCH,
  createInitialAssistantElves,
  FACTORY_CENTER,
  getRoomAt,
  gridToWorld,
  PLAYER_RADIUS,
  ROOM_ORDER,
  ROOMS,
  sampleConveyor,
  worldToGrid,
} from './factoryData';
import { IsometricRenderer } from './isometricRenderer';
import { findPath, resolveCollision } from './pathfinding';
import {
  AmbientSnowflake,
  AssistantElf,
  CameraMode,
  CompletedMap,
  ConveyorGift,
  GameLang,
  GamePhase,
  HudSnapshot,
  Particle,
  PlayerState,
  RoomId,
  ToastKey,
  Vec2,
} from './types';

const KEY_PROGRESS = 'satnp_progress_v1';
const KEY_MUTED = 'satnp_muted';

export class NorthPoleGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer = new IsometricRenderer();
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTs = 0;
  private hudSyncTimer = 0;
  private time = 0;
  private shiftTimeSec = 0;

  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;

  private phase: GamePhase = 'title';
  private cameraMode: CameraMode = 'overview';
  private camX = FACTORY_CENTER.x;
  private camY = FACTORY_CENTER.y - 20;
  private zoom = 0.56;
  private screenShake = 0;

  private completed: CompletedMap = {
    power: false,
    boiler: false,
    assembly: false,
    wrapping: false,
    inspection: false,
    loading: false,
  };
  private activeMission: RoomId | null = null;
  private nearbyMission: RoomId | null = null;
  private hoveredRoom: RoomId | null = null;

  private player: PlayerState;
  private assistants: AssistantElf[] = [];
  private gifts: ConveyorGift[] = [];
  private nextGiftId = 1;
  private giftSpawnTimer = 0;
  private conveyorOffset = 0;
  private totalGiftsLoaded = 0;
  private toast: { id: number; key: ToastKey; accent: string } | null = null;
  private toastTimer = 0;
  private toastId = 1;
  private lang: GameLang = 'en';
  private inputBlocked = false;

  private particles: Particle[] = [];
  private snow: AmbientSnowflake[] = [];
  private steamSpawnTimer = 0;
  private sparkSpawnTimer = 0;
  private emberSpawnTimer = 0;

  private keys = new Set<string>();
  private joystickVec: Vec2 = { x: 0, y: 0 };
  private isTouch = false;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.onHudUpdate = onHudUpdate;

    this.isTouch =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);

    this.restoreLocalState();
    this.player = this.createInitialPlayer();
    this.assistants = createInitialAssistantElves();
    this.seedInitialGifts();
    this.seedSnow();

    this.handleResize();
    this.bindEvents();
    this.emitHud();
    this.startLoop();
  }

  private restoreLocalState() {
    try {
      const muted = window.localStorage.getItem(KEY_MUTED);
      if (muted === '1') {
        audio.setMuted(true);
      }
      const raw = window.localStorage.getItem(KEY_PROGRESS);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        completed?: Partial<CompletedMap>;
        shiftTimeSec?: number;
        totalGiftsLoaded?: number;
      };
      if (parsed && parsed.completed) {
        // If a previous shift was already completely launched, start fresh
        if (parsed.completed.loading) {
          window.localStorage.removeItem(KEY_PROGRESS);
          return;
        }
        ROOM_ORDER.forEach((id) => {
          if (parsed.completed && parsed.completed[id] === true) {
            this.completed[id] = true;
          }
        });
        if (typeof parsed.shiftTimeSec === 'number' && Number.isFinite(parsed.shiftTimeSec)) {
          this.shiftTimeSec = Math.max(0, parsed.shiftTimeSec);
        }
        if (typeof parsed.totalGiftsLoaded === 'number' && Number.isFinite(parsed.totalGiftsLoaded)) {
          this.totalGiftsLoaded = Math.max(0, parsed.totalGiftsLoaded);
        }
      }
    } catch {
      // Ignore malformed or blocked storage
    }
  }

  private saveProgress() {
    try {
      window.localStorage.setItem(
        KEY_PROGRESS,
        JSON.stringify({
          completed: this.completed,
          shiftTimeSec: Math.round(this.shiftTimeSec),
          totalGiftsLoaded: this.totalGiftsLoaded,
        })
      );
    } catch {
      // Ignore blocked storage
    }
  }

  private clearProgress() {
    try {
      window.localStorage.removeItem(KEY_PROGRESS);
    } catch {
      // Ignore blocked storage
    }
  }

  public setLanguage(lang: GameLang) {
    this.lang = lang;
  }

  public setInputBlocked(blocked: boolean) {
    this.inputBlocked = blocked;
    if (blocked) {
      this.keys.clear();
      this.joystickVec = { x: 0, y: 0 };
    }
  }

  private createInitialPlayer(): PlayerState {
    const startX = 4.0;
    const startY = 4.9;
    return {
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      facing: 1,
      aimAngle: 0,
      anim: 'idle',
      animTime: 0,
      footstepTimer: 0,
      scarfTrail: Array.from({ length: 5 }, () => ({ x: startX, y: startY })),
      pomOffset: { x: 0, y: 0 },
      pomVel: { x: 0, y: 0 },
      path: [],
      targetMarker: null,
      targetMarkerAlpha: 0,
      pendingMission: null,
      celebrateTimer: 0,
      repairTarget: null,
    };
  }

  private seedInitialGifts() {
    this.gifts = [];
    const wrapCols = ['#bf3034', '#267856', '#d9a441', '#386ca6'];
    const ribCols = ['#f5d27a', '#e04f4f', '#fff0d1', '#f5d27a'];
    const kinds: ConveyorGift['toyKind'][] = ['train', 'bear', 'block', 'nutcracker'];
    // Seed 3 waiting unwrapped boxes near start of conveyor belt
    for (let i = 0; i < 3; i++) {
      this.gifts.push({
        id: this.nextGiftId++,
        progress: 0.025 + i * 0.036,
        toyKind: kinds[i % kinds.length],
        wrapColor: wrapCols[i % wrapCols.length],
        ribbonColor: ribCols[i % ribCols.length],
        wrapped: false,
        scanned: false,
        bobOffset: i * 1.4,
      });
    }
  }

  private seedSnow() {
    this.snow = Array.from({ length: 85 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 1.2 + Math.random() * 2.4,
      speedY: 0.022 + Math.random() * 0.055,
      driftX: -0.008 - Math.random() * 0.015,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.55,
    }));
  }

  private getCompletedCount(): number {
    return Object.values(this.completed).filter(Boolean).length;
  }

  private getNextObjective(): RoomId | null {
    // Recommend natural progression order, falling back to any uncompleted room
    for (const id of ROOM_ORDER) {
      if (!this.completed[id]) return id;
    }
    return null;
  }

  private getOutputPercent(): number {
    const c = this.getCompletedCount();
    if (c === 6) return 100;
    return Math.round((c / 6) * 100);
  }

  private getGiftsPerSec(): number {
    let rate = 0;
    if (this.completed.power) rate += 1.5;
    if (this.completed.boiler) rate += 2.5;
    if (this.completed.assembly) rate += 4.5;
    if (this.completed.wrapping) rate += 5.5;
    if (this.completed.inspection) rate += 6.5;
    if (this.completed.loading) rate += 8.0;
    if (rate > 0) {
      rate += Math.sin(this.time * 1.8) * 0.3;
    }
    return Math.max(0, Math.round(rate * 10) / 10);
  }

  // ---- Public API invoked by React Shell ----

  public startGame() {
    audio.unlock();
    audio.playUiClick();
    this.phase = 'playing';
    this.cameraMode = 'follow';
    const done = this.getCompletedCount();
    audio.updateAmbience(done);
    this.showToast(done > 0 ? 'resume' : 'start', '#f2b84b');
    trackEvent(done > 0 ? 'game_resumed' : 'game_started', { lang: this.lang, completed: done }, 'run:start');
    this.emitHud();
  }

  public restartGame() {
    audio.unlock();
    audio.playUiClick();
    this.clearProgress();
    resetRunEventDedupe();
    trackEvent('game_restarted', { lang: this.lang });
    this.completed = {
      power: false,
      boiler: false,
      assembly: false,
      wrapping: false,
      inspection: false,
      loading: false,
    };
    this.activeMission = null;
    this.nearbyMission = null;
    this.phase = 'playing';
    this.cameraMode = 'follow';
    this.shiftTimeSec = 0;
    this.totalGiftsLoaded = 0;
    this.conveyorOffset = 0;
    this.giftSpawnTimer = 0;
    this.particles = [];
    this.keys.clear();
    this.joystickVec = { x: 0, y: 0 };
    this.player = this.createInitialPlayer();
    this.assistants = createInitialAssistantElves();
    this.seedInitialGifts();
    this.camX = FACTORY_CENTER.x;
    this.camY = FACTORY_CENTER.y;
    audio.updateAmbience(0);
    this.showToast('reset', '#f0ca7d');
    this.emitHud();
  }

  public togglePause() {
    audio.unlock();
    audio.playUiClick();
    if (this.phase === 'playing') {
      this.phase = 'paused';
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
    } else if (this.phase === 'mission') {
      this.closeMission();
    }
    this.emitHud();
  }

  public toggleCameraMode() {
    audio.unlock();
    audio.playUiClick();
    this.cameraMode = this.cameraMode === 'overview' ? 'follow' : 'overview';
    this.emitHud();
  }

  public toggleMute() {
    audio.unlock();
    const nextMuted = !audio.isMuted();
    audio.setMuted(nextMuted);
    try {
      window.localStorage.setItem(KEY_MUTED, nextMuted ? '1' : '0');
    } catch {
      // Ignore blocked storage
    }
    this.emitHud();
  }

  public setJoystick(dx: number, dy: number) {
    this.joystickVec.x = dx;
    this.joystickVec.y = dy;
    if (Math.hypot(dx, dy) > 0.12) {
      this.player.path = [];
      this.player.pendingMission = null;
      this.player.targetMarker = null;
    }
  }

  public navigateToRoom(roomId: RoomId) {
    audio.unlock();
    audio.playUiClick();
    const target = ROOMS[roomId].interactPos;
    this.player.path = findPath({ x: this.player.x, y: this.player.y }, target);
    this.player.targetMarker = { ...target };
    this.player.targetMarkerAlpha = 1;
    this.player.pendingMission = this.completed[roomId] ? null : roomId;
    if (this.cameraMode === 'overview') {
      this.cameraMode = 'follow';
    }
    this.emitHud();
  }

  public openMission(roomId: RoomId) {
    if (this.completed[roomId]) return;
    if (roomId === 'loading') {
      // Allow interacting anytime to inspect switches, or encourage fixing other 5 first inside the mission UI!
    }
    audio.unlock();
    audio.playUiClick();
    this.activeMission = roomId;
    this.phase = 'mission';
    this.player.path = [];
    this.player.pendingMission = null;
    this.player.anim = 'repair';
    this.player.repairTarget = roomId;
    this.keys.clear();
    this.joystickVec = { x: 0, y: 0 };
    // Face toward station
    const sp = gridToWorld(ROOMS[roomId].stationPos.x, ROOMS[roomId].stationPos.y);
    const pp = gridToWorld(this.player.x, this.player.y);
    this.player.facing = sp.x >= pp.x ? 1 : -1;
    this.emitHud();
  }

  public interactNearby() {
    if (this.phase !== 'playing') return;
    if (this.nearbyMission && !this.completed[this.nearbyMission]) {
      this.openMission(this.nearbyMission);
    }
  }

  public closeMission() {
    audio.playUiClick();
    this.activeMission = null;
    this.phase = 'playing';
    this.player.anim = 'idle';
    this.player.repairTarget = null;
    this.emitHud();
  }

  public completeMission(roomId: RoomId) {
    if (this.completed[roomId]) return;
    this.completed[roomId] = true;
    this.activeMission = null;
    this.player.repairTarget = null;
    this.screenShake = 0.85;

    // Instantly finish dressing any gifts already moving along the line so the
    // repair is visible the moment the machine comes online.
    if (roomId === 'wrapping') {
      this.gifts.forEach((g) => {
        g.wrapped = true;
      });
    }
    if (roomId === 'inspection') {
      this.gifts.forEach((g) => {
        g.scanned = true;
      });
    }

    const count = this.getCompletedCount();
    audio.updateAmbience(count);

    // Burst golden celebration sparks & confetti over the repaired room!
    const room = ROOMS[roomId];
    const wp = gridToWorld(room.stationPos.x, room.stationPos.y);
    this.spawnCelebrationBurst(wp.x, wp.y - 36, 48);

    // Celebrate assistant elf in room
    this.assistants.forEach((a) => {
      if (a.room === roomId) a.celebrateTimer = 4;
    });
    this.player.celebrateTimer = 1.6;
    this.player.anim = 'celebrate';

    this.saveProgress();
    trackEvent(
      'mission_completed',
      { mission: roomId, completed_count: count, lang: this.lang },
      `run:mission:${roomId}`
    );

    if (roomId === 'loading') {
      // Launch Santa's Sleigh Finale!!
      this.phase = 'finale';
      this.keys.clear();
      this.joystickVec = { x: 0, y: 0 };
      audio.playFinaleFanfare();
      trackEvent(
        'game_completed',
        { shift_seconds: Math.round(this.shiftTimeSec), gifts_loaded: this.totalGiftsLoaded, lang: this.lang },
        'run:complete'
      );
      this.emitHud();
      return;
    }

    audio.playMissionComplete();
    this.phase = 'playing';
    this.showToast(roomId, room.accentColor);
    this.emitHud();
  }

  private showToast(key: ToastKey, accent: string) {
    this.toast = { id: this.toastId++, key, accent };
    this.toastTimer = 4.2;
  }

  // ---- Input & Events ----

  private handleResize = () => {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    this.viewW = Math.max(320, rect ? rect.width : window.innerWidth);
    this.viewH = Math.max(240, rect ? rect.height : window.innerHeight);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(this.viewW * this.dpr);
    this.canvas.height = Math.floor(this.viewH * this.dpr);
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    const tag = target?.tagName?.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
      return;
    }
    if (this.inputBlocked || this.phase === 'finale') {
      return;
    }

    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) {
      e.preventDefault();
    }

    if (this.phase === 'title') {
      if (k === 'enter' || k === ' ') this.startGame();
      return;
    }

    if (k === 'escape' || k === 'p') {
      if (this.phase === 'mission') this.closeMission();
      else if (this.phase === 'playing' || this.phase === 'paused') this.togglePause();
      return;
    }

    if (this.phase !== 'playing') return;

    if (k === 'm' || k === 'tab') {
      this.toggleCameraMode();
      return;
    }

    if ((k === 'e' || k === ' ') && this.nearbyMission && !this.completed[this.nearbyMission]) {
      this.openMission(this.nearbyMission);
      return;
    }

    this.keys.add(k);
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      this.player.path = [];
      this.player.pendingMission = null;
      this.player.targetMarker = null;
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private screenToGrid(clientX: number, clientY: number): Vec2 {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const wx = (sx - this.viewW * 0.5) / this.zoom + this.camX;
    const wy = (sy - this.viewH * 0.5) / this.zoom + this.camY;
    return worldToGrid(wx, wy);
  }

  private handlePointerMove = (e: PointerEvent) => {
    if (this.phase !== 'playing') {
      this.hoveredRoom = null;
      return;
    }
    const g = this.screenToGrid(e.clientX, e.clientY);
    if (g.x >= 0 && g.x <= 24 && g.y >= 0 && g.y <= 16) {
      this.hoveredRoom = getRoomAt(g.x, g.y);
    } else {
      this.hoveredRoom = null;
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || this.phase !== 'playing' || this.inputBlocked) return;
    audio.unlock();

    const g = this.screenToGrid(e.clientX, e.clientY);
    // Check if clicking directly near an unrepaired machine station (generous hit area!)
    let clickedStation: RoomId | null = null;
    for (const id of ROOM_ORDER) {
      if (this.completed[id]) continue;
      const r = ROOMS[id];
      const sp = gridToWorld(r.stationPos.x, r.stationPos.y);
      const clickW = gridToWorld(g.x, g.y);
      // Include elevated machine visual height when checking clicks
      if (Math.hypot(clickW.x - sp.x, clickW.y - (sp.y - 42)) < 78) {
        clickedStation = id;
        break;
      }
    }

    if (clickedStation) {
      const dist = Math.hypot(
        this.player.x - ROOMS[clickedStation].interactPos.x,
        this.player.y - ROOMS[clickedStation].interactPos.y
      );
      if (dist <= ROOMS[clickedStation].interactRadius + 0.45) {
        this.openMission(clickedStation);
      } else {
        this.navigateToRoom(clickedStation);
      }
      return;
    }

    // Clamp destination inside factory bounds and pathfind cleanly!
    const clampedX = Math.max(0.65, Math.min(23.05, g.x));
    const clampedY = Math.max(0.65, Math.min(14.95, g.y));
    const safeGoal = resolveCollision(clampedX, clampedY, PLAYER_RADIUS);

    this.player.path = findPath({ x: this.player.x, y: this.player.y }, safeGoal);
    this.player.targetMarker = safeGoal;
    this.player.targetMarkerAlpha = 1;
    this.player.pendingMission = null;

    if (this.cameraMode === 'overview') {
      this.cameraMode = 'follow';
      this.emitHud();
    }
  };

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
  }

  public destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
  }

  // ---- Main Simulation Loop ----

  private startLoop() {
    this.lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.update(dt);
      this.draw();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number) {
    this.time += dt;

    // Gentle snow always falls across viewport
    for (let i = 0; i < this.snow.length; i++) {
      const f = this.snow[i];
      f.y += f.speedY * dt;
      f.x += f.driftX * dt;
      if (f.y > 1.05) {
        f.y = -0.05;
        f.x = Math.random();
      }
      if (f.x < -0.05) f.x = 1.05;
    }

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 2.8);
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
        this.emitHud();
      }
    }

    if (this.phase === 'paused' || this.phase === 'finale') {
      return;
    }

    if (this.phase === 'playing') {
      this.shiftTimeSec += dt;
      this.updatePlayer(dt);
    }

    this.updateConveyorAndGifts(dt);
    this.updateEnvironmentParticles(dt);
    this.updateCamera(dt);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.14) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number) {
    const p = this.player;

    if (p.celebrateTimer > 0) {
      p.celebrateTimer -= dt;
      if (p.celebrateTimer <= 0 && p.anim === 'celebrate') {
        p.anim = 'idle';
      }
    }

    // Screen-aligned input vector (WASD / Arrows / Touch Joystick)
    let sx = 0;
    let sy = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) sy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) sy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) sx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) sx += 1;

    const joyMag = Math.hypot(this.joystickVec.x, this.joystickVec.y);
    if (joyMag > 0.08) {
      sx = this.joystickVec.x;
      sy = this.joystickVec.y;
    }

    let running = this.keys.has('shift') || joyMag > 0.78;
    let moveGx = 0;
    let moveGy = 0;
    let moving = false;

    if (Math.hypot(sx, sy) > 0.08) {
      // Convert screen direction (sx, sy) into 2:1 isometric grid movement direction!
      const len = Math.min(1, Math.hypot(sx, sy));
      const nx = sx / (Math.hypot(sx, sy) || 1);
      const ny = sy / (Math.hypot(sx, sy) || 1);
      // Grid axes map to screen: gx -> (+1, +0.5), gy -> (-1, +0.5)
      // Inverse: gx = nx + 2*ny, gy = 2*ny - nx
      const gx = nx + 2 * ny;
      const gy = 2 * ny - nx;
      const gLen = Math.hypot(gx, gy) || 1;
      const baseSpeed = running ? 5.9 : 3.9;
      moveGx = (gx / gLen) * baseSpeed * len;
      moveGy = (gy / gLen) * baseSpeed * len;
      moving = true;
      p.facing = sx >= 0 ? 1 : -1;
    } else if (p.path.length > 0) {
      const next = p.path[0];
      const dx = next.x - p.x;
      const dy = next.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.24) {
        p.path.shift();
        if (p.path.length === 0) {
          p.targetMarkerAlpha = 0.35;
          if (p.pendingMission && !this.completed[p.pendingMission]) {
            const missionToOpen = p.pendingMission;
            p.pendingMission = null;
            this.openMission(missionToOpen);
            return;
          }
        }
      } else {
        const speed = dist > 2.2 ? 5.3 : 4.2;
        running = dist > 2.2;
        moveGx = (dx / dist) * speed;
        moveGy = (dy / dist) * speed;
        moving = true;
        // Compute screen facing from iso velocity
        const screenDx = moveGx - moveGy;
        if (Math.abs(screenDx) > 0.1) p.facing = screenDx >= 0 ? 1 : -1;
      }
    }

    // Inertial movement: accelerate toward the requested grid velocity and
    // decelerate smoothly so starts, turns, and stops feel natural.
    const accel = moving ? (running ? 26 : 18) : 24;
    const blend = 1 - Math.exp(-dt * accel);
    p.vx += (moveGx - p.vx) * blend;
    p.vy += (moveGy - p.vy) * blend;
    if (!moving) {
      const damping = Math.exp(-dt * 17);
      p.vx *= damping;
      p.vy *= damping;
    }

    const speed = Math.hypot(p.vx, p.vy);
    if (speed > 0.22) {
      // Sub-step movement so high sprint speed never tunnels through thin walls or door jambs
      const distStep = speed * dt;
      const subSteps = Math.max(1, Math.ceil(distStep / 0.12));
      const subDt = dt / subSteps;
      let cx = p.x;
      let cy = p.y;
      for (let s = 0; s < subSteps; s++) {
        cx += p.vx * subDt;
        cy += p.vy * subDt;
        // Soft separation from assistant elves so character walks around them naturally
        for (let a = 0; a < this.assistants.length; a++) {
          const elf = this.assistants[a];
          const adx = cx - elf.x;
          const ady = cy - elf.y;
          const aDist = Math.hypot(adx, ady);
          const minSep = 0.56;
          if (aDist < minSep && aDist > 0.0001) {
            const push = (minSep - aDist) * 0.5;
            cx += (adx / aDist) * push;
            cy += (ady / aDist) * push;
          }
        }
        const resolved = resolveCollision(cx, cy, PLAYER_RADIUS);
        cx = resolved.x;
        cy = resolved.y;
      }
      // Measure actual resolved velocity so animations & pom-pom react honestly when sliding into walls
      const actualVx = (cx - p.x) / dt;
      const actualVy = (cy - p.y) / dt;
      p.x = cx;
      p.y = cy;
      if (Math.hypot(actualVx, actualVy) < speed * 0.2 && !moving) {
        p.vx = actualVx;
        p.vy = actualVy;
      }
      const isRunning = Math.hypot(actualVx, actualVy) > 4.7;
      p.anim = p.celebrateTimer > 0 ? 'celebrate' : isRunning ? 'run' : 'walk';
      p.animTime += dt * Math.max(0.65, Math.min(1.9, speed / 3.9));

      // Face the direction the elf is actually travelling.
      const screenDx = p.vx - p.vy;
      if (Math.abs(screenDx) > 0.3) p.facing = screenDx >= 0 ? 1 : -1;

      // Surface-aware footsteps & dust puffs
      p.footstepTimer -= dt * (speed / 3.9);
      if (p.footstepTimer <= 0) {
        p.footstepTimer = isRunning ? 0.2 : 0.29;
        const room = ROOMS[getRoomAt(p.x, p.y)];
        audio.playFootstep(room.floorType, isRunning);
        const w = gridToWorld(p.x, p.y);
        this.particles.push({
          x: w.x + (Math.random() - 0.5) * 8,
          y: w.y + 2,
          z: 2,
          vx: (Math.random() - 0.5) * 14,
          vy: -6,
          vz: 14,
          size: isRunning ? 3.8 : 2.6,
          alpha: 0.35,
          life: 0,
          maxLife: 0.35,
          color: room.floorType === 'dock' ? '#eaf4ff' : '#d6be9c',
          kind: 'dust',
        });
      }
    } else if (p.celebrateTimer <= 0) {
      p.vx *= Math.exp(-dt * 14);
      p.vy *= Math.exp(-dt * 14);
      p.anim = 'idle';
    }

    // Fade click reticle
    if (p.targetMarkerAlpha > 0) {
      p.targetMarkerAlpha = Math.max(0, p.targetMarkerAlpha - dt * (p.path.length > 0 ? 0.25 : 1.8));
    }

    // Physics-lagged scarf trail
    const lead = p.scarfTrail[0];
    lead.x += (p.x - lead.x) * Math.min(1, dt * 18);
    lead.y += (p.y - lead.y) * Math.min(1, dt * 18);
    for (let i = 1; i < p.scarfTrail.length; i++) {
      const prev = p.scarfTrail[i - 1];
      const cur = p.scarfTrail[i];
      cur.x += (prev.x - cur.x) * Math.min(1, dt * 14);
      cur.y += (prev.y - cur.y) * Math.min(1, dt * 14);
    }

    // Springy hat pom-pom inertia
    const targetPomX = -(p.vx - p.vy) * 1.4;
    const targetPomY = moving ? Math.sin(p.animTime * 14) * 3 : 0;
    p.pomVel.x += (targetPomX - p.pomOffset.x) * 140 * dt;
    p.pomVel.y += (targetPomY - p.pomOffset.y) * 140 * dt;
    p.pomVel.x *= Math.pow(0.08, dt);
    p.pomVel.y *= Math.pow(0.08, dt);
    p.pomOffset.x = Math.max(-14, Math.min(14, p.pomOffset.x + p.pomVel.x * dt));
    p.pomOffset.y = Math.max(-10, Math.min(10, p.pomOffset.y + p.pomVel.y * dt));

    // Check nearest unrepaired station
    let best: RoomId | null = null;
    let bestDist = Infinity;
    for (const id of ROOM_ORDER) {
      if (this.completed[id]) continue;
      const r = ROOMS[id];
      const d = Math.hypot(p.x - r.interactPos.x, p.y - r.interactPos.y);
      if (d <= r.interactRadius && d < bestDist) {
        best = id;
        bestDist = d;
      }
    }
    this.nearbyMission = best;
  }

  private updateConveyorAndGifts(dt: number) {
    if (!this.completed.assembly) return;

    const speed = 0.055 + (this.completed.power ? 0.025 : 0) + (this.completed.boiler ? 0.025 : 0);
    this.conveyorOffset = (this.conveyorOffset + dt * speed * 1.8) % 1;

    // Spawn unwrapped toys along Assembly belt
    this.giftSpawnTimer -= dt;
    if (this.giftSpawnTimer <= 0 && this.gifts.length < 18) {
      this.giftSpawnTimer = this.completed.wrapping ? 1.1 : 1.8;
      const wrapCols = ['#bf3034', '#267856', '#d9a441', '#386ca6'];
      const ribCols = ['#f5d27a', '#e04f4f', '#fff0d1', '#f5d27a'];
      const kinds: ConveyorGift['toyKind'][] = ['train', 'bear', 'block', 'nutcracker'];
      const idx = this.nextGiftId;
      this.gifts.push({
        id: this.nextGiftId++,
        progress: 0.01,
        toyKind: kinds[idx % kinds.length],
        wrapColor: wrapCols[idx % wrapCols.length],
        ribbonColor: ribCols[idx % ribCols.length],
        wrapped: false,
        scanned: false,
        bobOffset: idx * 0.9,
      });
    }

    // Advance gifts through Wrapping Press & Scanner Arch into Sleigh!
    for (let i = this.gifts.length - 1; i >= 0; i--) {
      const g = this.gifts[i];
      g.progress += speed * dt;

      if (!g.wrapped && this.completed.wrapping && g.progress >= CONVEYOR_T_WRAPPING_PRESS) {
        g.wrapped = true;
        const wp = sampleConveyor(g.progress).pos;
        const sw = gridToWorld(wp.x, wp.y);
        for (let k = 0; k < 5; k++) {
          this.particles.push({
            x: sw.x + (Math.random() - 0.5) * 22,
            y: sw.y,
            z: 18,
            vx: (Math.random() - 0.5) * 34,
            vy: (Math.random() - 0.5) * 18,
            vz: 34 + Math.random() * 34,
            size: 2.2,
            alpha: 1,
            life: 0,
            maxLife: 0.55,
            color: k % 2 ? '#ffe7a8' : g.ribbonColor,
            kind: 'confetti',
            rotation: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 8,
          });
        }
      }
      if (!g.scanned && this.completed.inspection && g.progress >= CONVEYOR_T_SCANNER_ARCH) {
        g.scanned = true;
        const wp = sampleConveyor(g.progress).pos;
        const sw = gridToWorld(wp.x, wp.y);
        for (let k = 0; k < 6; k++) {
          this.particles.push({
            x: sw.x + (Math.random() - 0.5) * 30,
            y: sw.y,
            z: 26 + Math.random() * 20,
            vx: (Math.random() - 0.5) * 26,
            vy: (Math.random() - 0.5) * 14,
            vz: 20 + Math.random() * 28,
            size: 1.8 + Math.random() * 1.4,
            alpha: 1,
            life: 0,
            maxLife: 0.7,
            color: k % 2 ? '#5effb8' : '#b9ffe1',
            kind: 'star',
          });
        }
      }

      if (g.progress >= 1) {
        this.gifts.splice(i, 1);
        this.totalGiftsLoaded++;
      } else if (
        !this.completed.wrapping &&
        g.progress > CONVEYOR_T_ASSEMBLY_JAM + 0.25 &&
        g.progress > 0.34
      ) {
        // Queue smoothly before Wrapping room if Wrapping machine still down
        g.progress = Math.min(g.progress, 0.34 - (this.gifts.length - 1 - i) * 0.018);
      }
    }
  }

  private updateEnvironmentParticles(dt: number) {
    // 1. Power Room electrical sparks when broken
    if (!this.completed.power) {
      this.sparkSpawnTimer -= dt;
      if (this.sparkSpawnTimer <= 0) {
        this.sparkSpawnTimer = 0.2 + Math.random() * 0.4;
        const p = gridToWorld(3.85, 1.65);
        for (let i = 0; i < 4; i++) {
          this.particles.push({
            x: p.x + (Math.random() - 0.5) * 44,
            y: p.y,
            z: 95 + Math.random() * 22,
            vx: (Math.random() - 0.5) * 90,
            vy: (Math.random() - 0.5) * 40,
            vz: 40 + Math.random() * 60,
            size: 2.2 + Math.random() * 1.5,
            alpha: 1,
            life: 0,
            maxLife: 0.35 + Math.random() * 0.25,
            color: i % 2 === 0 ? '#ffd86b' : '#ff8c42',
            kind: 'spark',
          });
        }
      }
    }

    // 2. Boiler Room thick opaque steam when broken, gentle chimney puffs when fixed!
    this.steamSpawnTimer -= dt;
    if (this.steamSpawnTimer <= 0) {
      this.steamSpawnTimer = this.completed.boiler ? 0.36 : 0.1;
      const bp = gridToWorld(11.7 + (Math.random() - 0.5) * 0.9, 1.9);
      const isBroken = !this.completed.boiler;
      this.particles.push({
        x: bp.x + (Math.random() - 0.5) * 40,
        y: bp.y,
        z: isBroken ? 48 : 138,
        vx: (Math.random() - 0.5) * (isBroken ? 32 : 18) + (isBroken ? 0 : 12),
        vy: (Math.random() - 0.5) * 14,
        vz: isBroken ? 42 + Math.random() * 24 : 34 + Math.random() * 16,
        size: isBroken ? 11 + Math.random() * 12 : 7 + Math.random() * 6,
        alpha: isBroken ? 0.52 : 0.28,
        life: 0,
        maxLife: isBroken ? 1.8 + Math.random() * 0.7 : 2.1,
        color: isBroken ? '#cfd9e3' : '#f2f6fa',
        kind: 'steam',
      });
    }

    // 3. Boiler embers rising softly once fixed
    if (this.completed.boiler) {
      this.emberSpawnTimer -= dt;
      if (this.emberSpawnTimer <= 0) {
        this.emberSpawnTimer = 0.24;
        const ep = gridToWorld(11.3, 2.5);
        this.particles.push({
          x: ep.x + (Math.random() - 0.5) * 34,
          y: ep.y,
          z: 22,
          vx: (Math.random() - 0.5) * 20,
          vy: -8,
          vz: 48 + Math.random() * 26,
          size: 2.2,
          alpha: 0.95,
          life: 0,
          maxLife: 0.8 + Math.random() * 0.5,
          color: Math.random() > 0.4 ? '#ffbe4f' : '#ff6b2b',
          kind: 'ember',
        });
      }
    }

    // 4. Repair sparks while Elf Engineer is inside a mission console
    if (this.phase === 'mission' && this.player.repairTarget && Math.random() < dt * 8) {
      const pp = gridToWorld(this.player.x, this.player.y);
      this.particles.push({
        x: pp.x + this.player.facing * 20,
        y: pp.y,
        z: 26,
        vx: (Math.random() - 0.5) * 70,
        vy: -12,
        vz: 50 + Math.random() * 40,
        size: 2.4,
        alpha: 1,
        life: 0,
        maxLife: 0.42,
        color: '#ffe07d',
        kind: 'spark',
      });
    }

    // Integrate active particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      const prog = pt.life / pt.maxLife;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      if (pt.kind === 'spark' || pt.kind === 'confetti') {
        pt.vz -= 160 * dt;
      }
      if (pt.kind === 'steam') {
        pt.size += dt * 11;
      }
      if (pt.vRot) {
        pt.rotation = (pt.rotation || 0) + pt.vRot * dt;
      }
      pt.alpha = (pt.kind === 'steam' ? 0.48 : 1) * (1 - prog * prog);
    }
  }

  private spawnCelebrationBurst(wx: number, wy: number, count: number) {
    const colors = ['#ffd86b', '#e04f4f', '#42e096', '#ffffff', '#f5a94e'];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      this.particles.push({
        x: wx,
        y: wy,
        z: 40 + Math.random() * 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.45,
        vz: 80 + Math.random() * 140,
        size: 3.5 + Math.random() * 3.5,
        alpha: 1,
        life: 0,
        maxLife: 1.0 + Math.random() * 0.9,
        color: colors[i % colors.length],
        kind: i % 3 === 0 ? 'star' : 'confetti',
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 10,
      });
    }
  }

  private updateCamera(dt: number) {
    const fitOverviewZoom = Math.min(this.viewW / 2480, this.viewH / 1220) * 1.08;
    let targetX = FACTORY_CENTER.x;
    let targetY = FACTORY_CENTER.y - 35;
    let targetZoom = Math.max(0.36, Math.min(0.88, fitOverviewZoom));

    if (this.phase === 'title') {
      // Gentle living cinematic pan across the glowing snow-covered factory island
      targetX = FACTORY_CENTER.x + Math.sin(this.time * 0.18) * 120;
      targetY = FACTORY_CENTER.y - 30 + Math.cos(this.time * 0.14) * 28;
      targetZoom = Math.max(0.42, fitOverviewZoom * 1.04);
    } else if (this.phase === 'mission' && this.activeMission) {
      const r = ROOMS[this.activeMission];
      const sp = gridToWorld(r.stationPos.x, r.stationPos.y);
      targetX = sp.x;
      targetY = sp.y - 24;
      targetZoom = this.viewW < 768 ? 0.85 : 1.24;
    } else if (this.cameraMode === 'follow') {
      const pw = gridToWorld(this.player.x, this.player.y);
      const lookX = (this.player.vx - this.player.vy) * 14;
      const lookY = (this.player.vx + this.player.vy) * 6;
      targetX = pw.x + Math.max(-70, Math.min(70, lookX));
      targetY = pw.y - 28 + Math.max(-40, Math.min(40, lookY));
      targetZoom = this.viewW < 640 ? 0.72 : this.viewW < 1024 ? 0.92 : 1.08;
    }

    const smooth = 1 - Math.exp(-dt * (this.phase === 'mission' ? 4.5 : 3.8));
    this.camX += (targetX - this.camX) * smooth;
    this.camY += (targetY - this.camY) * smooth;
    this.zoom += (targetZoom - this.zoom) * smooth;
  }

  private draw() {
    this.ctx.save();
    this.ctx.scale(this.dpr, this.dpr);

    this.renderer.render(this.ctx, {
      time: this.time,
      camX: this.camX,
      camY: this.camY,
      zoom: this.zoom,
      viewW: this.viewW,
      viewH: this.viewH,
      completed: this.completed,
      completedCount: this.getCompletedCount(),
      player: this.player,
      assistants: this.assistants,
      gifts: this.gifts,
      particles: this.particles,
      snow: this.snow,
      nearbyMission: this.nearbyMission,
      hoveredRoom: this.phase === 'playing' ? this.hoveredRoom : null,
      conveyorOffset: this.conveyorOffset,
      totalGiftsLoaded: this.totalGiftsLoaded,
      nextObjective: this.getNextObjective(),
      screenShake: this.screenShake,
      lang: this.lang,
    });

    this.ctx.restore();
  }

  private emitHud() {
    this.onHudUpdate({
      phase: this.phase,
      completed: { ...this.completed },
      completedCount: this.getCompletedCount(),
      outputPercent: this.getOutputPercent(),
      giftsPerSec: this.getGiftsPerSec(),
      totalGiftsLoaded: this.totalGiftsLoaded,
      currentRoom: getRoomAt(this.player.x, this.player.y),
      nearbyMission: this.nearbyMission,
      activeMission: this.activeMission,
      cameraMode: this.cameraMode,
      muted: audio.isMuted(),
      toast: this.toast,
      shiftTimeSec: this.shiftTimeSec,
      isTouch: this.isTouch,
    });
  }
}
