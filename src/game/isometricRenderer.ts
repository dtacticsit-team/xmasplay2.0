import {
  CONVEYOR_BRIDGES,
  CONVEYOR_PATH,
  DOORWAYS,
  DoorwayDef,
  gridToWorld,
  ROOM_LAMPS,
  ROOM_ORDER,
  ROOM_PROPS,
  ROOMS,
  sampleConveyor,
  WALL_SEGMENTS,
  WALL_THICK,
} from './factoryData';
import {
  AmbientSnowflake,
  AssistantElf,
  CompletedMap,
  ConveyorGift,
  Particle,
  PlayerState,
  RoomId,
  GameLang,
  Vec2,
  WallSegment,
} from './types';
import { FinaleSprites, loadFinaleSprites } from '../components/finaleSprites';
import { TRANSLATIONS } from '../i18n/translations';

interface RenderState {
  time: number;
  camX: number;
  camY: number;
  zoom: number;
  viewW: number;
  viewH: number;
  completed: CompletedMap;
  completedCount: number;
  player: PlayerState;
  assistants: AssistantElf[];
  gifts: ConveyorGift[];
  particles: Particle[];
  snow: AmbientSnowflake[];
  nearbyMission: RoomId | null;
  hoveredRoom: RoomId | null;
  conveyorOffset: number;
  totalGiftsLoaded: number;
  nextObjective: RoomId | null;
  screenShake: number;
  lang: GameLang;
}

interface Renderable {
  depth: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

export class IsometricRenderer {
  private images: Record<string, HTMLImageElement> = {};
  private loaded: Record<string, boolean> = {};
  private patterns: Record<string, CanvasPattern | null> = {};
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;
  private giftSprites: HTMLImageElement[] = [];

  constructor() {
    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = 480;
    this.lightCanvas.height = 270;
    this.lightCtx = this.lightCanvas.getContext('2d')!;
    this.preloadAssets();
    loadFinaleSprites().then((sp: FinaleSprites) => {
      this.giftSprites = sp.gifts;
    });
  }

  private preloadAssets() {
    const manifest: Record<string, string> = {
      sky: './images/north-pole-sky.jpg',
      oak: './images/oak-floor.jpg',
      iron: './images/iron-floor.jpg',
      brick: './images/brick-wall.jpg',
      snow: './images/snow-ground.jpg',
    };
    Object.entries(manifest).forEach(([key, src]) => {
      const img = new Image();
      img.onload = () => {
        this.loaded[key] = true;
      };
      img.src = src;
      this.images[key] = img;
    });
  }

  private ensurePatterns(ctx: CanvasRenderingContext2D) {
    // True isometric-aligned wood pattern (runs diagonally down-right along X axis)
    if (!this.patterns.oak && this.loaded.oak) {
      const pat = ctx.createPattern(this.images.oak, 'repeat');
      if (pat && typeof DOMMatrix !== 'undefined') {
        const m = new DOMMatrix();
        m.scaleSelf(1, 0.5).rotateSelf(45).scaleSelf(0.26, 0.26);
        pat.setTransform(m);
      }
      this.patterns.oak = pat;
    }

    if (!this.patterns.iron && this.loaded.iron) {
      const pat = ctx.createPattern(this.images.iron, 'repeat');
      if (pat && typeof DOMMatrix !== 'undefined') {
        const m = new DOMMatrix();
        m.scaleSelf(1, 0.5).rotateSelf(45).scaleSelf(0.22, 0.22);
        pat.setTransform(m);
      }
      this.patterns.iron = pat;
    }

    if (!this.patterns.snow && this.loaded.snow) {
      const pat = ctx.createPattern(this.images.snow, 'repeat');
      if (pat && typeof DOMMatrix !== 'undefined') {
        const m = new DOMMatrix();
        m.scaleSelf(1, 0.5).rotateSelf(45).scaleSelf(0.28, 0.28);
        pat.setTransform(m);
      }
      this.patterns.snow = pat;
    }

    if (!this.patterns.brick && this.loaded.brick) {
      const pat = ctx.createPattern(this.images.brick, 'repeat');
      if (pat && typeof DOMMatrix !== 'undefined') {
        const m = new DOMMatrix();
        m.scaleSelf(0.18, 0.18);
        pat.setTransform(m);
      }
      this.patterns.brick = pat;
    }
  }

  public render(ctx: CanvasRenderingContext2D, s: RenderState) {
    this.ensurePatterns(ctx);

    const { viewW, viewH, zoom, time } = s;

    // 1. Atmospheric North Pole Sky Backdrop
    this.drawSkyBackdrop(ctx, viewW, viewH, time, s.camX, s.completedCount);

    // Subtle screen shake when machines slam / unlock
    const sx = s.screenShake > 0.01 ? (Math.random() - 0.5) * s.screenShake * 10 : 0;
    const sy = s.screenShake > 0.01 ? (Math.random() - 0.5) * s.screenShake * 8 : 0;

    ctx.save();
    ctx.translate(viewW * 0.5 + sx, viewH * 0.5 + sy);
    ctx.scale(zoom, zoom);
    ctx.translate(-s.camX, -s.camY);

    // 2. Snowy Outer Factory Apron & Cutaway Foundation
    this.drawFactoryFoundation(ctx, s);

    // 3. Textured Isometric Room Floors & Room Name Floor Plaques
    this.drawRoomFloors(ctx, s);

    // 4. Exterior Snowy Loading Ramp + Floor Mats + Power Warning Stripes
    this.drawFloorDetails(ctx, s);

    // 5. Objective compass arrow around player boots + click-to-move reticle
    this.drawPlayerFloorIndicators(ctx, s);

    // 6. Slatted Main Conveyor Belt (base plane)
    this.drawConveyorBase(ctx, s);

    // Walkable raised oak-and-brass crossover bridges over conveyor underpasses!
    this.drawConveyorCrossoverBridges(ctx);

    // 7. Collect depth-sorted 2.5D entities (sliced 3D walls, split door arches, machines, unified props, gifts, elves, sleigh)
    const drawList: Renderable[] = [];
    this.collectWalls(drawList, s);
    this.collectDoorFrames(drawList, s);
    this.collectMachinesAndProps(drawList, s);
    this.collectConveyorGifts(drawList, s);
    this.collectElves(drawList, s);
    this.collectSleighAndReindeer(drawList, s);

    drawList.sort((a, b) => a.depth - b.depth);
    for (let i = 0; i < drawList.length; i++) {
      drawList[i].draw(ctx);
    }

    // 8. World-space particles (steam, sparks, embers, confetti, dust)
    this.drawParticles(ctx, s.particles);

    // 9. Contextual Floating Brass [E] FIX Marker over active nearby machine
    this.drawFloatingPrompts(ctx, s);

    ctx.restore();

    // 10. Dynamic Offscreen Half-Res Lighting Layer (Factory goes from dark malfunctioning → warm glowing workshop!)
    this.drawLightingOverlay(ctx, s);

    // 11. Gentle foreground drifting snow over scene
    this.drawForegroundSnow(ctx, s.snow, viewW, viewH, time);

    // 12. Subtle cozy cinematic vignette
    const vig = ctx.createRadialGradient(
      viewW * 0.5,
      viewH * 0.5,
      Math.min(viewW, viewH) * 0.34,
      viewW * 0.5,
      viewH * 0.5,
      Math.max(viewW, viewH) * 0.78
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(5, 10, 20, 0.44)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  private drawSkyBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    camX: number,
    completedCount: number
  ) {
    if (this.loaded.sky) {
      const img = this.images.sky;
      const imgAspect = img.width / img.height;
      const viewAspect = w / h;
      let dw = w * 1.1;
      let dh = h * 1.1;
      if (viewAspect > imgAspect) {
        dh = dw / imgAspect;
      } else {
        dw = dh * imgAspect;
      }
      const parallax = Math.max(-24, Math.min(24, -camX * 0.025));
      const dx = (w - dw) * 0.5 + parallax;
      const dy = (h - dh) * 0.5 - 10 + Math.sin(time * 0.15) * 3;
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#071224');
      g.addColorStop(0.55, '#10243d');
      g.addColorStop(1, '#1a3347');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle twilight atmospheric wash (brightens warmly as factory reaches 100%)
    const warmShift = completedCount / 6;
    ctx.fillStyle = `rgba(6, 13, 28, ${0.34 - warmShift * 0.14})`;
    ctx.fillRect(0, 0, w, h);

    // Soft aurora shimmer pulse
    const pulse = 0.04 + Math.sin(time * 0.45) * 0.02;
    const aur = ctx.createLinearGradient(0, 0, w, h * 0.45);
    aur.addColorStop(0, `rgba(48, 214, 152, ${pulse})`);
    aur.addColorStop(0.55, `rgba(240, 195, 110, ${pulse * 0.85})`);
    aur.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aur;
    ctx.fillRect(0, 0, w, h * 0.65);
  }

  private drawIsoQuad(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    z = 0
  ) {
    const p1 = gridToWorld(x1, y1);
    const p2 = gridToWorld(x2, y1);
    const p3 = gridToWorld(x2, y2);
    const p4 = gridToWorld(x1, y2);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - z);
    ctx.lineTo(p2.x, p2.y - z);
    ctx.lineTo(p3.x, p3.y - z);
    ctx.lineTo(p4.x, p4.y - z);
    ctx.closePath();
  }

  private drawIsoBox(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    h: number,
    topFill: string | CanvasGradient | CanvasPattern,
    leftFill: string | CanvasGradient | CanvasPattern,
    rightFill: string | CanvasGradient | CanvasPattern,
    stroke?: string,
    zBase = 0
  ) {
    const p1 = gridToWorld(x1, y1); // north
    const p2 = gridToWorld(x2, y1); // east
    const p3 = gridToWorld(x2, y2); // south
    const p4 = gridToWorld(x1, y2); // west

    // Left (SW) face: p4 -> p3
    ctx.beginPath();
    ctx.moveTo(p4.x, p4.y - zBase);
    ctx.lineTo(p3.x, p3.y - zBase);
    ctx.lineTo(p3.x, p3.y - zBase - h);
    ctx.lineTo(p4.x, p4.y - zBase - h);
    ctx.closePath();
    ctx.fillStyle = leftFill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // Right (SE) face: p3 -> p2
    ctx.beginPath();
    ctx.moveTo(p3.x, p3.y - zBase);
    ctx.lineTo(p2.x, p2.y - zBase);
    ctx.lineTo(p2.x, p2.y - zBase - h);
    ctx.lineTo(p3.x, p3.y - zBase - h);
    ctx.closePath();
    ctx.fillStyle = rightFill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // Top face
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - zBase - h);
    ctx.lineTo(p2.x, p2.y - zBase - h);
    ctx.lineTo(p3.x, p3.y - zBase - h);
    ctx.lineTo(p4.x, p4.y - zBase - h);
    ctx.closePath();
    ctx.fillStyle = topFill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  }

  private drawFactoryFoundation(ctx: CanvasRenderingContext2D, _s: RenderState) {
    // Deep snowy exterior apron extending under factory + Loading Dock sleigh pad
    const x1 = -0.8;
    const y1 = -0.8;
    const x2 = 28.4;
    const y2 = 17.2;

    // Ground drop shadow under floating cutaway island
    ctx.save();
    this.drawIsoQuad(ctx, x1 + 0.2, y1 + 0.2, x2 + 0.3, y2 + 0.4, -56);
    ctx.fillStyle = 'rgba(3, 8, 18, 0.58)';
    ctx.fill();
    ctx.restore();

    // Thick rock/timber cliff base around apron
    const p2 = gridToWorld(x2, y1);
    const p3 = gridToWorld(x2, y2);
    const p4 = gridToWorld(x1, y2);

    ctx.beginPath();
    ctx.moveTo(p4.x, p4.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.lineTo(p3.x, p3.y + 42);
    ctx.lineTo(p4.x, p4.y + 42);
    ctx.closePath();
    const cliffL = ctx.createLinearGradient(0, p4.y, 0, p3.y + 42);
    cliffL.addColorStop(0, '#3a4b5d');
    cliffL.addColorStop(1, '#121b26');
    ctx.fillStyle = cliffL;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(p3.x, p3.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p2.x, p2.y + 42);
    ctx.lineTo(p3.x, p3.y + 42);
    ctx.closePath();
    const cliffR = ctx.createLinearGradient(0, p2.y, 0, p3.y + 42);
    cliffR.addColorStop(0, '#2a3747');
    cliffR.addColorStop(1, '#0d141d');
    ctx.fillStyle = cliffR;
    ctx.fill();

    // Snow surface top of island
    this.drawIsoQuad(ctx, x1, y1, x2, y2);
    ctx.fillStyle = this.patterns.snow || '#c8d9e6';
    ctx.fill();
    ctx.strokeStyle = 'rgba(235, 246, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Decorative snow-covered pine trees hugging outer perimeter of island
    const outerPines: Vec2[] = [
      { x: 2.2, y: -0.45 },
      { x: 6.4, y: -0.45 },
      { x: 14.2, y: -0.45 },
      { x: 21.8, y: -0.45 },
      { x: 26.8, y: 2.4 },
      { x: 27.2, y: 6.2 },
      { x: 26.9, y: 15.6 },
      { x: 24.4, y: 16.5 },
      { x: -0.4, y: 4.5 },
      { x: -0.4, y: 13.0 },
    ];
    outerPines.forEach((pt, idx) => {
      const wp = gridToWorld(pt.x, pt.y);
      this.drawPineTree(ctx, wp.x, wp.y, 0.72 + (idx % 3) * 0.16, true, false, 0);
    });
  }

  private drawRoomFloors(ctx: CanvasRenderingContext2D, s: RenderState) {
    // Timber sub-floor lip beneath building footprint
    const bx1 = 0.0;
    const by1 = 0.0;
    const bx2 = 23.75;
    const by2 = 15.75;
    const bp2 = gridToWorld(bx2, by1);
    const bp3 = gridToWorld(bx2, by2);
    const bp4 = gridToWorld(bx1, by2);

    ctx.beginPath();
    ctx.moveTo(bp4.x, bp4.y);
    ctx.lineTo(bp3.x, bp3.y);
    ctx.lineTo(bp3.x, bp3.y + 14);
    ctx.lineTo(bp4.x, bp4.y + 14);
    ctx.closePath();
    ctx.fillStyle = '#362316';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(bp3.x, bp3.y);
    ctx.lineTo(bp2.x, bp2.y);
    ctx.lineTo(bp2.x, bp2.y + 14);
    ctx.lineTo(bp3.x, bp3.y + 14);
    ctx.closePath();
    ctx.fillStyle = '#24170f';
    ctx.fill();

    ROOM_ORDER.forEach((id) => {
      const room = ROOMS[id];
      const { x1, y1, x2, y2 } = room.bounds;
      const done = s.completed[id];
      const hovered = s.hoveredRoom === id;

      this.drawIsoQuad(ctx, x1 - 0.18, y1 - 0.18, x2 + 0.18, y2 + 0.18);
      if (room.floorType === 'iron') {
        ctx.fillStyle = this.patterns.iron || '#39424b';
      } else {
        ctx.fillStyle = this.patterns.oak || '#7c522c';
      }
      ctx.fill();

      // Warmth tint on repaired rooms vs cool shadow on broken rooms
      this.drawIsoQuad(ctx, x1 - 0.18, y1 - 0.18, x2 + 0.18, y2 + 0.18);
      if (room.floorType === 'dock') {
        ctx.fillStyle = done ? 'rgba(245, 198, 120, 0.14)' : 'rgba(130, 165, 200, 0.12)';
      } else if (done) {
        ctx.fillStyle = 'rgba(255, 205, 125, 0.11)';
      } else {
        ctx.fillStyle = 'rgba(12, 22, 38, 0.24)';
      }
      ctx.fill();

      // Subtle brass inlay border inside each room
      this.drawIsoQuad(ctx, x1 + 0.05, y1 + 0.05, x2 - 0.05, y2 - 0.05);
      ctx.strokeStyle = done
        ? 'rgba(240, 202, 125, 0.38)'
        : hovered
          ? 'rgba(240, 202, 125, 0.52)'
          : 'rgba(200, 150, 67, 0.16)';
      ctx.lineWidth = hovered ? 2.4 : 1.3;
      ctx.stroke();

      // Room hover glow for overview clicking
      if (hovered) {
        this.drawIsoQuad(ctx, x1, y1, x2, y2);
        ctx.fillStyle = 'rgba(245, 204, 122, 0.09)';
        ctx.fill();
      }

      // Subtle recessed floor plaque naming each room
      const plaque = gridToWorld(room.center.x, room.center.y + 0.85);
      const isTa = s.lang === 'ta';
      const roomLabel = TRANSLATIONS[s.lang].rooms[id].name;
      ctx.save();
      ctx.translate(plaque.x, plaque.y);
      ctx.transform(0.866, 0.433, -0.866, 0.433, 0, 0);
      ctx.font = isTa
        ? '700 11px "Noto Sans Tamil", "Plus Jakarta Sans", sans-serif'
        : '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = done ? 'rgba(255, 229, 166, 0.56)' : 'rgba(220, 210, 195, 0.38)';
      ctx.fillText(isTa ? roomLabel : roomLabel.toUpperCase(), 0, 0);
      ctx.restore();
    });
  }

  private drawFloorDetails(ctx: CanvasRenderingContext2D, s: RenderState) {
    // Soft diagonal window moonlight / aurora shafts spilling across north-edge rooms
    const windowShafts = [
      { gx: 2.0, gy: 0.4, w: 1.8, d: 2.4 },
      { gx: 5.5, gy: 0.4, w: 1.8, d: 2.4 },
      { gx: 9.8, gy: 0.4, w: 1.8, d: 2.4 },
      { gx: 13.7, gy: 0.4, w: 1.8, d: 2.4 },
      { gx: 17.8, gy: 0.4, w: 1.8, d: 2.4 },
      { gx: 21.6, gy: 0.4, w: 1.8, d: 2.4 },
    ];
    ctx.save();
    windowShafts.forEach((ws) => {
      const pTop = gridToWorld(ws.gx, ws.gy);
      const pBot = gridToWorld(ws.gx, ws.gy + ws.d);
      const grad = ctx.createLinearGradient(pTop.x, pTop.y, pBot.x, pBot.y);
      grad.addColorStop(
        0,
        s.completed.power ? 'rgba(130, 224, 210, 0.14)' : 'rgba(110, 168, 220, 0.12)'
      );
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      this.drawIsoQuad(ctx, ws.gx - ws.w * 0.42, ws.gy, ws.gx + ws.w * 0.42, ws.gy + ws.d);
      ctx.fillStyle = grad;
      ctx.fill();
    });
    ctx.restore();

    // Brass floor power conduits connecting Dynamo outward through the factory
    const conduit = (pts: [number, number][], active: boolean) => {
      ctx.beginPath();
      pts.forEach(([gx, gy], i) => {
        const w = gridToWorld(gx, gy);
        if (i === 0) ctx.moveTo(w.x, w.y);
        else ctx.lineTo(w.x, w.y);
      });
      ctx.strokeStyle = active ? 'rgba(240, 198, 98, 0.5)' : 'rgba(72, 82, 92, 0.5)';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      if (active) {
        ctx.strokeStyle = 'rgba(120, 255, 200, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([8, 12]);
        ctx.lineDashOffset = -s.time * 28;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    };
    conduit([[3.85, 2.3], [3.85, 4.25], [11.75, 4.25], [19.55, 4.25]], s.completed.power);
    conduit([[3.85, 4.25], [3.85, 11.2]], s.completed.power);
    conduit([[11.75, 4.25], [11.75, 11.1]], s.completed.power && s.completed.boiler);

    // Warm orange furnace hearth bounce light on Boiler Room iron floor!
    if (s.completed.boiler) {
      const fp = gridToWorld(11.35, 3.35);
      const hearthGlow = ctx.createRadialGradient(fp.x, fp.y, 10, fp.x, fp.y, 130);
      const flicker = 0.28 + Math.sin(s.time * 9) * 0.06;
      hearthGlow.addColorStop(0, `rgba(255, 145, 55, ${flicker})`);
      hearthGlow.addColorStop(0.5, `rgba(255, 110, 35, ${flicker * 0.4})`);
      hearthGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hearthGlow;
      ctx.beginPath();
      ctx.ellipse(fp.x, fp.y, 130, 62, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Festive woven runner rugs derived directly from DOORWAYS single source of truth!
    const rugColors: Record<string, string> = {
      'power-assembly': 'rgba(138, 36, 40, 0.72)',
      'boiler-wrapping': 'rgba(138, 36, 40, 0.72)',
      'inspection-loading': 'rgba(28, 86, 62, 0.72)',
      'power-boiler': 'rgba(42, 66, 90, 0.62)',
      'assembly-wrapping': 'rgba(132, 46, 36, 0.66)',
      'boiler-inspection': 'rgba(34, 78, 66, 0.62)',
      'wrapping-loading': 'rgba(28, 86, 62, 0.66)',
    };
    DOORWAYS.forEach((d) => {
      const pad = 0.72;
      const col = rugColors[d.id] || 'rgba(128, 36, 38, 0.68)';
      if (d.axis === 'x') {
        this.drawIsoQuad(ctx, d.start + 0.12, d.c - pad, d.end - 0.12, d.c + pad);
      } else {
        this.drawIsoQuad(ctx, d.c - pad, d.start + 0.12, d.c + pad, d.end - 0.12);
      }
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = 'rgba(235, 194, 110, 0.56)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Inner gold border trim
      if (d.axis === 'x') {
        this.drawIsoQuad(ctx, d.start + 0.28, d.c - pad + 0.14, d.end - 0.28, d.c + pad - 0.14);
      } else {
        this.drawIsoQuad(ctx, d.c - pad + 0.14, d.start + 0.28, d.c + pad - 0.14, d.end - 0.28);
      }
      ctx.strokeStyle = 'rgba(248, 224, 160, 0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Interaction platform mats in front of each station
    ROOM_ORDER.forEach((id) => {
      const r = ROOMS[id];
      const ip = r.interactPos;
      const done = s.completed[id];
      const pulse = 0.55 + Math.sin(s.time * 4 + r.orderIndex) * 0.25;
      this.drawIsoQuad(ctx, ip.x - 0.72, ip.y - 0.54, ip.x + 0.72, ip.y + 0.54);
      ctx.fillStyle = done
        ? 'rgba(54, 186, 124, 0.18)'
        : s.nearbyMission === id
          ? `rgba(245, 202, 110, ${0.3 + pulse * 0.15})`
          : `rgba(240, 178, 72, ${0.14 + pulse * 0.09})`;
      ctx.fill();
      ctx.strokeStyle = done
        ? 'rgba(84, 224, 156, 0.68)'
        : `rgba(245, 202, 110, ${0.46 + pulse * 0.3})`;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Corner brass grommets on interaction pad
      const corners = [
        [ip.x - 0.64, ip.y - 0.46],
        [ip.x + 0.64, ip.y - 0.46],
        [ip.x + 0.64, ip.y + 0.46],
        [ip.x - 0.64, ip.y + 0.46],
      ];
      corners.forEach(([cx, cy]) => {
        const w = gridToWorld(cx, cy);
        ctx.beginPath();
        ctx.arc(w.x, w.y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = done ? '#74f5b8' : '#f2c86b';
        ctx.fill();
      });
    });

    // Snow drift dusting around Loading Dock east apron
    this.drawIsoQuad(ctx, 22.85, 8.2, 23.75, 15.2);
    ctx.fillStyle = 'rgba(225, 240, 252, 0.42)';
    ctx.fill();

    // Wooden loading ramp out toward Santa's Sleigh with plank joints
    this.drawIsoQuad(ctx, 23.2, 10.6, 25.05, 12.1);
    ctx.fillStyle = '#6c492a';
    ctx.fill();
    ctx.strokeStyle = '#c89643';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    for (let rx = 23.5; rx <= 24.85; rx += 0.34) {
      const a = gridToWorld(rx, 10.64);
      const b = gridToWorld(rx, 12.06);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = 'rgba(38, 22, 10, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  private drawConveyorCrossoverBridges(ctx: CanvasRenderingContext2D) {
    CONVEYOR_BRIDGES.forEach((b, idx) => {
      // Soft underpass shadow framing the belt tunnel underneath
      this.drawIsoQuad(ctx, b.x1 + 0.04, b.y1 + 0.04, b.x2 + 0.04, b.y2 + 0.04, -1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.fill();

      // Solid raised oak-and-brass deck slab
      this.drawIsoBox(
        ctx,
        b.x1,
        b.y1,
        b.x2,
        b.y2,
        8,
        '#7b5632',
        '#4e331b',
        '#362211',
        '#e0b35e'
      );

      // Walkable timber planks perpendicular to travel direction
      if (idx === 0) {
        // Inspection ↔ Loading (north-south walkway across horizontal belt)
        for (let by = b.y1 + 0.25; by < b.y2 - 0.1; by += 0.32) {
          const a = gridToWorld(b.x1 + 0.06, by);
          const c = gridToWorld(b.x2 - 0.06, by);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y - 8);
          ctx.lineTo(c.x, c.y - 8);
          ctx.strokeStyle = 'rgba(36, 20, 9, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        // Brass guide curb rails on west & east sides
        [b.x1 + 0.06, b.x2 - 0.06].forEach((rx) => {
          const a = gridToWorld(rx, b.y1 + 0.05);
          const c = gridToWorld(rx, b.y2 - 0.05);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y - 11);
          ctx.lineTo(c.x, c.y - 11);
          ctx.strokeStyle = '#f2cc7e';
          ctx.lineWidth = 2.6;
          ctx.stroke();
        });
      } else {
        // Wrapping ↔ Loading (east-west walkway across vertical conveyor riser)
        for (let bx = b.x1 + 0.25; bx < b.x2 - 0.1; bx += 0.32) {
          const a = gridToWorld(bx, b.y1 + 0.06);
          const c = gridToWorld(bx, b.y2 - 0.06);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y - 8);
          ctx.lineTo(c.x, c.y - 8);
          ctx.strokeStyle = 'rgba(36, 20, 9, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        // Brass guide curb rails on north & south sides
        [b.y1 + 0.06, b.y2 - 0.06].forEach((ry) => {
          const a = gridToWorld(b.x1 + 0.05, ry);
          const c = gridToWorld(b.x2 - 0.05, ry);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y - 11);
          ctx.lineTo(c.x, c.y - 11);
          ctx.strokeStyle = '#f2cc7e';
          ctx.lineWidth = 2.6;
          ctx.stroke();
        });
      }
    });
  }

  private drawPlayerFloorIndicators(ctx: CanvasRenderingContext2D, s: RenderState) {
    const p = s.player;

    // Click-to-move compass reticle
    if (p.targetMarker && p.targetMarkerAlpha > 0.02) {
      const m = gridToWorld(p.targetMarker.x, p.targetMarker.y);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.scale(1, 0.5);
      const rad = 14 + Math.sin(s.time * 8) * 3;
      ctx.strokeStyle = `rgba(245, 210, 130, ${p.targetMarkerAlpha * 0.9})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 232, 170, ${p.targetMarkerAlpha})`;
      ctx.fill();
      ctx.restore();
    }

    // Subtle brass compass chevron pointing from Elf toward nearest unrepaired mission
    if (s.nextObjective) {
      const target = ROOMS[s.nextObjective].interactPos;
      const dist = Math.hypot(target.x - p.x, target.y - p.y);
      if (dist > 2.2) {
        const pw = gridToWorld(p.x, p.y);
        const tw = gridToWorld(target.x, target.y);
        const ang = Math.atan2(tw.y - pw.y, tw.x - pw.x);
        const bob = Math.sin(s.time * 5) * 4;
        const ax = pw.x + Math.cos(ang) * (36 + bob);
        const ay = pw.y + Math.sin(ang) * (20 + bob * 0.5);
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-5, -6);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-5, 6);
        ctx.closePath();
        ctx.fillStyle = 'rgba(245, 206, 118, 0.85)';
        ctx.shadowColor = 'rgba(245, 206, 118, 0.7)';
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.restore();
      }
    }
  }

  private drawConveyorBase(ctx: CanvasRenderingContext2D, s: RenderState) {
    // Raised metal side rails & moving dark rubber/timber slats along entire spline
    const drawRail = (width: number, color: string, offsetY = 0) => {
      ctx.beginPath();
      CONVEYOR_PATH.forEach((pt, idx) => {
        const w = gridToWorld(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(w.x, w.y - 10 + offsetY);
        else ctx.lineTo(w.x, w.y - 10 + offsetY);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    };

    // Iron support trestles under the belt
    for (let i = 1; i <= 18; i++) {
      const t = i / 19;
      const sample = sampleConveyor(t);
      const w = gridToWorld(sample.pos.x, sample.pos.y);
      ctx.strokeStyle = 'rgba(28, 22, 18, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w.x - 6, w.y - 4);
      ctx.lineTo(w.x - 9, w.y + 10);
      ctx.moveTo(w.x + 6, w.y - 4);
      ctx.lineTo(w.x + 9, w.y + 10);
      ctx.stroke();
      ctx.strokeStyle = '#5d482b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w.x - 10, w.y + 10);
      ctx.lineTo(w.x + 10, w.y + 10);
      ctx.stroke();
      // Roller hub
      ctx.beginPath();
      ctx.arc(w.x, w.y - 8, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#a37c3d';
      ctx.fill();
      ctx.strokeStyle = '#2b2118';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Floor shadow
    drawRail(42, 'rgba(0,0,0,0.42)', 12);
    // Brass rail frame
    drawRail(36, '#8f6a2e', 3);
    drawRail(34, '#362d26', 0);
    // Belt surface
    drawRail(26, '#23272c', -2);

    // Moving slats
    const running = s.completed.assembly;
    const slatCount = 56;
    ctx.strokeStyle = running ? '#6a727b' : '#43474d';
    ctx.lineWidth = 2.6;
    for (let i = 0; i < slatCount; i++) {
      const t = ((i / slatCount) + (running ? s.conveyorOffset : 0)) % 1;
      const sample = sampleConveyor(t);
      const w = gridToWorld(sample.pos.x, sample.pos.y);
      const pNext = sampleConveyor(Math.min(1, t + 0.008));
      const wn = gridToWorld(pNext.pos.x, pNext.pos.y);
      const tx = wn.x - w.x;
      const ty = wn.y - w.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = (-ty / len) * 10;
      const ny = (tx / len) * 10;
      ctx.beginPath();
      ctx.moveTo(w.x - nx, w.y - ny - 12);
      ctx.lineTo(w.x + nx, w.y + ny - 12);
      ctx.stroke();
    }
  }

  private collectWalls(list: Renderable[], s: RenderState) {
    const half = WALL_THICK * 0.5;

    WALL_SEGMENTS.forEach((seg) => {
      if (seg.exterior) {
        // Back outer walls always sit behind everything inside the factory
        list.push({
          depth: seg.x1 + seg.y1 - 8,
          draw: (ctx) => this.drawExteriorWall(ctx, seg, s),
        });
        return;
      }

      // Slice interior walls into <= 0.85-tile 3D blocks so the Elf sorts with
      // razor accuracy when standing behind OR in front of ANY part of a wall!
      const len = seg.axis === 'x' ? seg.x2 - seg.x1 : seg.y2 - seg.y1;
      const slices = Math.max(1, Math.ceil(len / 0.82));
      for (let i = 0; i < slices; i++) {
        const t0 = i / slices;
        const t1 = (i + 1) / slices;
        if (seg.axis === 'x') {
          const sx1 = seg.x1 + (seg.x2 - seg.x1) * t0;
          const sx2 = seg.x1 + (seg.x2 - seg.x1) * t1;
          const midX = (sx1 + sx2) * 0.5;
          list.push({
            depth: midX + seg.y1,
            draw: (ctx) => {
              this.drawIsoBox(
                ctx,
                sx1,
                seg.y1 - half,
                sx2,
                seg.y1 + half,
                seg.height,
                this.patterns.brick || '#8a5d34',
                this.patterns.brick || '#6b3b31',
                '#4b2a23',
                'rgba(32, 18, 12, 0.55)'
              );
              // Oak wainscoting trim along lower front face
              const p4 = gridToWorld(sx1, seg.y1 + half);
              const p3 = gridToWorld(sx2, seg.y1 + half);
              ctx.beginPath();
              ctx.moveTo(p4.x, p4.y);
              ctx.lineTo(p3.x, p3.y);
              ctx.lineTo(p3.x, p3.y - 22);
              ctx.lineTo(p4.x, p4.y - 22);
              ctx.closePath();
              ctx.fillStyle = 'rgba(84, 52, 28, 0.9)';
              ctx.fill();
              // Dark shadow tint over brick to match directional lighting
              ctx.beginPath();
              ctx.moveTo(p4.x, p4.y - 22);
              ctx.lineTo(p3.x, p3.y - 22);
              ctx.lineTo(p3.x, p3.y - seg.height);
              ctx.lineTo(p4.x, p4.y - seg.height);
              ctx.closePath();
              ctx.fillStyle = 'rgba(18, 12, 14, 0.34)';
              ctx.fill();
              // Beveled brass cutaway cap plate
              this.drawIsoQuad(ctx, sx1, seg.y1 - half, sx2, seg.y1 + half, seg.height);
              ctx.fillStyle = '#5c4128';
              ctx.fill();
              ctx.strokeStyle = '#c89643';
              ctx.lineWidth = 1.4;
              ctx.stroke();
            },
          });
        } else {
          const sy1 = seg.y1 + (seg.y2 - seg.y1) * t0;
          const sy2 = seg.y1 + (seg.y2 - seg.y1) * t1;
          const midY = (sy1 + sy2) * 0.5;
          list.push({
            depth: seg.x1 + midY,
            draw: (ctx) => {
              this.drawIsoBox(
                ctx,
                seg.x1 - half,
                sy1,
                seg.x1 + half,
                sy2,
                seg.height,
                this.patterns.brick || '#8a5d34',
                '#573128',
                this.patterns.brick || '#462821',
                'rgba(28, 16, 11, 0.55)'
              );
              // Oak wainscoting trim along SE visible face
              const p3 = gridToWorld(seg.x1 + half, sy2);
              const p2 = gridToWorld(seg.x1 + half, sy1);
              ctx.beginPath();
              ctx.moveTo(p3.x, p3.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.lineTo(p2.x, p2.y - 22);
              ctx.lineTo(p3.x, p3.y - 22);
              ctx.closePath();
              ctx.fillStyle = 'rgba(60, 36, 20, 0.92)';
              ctx.fill();
              ctx.beginPath();
              ctx.moveTo(p3.x, p3.y - 22);
              ctx.lineTo(p2.x, p2.y - 22);
              ctx.lineTo(p2.x, p2.y - seg.height);
              ctx.lineTo(p3.x, p3.y - seg.height);
              ctx.closePath();
              ctx.fillStyle = 'rgba(10, 10, 18, 0.48)';
              ctx.fill();
              // Beveled brass cutaway cap plate
              this.drawIsoQuad(ctx, seg.x1 - half, sy1, seg.x1 + half, sy2, seg.height);
              ctx.fillStyle = '#4c3520';
              ctx.fill();
              ctx.strokeStyle = '#b88838';
              ctx.lineWidth = 1.4;
              ctx.stroke();
            },
          });
        }
      }

      // Garlands draped gracefully above sliced interior walls
      if (seg.hasGarland) {
        const midX = (seg.x1 + seg.x2) * 0.5;
        const midY = (seg.y1 + seg.y2) * 0.5;
        list.push({
          depth: midX + midY + 0.24,
          draw: (ctx) => this.drawGarlandSwag(ctx, seg, s, false),
        });
      }
    });
  }

  private drawExteriorWall(ctx: CanvasRenderingContext2D, seg: WallSegment, s: RenderState) {
    const p1 = gridToWorld(seg.x1, seg.y1);
    const p2 = gridToWorld(seg.x2, seg.y2);
    const h = seg.height;
    const isEast = seg.axis === 'x';

    // Wall face polygon
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p2.x, p2.y - h);
    ctx.lineTo(p1.x, p1.y - h);
    ctx.closePath();

    if (this.patterns.brick) {
      ctx.fillStyle = this.patterns.brick;
      ctx.fill();
      ctx.fillStyle = isEast ? 'rgba(20, 14, 14, 0.34)' : 'rgba(10, 10, 18, 0.5)';
      ctx.fill();
    } else {
      ctx.fillStyle = isEast ? '#6e3d33' : '#4f2c26';
      ctx.fill();
    }

    // Oak wainscoted lower trim + vertical pilasters
    const wainH = 30;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p2.x, p2.y - wainH);
    ctx.lineTo(p1.x, p1.y - wainH);
    ctx.closePath();
    ctx.fillStyle = isEast ? 'rgba(84, 52, 28, 0.9)' : 'rgba(61, 38, 22, 0.92)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - wainH);
    ctx.lineTo(p2.x, p2.y - wainH);
    ctx.strokeStyle = '#c89643';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Brass top cap rail & thick snow cornice with crystal icicles
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - h);
    ctx.lineTo(p2.x, p2.y - h);
    ctx.strokeStyle = '#d6a452';
    ctx.lineWidth = 5.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - h - 4);
    ctx.lineTo(p2.x, p2.y - h - 4);
    ctx.strokeStyle = 'rgba(232, 244, 255, 0.92)';
    ctx.lineWidth = 5;
    ctx.stroke();

    const span = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
    const count = Math.max(3, Math.floor(span * 2));
    for (let i = 0; i < count; i++) {
      const f = (i + 0.5) / count;
      const x = p1.x + (p2.x - p1.x) * f;
      const y = p1.y + (p2.y - p1.y) * f - h + 2;
      const drop = 5 + ((i * 37) % 10);
      ctx.beginPath();
      ctx.moveTo(x - 2.2, y);
      ctx.quadraticCurveTo(x, y + drop * 0.55, x, y + drop);
      ctx.quadraticCurveTo(x, y + drop * 0.55, x + 2.2, y);
      ctx.closePath();
      ctx.fillStyle = i % 3 === 0 ? 'rgba(215, 238, 252, 0.85)' : 'rgba(238, 248, 255, 0.94)';
      ctx.fill();
    }

    // Arched snow-covered factory windows revealing moonlit aurora sky
    if (seg.hasWindows) {
      const segLen = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
      const wCount = segLen > 7 ? 2 : 1;
      for (let i = 0; i < wCount; i++) {
        const f = (i + 0.5) / wCount;
        const wx = p1.x + (p2.x - p1.x) * f;
        const wy = p1.y + (p2.y - p1.y) * f;
        const slope = (p2.y - p1.y) / (p2.x - p1.x || 1);

        ctx.save();
        ctx.translate(wx, wy - 66);
        ctx.transform(1, slope, 0, 1, 0, 0);

        const winG = ctx.createLinearGradient(0, -28, 0, 22);
        winG.addColorStop(0, s.completed.power ? '#2e7d78' : '#163554');
        winG.addColorStop(0.65, s.completed.power ? '#6ec6b8' : '#4c8ca3');
        winG.addColorStop(1, '#dceef9');

        ctx.beginPath();
        ctx.moveTo(-25, 23);
        ctx.lineTo(-25, -10);
        ctx.arc(0, -10, 25, Math.PI, 0, false);
        ctx.lineTo(25, 23);
        ctx.closePath();
        ctx.fillStyle = winG;
        ctx.fill();
        ctx.strokeStyle = '#3b2416';
        ctx.lineWidth = 4.5;
        ctx.stroke();

        // Warm interior rim highlight
        ctx.strokeStyle = s.completed.power ? 'rgba(255, 224, 150, 0.55)' : 'rgba(180, 210, 235, 0.25)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Mullion grid
        ctx.strokeStyle = '#3d281a';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -35);
        ctx.lineTo(0, 23);
        ctx.moveTo(-25, -2);
        ctx.lineTo(25, -2);
        ctx.stroke();

        // Drifting snow pile on sill
        ctx.fillStyle = '#eaf4fc';
        ctx.beginPath();
        ctx.ellipse(0, 23, 27, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    // Overhead brass conduit steam pipe along exterior brick
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - h + 18);
    ctx.lineTo(p2.x, p2.y - h + 18);
    ctx.strokeStyle = s.completed.boiler ? '#d89b48' : '#7b6345';
    ctx.lineWidth = 6.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - h + 16);
    ctx.lineTo(p2.x, p2.y - h + 16);
    ctx.strokeStyle = s.completed.boiler ? '#ffe09b' : '#a88a63';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    if (seg.hasGarland) {
      this.drawGarlandSwag(ctx, seg, s, true);
    }
  }

  private drawGarlandSwag(
    ctx: CanvasRenderingContext2D,
    seg: WallSegment,
    s: RenderState,
    exterior: boolean
  ) {
    const p1 = gridToWorld(seg.x1, seg.y1);
    const p2 = gridToWorld(seg.x2, seg.y2);
    const h = seg.height;
    const lightsOn = s.completed.power;
    const sag = exterior ? 20 : 11;
    const baseOff = exterior ? h - 10 : h - 4;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - baseOff);
    ctx.quadraticCurveTo(
      (p1.x + p2.x) * 0.5,
      (p1.y + p2.y) * 0.5 - baseOff + sag,
      p2.x,
      p2.y - baseOff
    );
    ctx.strokeStyle = '#1d4d35';
    ctx.lineWidth = exterior ? 9.5 : 8;
    ctx.lineCap = 'round';
    ctx.stroke();

    const bulbs = exterior ? 8 : 5;
    for (let b = 1; b < bulbs; b++) {
      const t = b / bulbs;
      const bx = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * ((p1.x + p2.x) * 0.5) + t * t * p2.x;
      const by =
        (1 - t) * (1 - t) * (p1.y - baseOff) +
        2 * (1 - t) * t * ((p1.y + p2.y) * 0.5 - baseOff + sag) +
        t * t * (p2.y - baseOff);
      const col = ['#ffd56b', '#ff595e', '#4ce0a0'][b % 3];
      const twinkle = lightsOn ? 0.72 + Math.sin(s.time * 4.5 + b * 1.3) * 0.28 : 0.16;
      ctx.beginPath();
      ctx.arc(bx, by + 2, lightsOn ? 3.8 : 2.6, 0, Math.PI * 2);
      ctx.fillStyle = lightsOn ? col : '#3d4650';
      ctx.globalAlpha = lightsOn ? twinkle : 0.9;
      ctx.fill();
      if (lightsOn) {
        ctx.beginPath();
        ctx.arc(bx, by + 2, 10, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.24 * twinkle;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  private collectMachinesAndProps(list: Renderable[], s: RenderState) {
    // Power Room: Dynamo Switchboard & Spinning Brass Coil
    list.push({
      depth: 3.85 + 2.32,
      draw: (ctx) => this.drawPowerDynamo(ctx, s),
    });

    // Boiler Room: Massive Copper Coal Furnace, Chimneys, Pressure Gauge & 3 Valves
    list.push({
      depth: 11.75 + 2.58,
      draw: (ctx) => this.drawBoilerFurnace(ctx, s),
    });

    // Assembly Room: 4 Jam Objects on Belt (when broken)
    if (!s.completed.assembly) {
      list.push({
        depth: 4.8 + 13.15,
        draw: (ctx) => this.drawAssemblyJam(ctx, s),
      });
    }

    // Wrapping Room: Split Stamping Press pillars + overhead reciprocating gantry!
    list.push({
      depth: 11.75 + 12.56,
      draw: (ctx) => {
        this.drawIsoBox(ctx, 11.08, 12.1, 12.42, 12.56, 86, '#483b36', '#2e2420', '#211917', '#c49442');
      },
    });
    list.push({
      depth: 11.75 + 13.8,
      draw: (ctx) => {
        this.drawIsoBox(ctx, 11.08, 13.34, 12.42, 13.8, 86, '#483b36', '#2e2420', '#211917', '#c49442');
      },
    });
    list.push({
      depth: 11.75 + 13.86,
      draw: (ctx) => this.drawWrappingPressOverhead(ctx, s),
    });

    // Inspection Room: CRT Oscilloscope Console + Split Optical Scanner Arch (east of bridge!)
    list.push({
      depth: 19.6 + 2.48,
      draw: (ctx) => this.drawInspectionConsole(ctx, s),
    });
    list.push({
      depth: 21.1 + 5.18,
      draw: (ctx) => {
        this.drawIsoBox(ctx, 20.68, 4.88, 21.52, 5.18, 76, '#5a6b73', '#364247', '#252e33', '#c89643');
      },
    });
    list.push({
      depth: 21.1 + 6.16,
      draw: (ctx) => {
        this.drawIsoBox(ctx, 20.68, 5.86, 21.52, 6.16, 76, '#5a6b73', '#364247', '#252e33', '#c89643');
      },
    });
    list.push({
      depth: 21.1 + 6.22,
      draw: (ctx) => this.drawScannerArchOverhead(ctx, s),
    });

    // Loading Dock: Launch Pedestal
    list.push({
      depth: 20.45 + 10.78,
      draw: (ctx) => this.drawLoadingPedestal(ctx, s),
    });

    this.collectRoomProps(list, s);
    this.collectHangingLamps(list, s);
  }

  private collectDoorFrames(list: Renderable[], s: RenderState) {
    const half = WALL_THICK * 0.5;
    const height = 56; // Generous overhead clearance above Elf's hat!

    const drawPost = (ctx: CanvasRenderingContext2D, gx: number, gy: number) => {
      // Brass-capped masonry jamb tucked strictly flush against wall edge so opening stays wide!
      this.drawIsoBox(ctx, gx - half, gy - half, gx + half, gy + half, height, '#c9a15b', '#7d5a26', '#573c16', '#2f1e0a');
      this.drawIsoBox(ctx, gx - 0.19, gy - 0.19, gx + 0.19, gy + 0.19, 5, '#f0ca7d', '#b5853a', '#8a5d19', '#3a270e', height);
      // Warm tiny brass sconce lantern on inner face of jamb
      if (s.completed.power) {
        const lp = gridToWorld(gx, gy);
        ctx.beginPath();
        ctx.arc(lp.x, lp.y - height * 0.52, 3.0, 0, Math.PI * 2);
        ctx.fillStyle = '#ffe99d';
        ctx.fill();
      }
    };

    const drawHeaderPlaque = (ctx: CanvasRenderingContext2D, center: Vec2, label: string, width = 72) => {
      ctx.save();
      ctx.translate(center.x, center.y - height - 26);
      ctx.strokeStyle = '#6d542e';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-20, -6);
      ctx.lineTo(-20, 4);
      ctx.moveTo(20, -6);
      ctx.lineTo(20, 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-width * 0.5, -10, width, 20, 4);
      ctx.fillStyle = 'rgba(22, 38, 30, 0.94)';
      ctx.fill();
      ctx.strokeStyle = s.completed.power ? '#f2c977' : '#a88342';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#f6e7c6';
      ctx.font = '800 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0.5);
      ctx.restore();
    };

    DOORWAYS.forEach((d: DoorwayDef) => {
      if (d.axis === 'x') {
        const pAx = d.start - half * 0.5;
        const pBx = d.end + half * 0.5;
        list.push({ depth: pAx + d.c + 0.04, draw: (ctx) => drawPost(ctx, pAx, d.c) });
        list.push({ depth: pBx + d.c + 0.04, draw: (ctx) => drawPost(ctx, pBx, d.c) });
        list.push({
          depth: pBx + d.c + 0.14,
          draw: (ctx) => {
            this.drawIsoBox(ctx, pAx - 0.08, d.c - half, pBx + 0.08, d.c + half, 7, '#d8ab5b', '#9a7132', '#6d4c1c', '#2f1e0a', height);
            if (s.completed.power) {
              const p1 = gridToWorld(d.start, d.c);
              const p2 = gridToWorld(d.end, d.c);
              for (let b = 0; b < 5; b++) {
                const t = (b + 0.5) / 5;
                const bx = p1.x + (p2.x - p1.x) * t;
                const by = p1.y + (p2.y - p1.y) * t - height + 1;
                const col = ['#ffd56b', '#ff6464', '#4ef0a6'][b % 3];
                const tw = 0.72 + Math.sin(s.time * 4.5 + b) * 0.28;
                ctx.beginPath();
                ctx.arc(bx, by, 3, 0, Math.PI * 2);
                ctx.fillStyle = col;
                ctx.globalAlpha = tw;
                ctx.fill();
                ctx.globalAlpha = 1;
              }
            }
            drawHeaderPlaque(ctx, gridToWorld((d.start + d.end) * 0.5, d.c), d.label, 74);
          },
        });
      } else {
        const pAy = d.start - half * 0.5;
        const pBy = d.end + half * 0.5;
        list.push({ depth: d.c + pAy + 0.04, draw: (ctx) => drawPost(ctx, d.c, pAy) });
        list.push({ depth: d.c + pBy + 0.04, draw: (ctx) => drawPost(ctx, d.c, pBy) });
        list.push({
          depth: d.c + pBy + 0.14,
          draw: (ctx) => {
            this.drawIsoBox(ctx, d.c - half, pAy - 0.08, d.c + half, pBy + 0.08, 7, '#d8ab5b', '#9a7132', '#6d4c1c', '#2f1e0a', height);
            if (s.completed.power) {
              const p1 = gridToWorld(d.c, d.start);
              const p2 = gridToWorld(d.c, d.end);
              for (let b = 0; b < 5; b++) {
                const t = (b + 0.5) / 5;
                const bx = p1.x + (p2.x - p1.x) * t;
                const by = p1.y + (p2.y - p1.y) * t - height + 1;
                const col = ['#ffd56b', '#ff6464', '#4ef0a6'][b % 3];
                const tw = 0.72 + Math.sin(s.time * 4.5 + b) * 0.28;
                ctx.beginPath();
                ctx.arc(bx, by, 3, 0, Math.PI * 2);
                ctx.fillStyle = col;
                ctx.globalAlpha = tw;
                ctx.fill();
                ctx.globalAlpha = 1;
              }
            }
            drawHeaderPlaque(ctx, gridToWorld(d.c, (d.start + d.end) * 0.5), d.label, 68);
          },
        });
      }
    });

    // Small brass-rimmed wall tunnels where the conveyor belt crosses through brick dividers
    const portals: { axis: 'x' | 'y'; x: number; y: number }[] = [
      { axis: 'y', x: 7.75, y: 12.95 },
      { axis: 'y', x: 15.75, y: 12.95 },
      { axis: 'x', x: 17.35, y: 7.75 },
      { axis: 'x', x: 22.25, y: 7.75 },
    ];
    portals.forEach((pt) => {
      list.push({
        depth: pt.x + pt.y + 0.22,
        draw: (ctx) => {
          if (pt.axis === 'y') {
            this.drawIsoBox(ctx, pt.x - 0.24, pt.y - 0.44, pt.x + 0.24, pt.y + 0.44, 30, '#3a2a1c', '#201811', '#140f0b', '#c89643');
            this.drawIsoBox(ctx, pt.x - 0.22, pt.y - 0.42, pt.x + 0.22, pt.y + 0.42, 4, '#d8ab5b', '#a87d32', '#755218', '#33200a', 30);
          } else {
            this.drawIsoBox(ctx, pt.x - 0.44, pt.y - 0.24, pt.x + 0.44, pt.y + 0.24, 30, '#3a2a1c', '#201811', '#140f0b', '#c89643');
            this.drawIsoBox(ctx, pt.x - 0.42, pt.y - 0.22, pt.x + 0.42, pt.y + 0.22, 4, '#d8ab5b', '#a87d32', '#755218', '#33200a', 30);
          }
        },
      });
    });
  }

  private collectHangingLamps(list: Renderable[], s: RenderState) {
    ROOM_LAMPS.forEach((lamp) => {
      const lit = s.completed.power || s.completed[lamp.room];
      list.push({
        depth: lamp.x + lamp.y - 0.55,
        draw: (ctx) => this.drawHangingLamp(ctx, lamp.x, lamp.y, lit, s.completed[lamp.room], s.time),
      });
    });
  }

  private drawHangingLamp(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    lit: boolean,
    roomDone: boolean,
    time: number
  ) {
    const p = gridToWorld(gx, gy);
    const flicker = lit ? 0.9 + Math.sin(time * 7 + gx * 2.1) * 0.1 : 0.1;

    // Chain from the unseen ceiling
    ctx.strokeStyle = '#4a3a28';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 148);
    ctx.lineTo(p.x, p.y - 98);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 142 + i * 9, 2.4, 3.6, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#6f5a3c';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Brass pendant shade
    const shade = ctx.createLinearGradient(p.x - 26, p.y - 106, p.x + 26, p.y - 84);
    shade.addColorStop(0, lit ? '#e7bb6c' : '#6a5a43');
    shade.addColorStop(0.5, lit ? '#b07f34' : '#4d4231');
    shade.addColorStop(1, lit ? '#6f4c19' : '#332c22');
    ctx.beginPath();
    ctx.moveTo(p.x - 27, p.y - 102);
    ctx.quadraticCurveTo(p.x - 20, p.y - 80, p.x - 8, p.y - 78);
    ctx.lineTo(p.x + 8, p.y - 78);
    ctx.quadraticCurveTo(p.x + 20, p.y - 80, p.x + 27, p.y - 102);
    ctx.quadraticCurveTo(p.x, p.y - 114, p.x - 27, p.y - 102);
    ctx.closePath();
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.strokeStyle = '#2c1f10';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Bulb glow + bulb
    const glow = ctx.createRadialGradient(p.x, p.y - 75, 0, p.x, p.y - 75, lit ? 56 : 16);
    glow.addColorStop(0, lit ? `rgba(255, 231, 160, ${0.52 * flicker})` : 'rgba(100, 108, 118, 0.1)');
    glow.addColorStop(0.5, lit ? `rgba(255, 190, 100, ${0.2 * flicker})` : 'rgba(80, 90, 100, 0.04)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 75, lit ? 56 : 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(p.x, p.y - 76, 5.2, 6.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = lit ? `rgba(255, 242, 190, ${0.85 + flicker * 0.15})` : '#3a3a34';
    ctx.fill();
    ctx.strokeStyle = lit ? '#fff3c8' : '#57564c';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Hanging lamp pulls a soft cone of light down to the floor.
    if (lit) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const cone = ctx.createLinearGradient(p.x, p.y - 78, p.x, p.y + 16);
      cone.addColorStop(0, `rgba(255, 214, 130, ${0.13 * flicker})`);
      cone.addColorStop(1, 'rgba(255, 190, 110, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(p.x - 7, p.y - 78);
      ctx.lineTo(p.x + 7, p.y - 78);
      ctx.lineTo(p.x + 46, p.y + 18);
      ctx.lineTo(p.x - 46, p.y + 18);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // A tiny restored-room brass star on the shade
    if (roomDone) {
      ctx.fillStyle = 'rgba(255, 240, 186, 0.85)';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 90, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private collectRoomProps(list: Renderable[], s: RenderState) {
    // Render EVERY solid prop directly from ROOM_PROPS single source of truth so
    // artwork and collision boundaries match 1:1 with exact base-edge depth sorting!
    ROOM_PROPS.forEach((prop) => {
      switch (prop.kind) {
        case 'crate':
          list.push({
            depth: prop.x + prop.w + prop.y + prop.d - 0.1,
            draw: (ctx) => this.drawCrate(ctx, prop.x, prop.y, prop.w, prop.d, prop.h, prop.accent),
          });
          break;
        case 'barrel':
          list.push({
            depth: prop.x + prop.y + 0.28,
            draw: (ctx) => this.drawBarrel(ctx, prop.x, prop.y, prop.h),
          });
          break;
        case 'coal':
          list.push({
            depth: prop.x + prop.y + 0.32,
            draw: (ctx) => this.drawCoalPile(ctx, prop.x, prop.y),
          });
          break;
        case 'paperRack':
          list.push({
            depth: prop.x + prop.y + 0.25,
            draw: (ctx) => this.drawPaperRack(ctx, prop.x, prop.y, s.completed.wrapping),
          });
          break;
        case 'rope':
          list.push({
            depth: prop.x + prop.y + 0.12,
            draw: (ctx) => this.drawRopeCoil(ctx, prop.x, prop.y),
          });
          break;
        case 'workbench':
          list.push({
            depth: prop.x2 + prop.y2 - 0.05,
            draw: (ctx) => this.drawToyWorkbench(ctx, prop.x1, prop.y1, prop.x2, prop.y2, prop.h),
          });
          break;
        case 'tree':
          list.push({
            depth: prop.x + prop.y + 0.3,
            draw: (ctx) => {
              const w = gridToWorld(prop.x, prop.y);
              this.drawPineTree(
                ctx,
                w.x,
                w.y,
                prop.scale,
                false,
                s.completed.power || s.completed.wrapping,
                s.time
              );
            },
          });
          break;
        case 'giftStack':
          list.push({
            depth: prop.x + prop.y + 0.45,
            draw: (ctx) =>
              this.drawGiftStack(ctx, prop.x, prop.y, prop.alwaysRibbon || s.completed.wrapping),
          });
          break;
        case 'signalTower':
          list.push({
            depth: prop.x + prop.y + 0.22,
            draw: (ctx) => this.drawSignalTower(ctx, prop.x, prop.y, s),
          });
          break;
      }
    });

    // Wall-mounted decorative props (anchored flush on solid brick between windows, no floor collision)
    list.push({
      depth: 0.4 + 11.4,
      draw: (ctx) => this.drawPegboard(ctx, 0.25, 11.15, 1.5, 1.25, 'TOY TOOLS'),
    });
    list.push({
      depth: 21.1 + 3.9,
      draw: (ctx) => this.drawQCSign(ctx, 21.1, 3.9, s.completed.inspection),
    });
  }

  private drawCrate(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    w: number,
    d: number,
    h: number,
    accent: string
  ) {
    const woodTop = ctx.createLinearGradient(0, 0, 1, 1);
    woodTop.addColorStop(0, accent);
    woodTop.addColorStop(1, '#7d552d');
    this.drawIsoBox(
      ctx,
      gx,
      gy,
      gx + w,
      gy + d,
      h,
      woodTop,
      '#6c4a26',
      '#4a3018',
      '#2d1c0d'
    );
    // Visible front face plank seams
    const south = gridToWorld(gx + w, gy + d);
    const east = gridToWorld(gx + w, gy);
    for (let i = 1; i < 3; i++) {
      const y = south.y - (h * i) / 3;
      ctx.beginPath();
      ctx.moveTo(south.x - w * 42 * 0.5, y);
      ctx.lineTo(south.x, y);
      ctx.strokeStyle = 'rgba(35, 21, 10, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Brass corner brackets
    const corners = [
      { x: south.x - w * 21, y: south.y - h },
      { x: south.x, y: south.y - h },
      { x: south.x - w * 21, y: south.y - 2 },
    ];
    corners.forEach((c) => {
      ctx.fillStyle = '#d8ab5b';
      ctx.fillRect(c.x - 2, c.y - 2, 4, 4);
    });
    // Stencil mark
    ctx.save();
    ctx.translate(south.x - w * 11, south.y - h * 0.55);
    ctx.transform(0.866, 0.433, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(247, 232, 196, 0.62)';
    ctx.font = '700 7px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NP', 0, 0);
    ctx.restore();
    void east;
  }

  private drawBarrel(ctx: CanvasRenderingContext2D, gx: number, gy: number, h: number) {
    const p = gridToWorld(gx, gy);
    const w = 15;
    const body = ctx.createLinearGradient(p.x - w, p.y, p.x + w, p.y);
    body.addColorStop(0, '#3f2a16');
    body.addColorStop(0.35, '#76512b');
    body.addColorStop(0.65, '#8a6236');
    body.addColorStop(1, '#382410');
    ctx.beginPath();
    ctx.moveTo(p.x - w, p.y);
    ctx.lineTo(p.x - w + 1.5, p.y - h);
    ctx.ellipse(p.x, p.y - h, w - 1.5, (w - 1.5) * 0.5, 0, Math.PI, 0);
    ctx.lineTo(p.x + w, p.y);
    ctx.ellipse(p.x, p.y, w, w * 0.5, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fillStyle = body;
    ctx.fill();
    ctx.strokeStyle = '#2a1a0c';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Iron hoops
    [0.22, 0.62].forEach((f) => {
      const y = p.y - h * f;
      ctx.beginPath();
      ctx.ellipse(p.x, y, w - 1, (w - 1) * 0.5, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#a88a5d';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    // Lid
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - h, w - 1.5, (w - 1.5) * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#6b4b2a';
    ctx.fill();
    ctx.strokeStyle = '#3a2714';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  private drawCoalPile(ctx: CanvasRenderingContext2D, gx: number, gy: number) {
    const p = gridToWorld(gx, gy);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 28, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fill();
    for (let i = 0; i < 16; i++) {
      const a = i * 2.399;
      const r = Math.sqrt(i / 16) * 22;
      const x = p.x + Math.cos(a) * r;
      const y = p.y - Math.abs(Math.sin(a)) * 8 + 2;
      const s = 3 + (i % 3);
      ctx.beginPath();
      ctx.arc(x, y, s, 0, Math.PI * 2);
      ctx.fillStyle = i % 4 === 0 ? '#3c4149' : '#23262c';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - s * 0.3, y - s * 0.35, s * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(160, 170, 180, 0.24)';
      ctx.fill();
    }
    // Shovel leaning on the pile
    ctx.strokeStyle = '#8a6a3d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(p.x + 12, p.y - 6);
    ctx.lineTo(p.x + 20, p.y - 38);
    ctx.stroke();
    ctx.fillStyle = '#8e969e';
    ctx.beginPath();
    ctx.moveTo(p.x + 8, p.y - 6);
    ctx.lineTo(p.x + 17, p.y - 9);
    ctx.lineTo(p.x + 16, p.y - 2);
    ctx.closePath();
    ctx.fill();
  }

  private drawPegboard(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    w: number,
    _h: number,
    label: string
  ) {
    const a = gridToWorld(gx, gy);
    const b = gridToWorld(gx, gy + w);
    const yBot = 36;
    const boardH = 38;
    // Board face anchored directly in the brick wall plane above wainscoting
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - yBot);
    ctx.lineTo(b.x, b.y - yBot);
    ctx.lineTo(b.x, b.y - yBot - boardH);
    ctx.lineTo(a.x, a.y - yBot - boardH);
    ctx.closePath();
    ctx.fillStyle = '#4e3520';
    ctx.fill();
    ctx.strokeStyle = '#c89643';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Properly angled peg holes & hung tools
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        const t = (col + 0.5) / 5;
        const x = a.x + (b.x - a.x) * t;
        const baseY = a.y + (b.y - a.y) * t;
        const y = baseY - yBot - boardH + 11 + row * 9;
        ctx.beginPath();
        ctx.arc(x, y, 1.2, 0, Math.PI * 2);
        ctx.fillStyle = '#25170c';
        ctx.fill();
      }
    }
    const drawHungTool = (t: number, color: string, len: number) => {
      const x = a.x + (b.x - a.x) * t;
      const baseY = a.y + (b.y - a.y) * t - yBot - boardH + 12;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, baseY + len);
      ctx.stroke();
    };
    drawHungTool(0.22, '#cfd6dc', 18);
    drawHungTool(0.45, '#d9a441', 15);
    drawHungTool(0.68, '#b8423a', 19);
    drawHungTool(0.84, '#cfd6dc', 14);

    // Subtle brass header tag aligned with the wall slope
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5 - yBot - boardH + 6;
    ctx.save();
    ctx.translate(mx, my);
    ctx.transform(1, -0.5, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(247, 229, 185, 0.85)';
    ctx.font = '700 6px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }

  private drawPaperRack(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    lit: boolean
  ) {
    const p = gridToWorld(gx, gy);
    const rollColors = ['#b83234', '#267856', '#d9a441', '#386ca6'];
    rollColors.forEach((c, i) => {
      const x = p.x - 18 + i * 11;
      const h = 38 + (i % 2) * 8;
      ctx.fillStyle = '#4a3019';
      ctx.fillRect(x - 4, p.y - 6, 8, 6);
      ctx.fillStyle = c;
      ctx.fillRect(x - 3.5, p.y - h, 7, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - 1.4, p.y - h + 2);
      ctx.lineTo(x - 1.4, p.y - 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, p.y - h, 3.6, 1.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
      ctx.strokeStyle = '#2a1a0c';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, p.y - h, 1.4, 0.7, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#3b2a1a';
      ctx.fill();
    });
    if (lit) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(p.x, p.y - 18, 0, p.x, p.y - 18, 42);
      g.addColorStop(0, 'rgba(255, 210, 130, 0.18)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(p.x - 42, p.y - 60, 84, 60);
      ctx.restore();
    }
  }

  private drawQCSign(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    lit: boolean
  ) {
    const p = gridToWorld(gx, gy);
    ctx.strokeStyle = '#5a4428';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 116);
    ctx.lineTo(p.x, p.y - 96);
    ctx.stroke();
    ctx.save();
    ctx.translate(p.x, p.y - 88);
    ctx.beginPath();
    ctx.roundRect(-22, -10, 44, 20, 3);
    ctx.fillStyle = '#2f4a3c';
    ctx.fill();
    ctx.strokeStyle = lit ? '#7df0b8' : '#b58c4a';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = lit ? '#8fffc7' : '#e9d4a6';
    ctx.font = '800 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('QC PASS', 0, 0.5);
    ctx.restore();
  }

  private drawRopeCoil(ctx: CanvasRenderingContext2D, gx: number, gy: number) {
    const p = gridToWorld(gx, gy);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - i * 2.4, 16 - i * 2.4, (16 - i * 2.4) * 0.45, 0, 0, Math.PI * 2);
      ctx.strokeStyle = i % 2 ? '#b79a6b' : '#9d8256';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }

  private drawGear(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    outerR: number,
    teeth: number,
    angle: number,
    color: string
  ) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.beginPath();
    const innerR = outerR * 0.78;
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.25) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.75) / teeth) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#36220a';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, outerR * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = '#2b2219';
    ctx.fill();
    ctx.strokeStyle = '#f2c97a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  private drawPowerDynamo(ctx: CanvasRenderingContext2D, s: RenderState) {
    const fixed = s.completed.power;
    // Main cast-iron switchboard cabinet
    this.drawIsoBox(
      ctx,
      2.4,
      1.0,
      5.3,
      2.3,
      68,
      '#4f5a63',
      '#2c343d',
      '#1e242b',
      '#b8924d'
    );
    // Top copper busbar deck
    this.drawIsoBox(ctx, 2.7, 1.25, 4.9, 2.05, 16, '#c78a45', '#8c5a26', '#694017', '#f0ca7d', 68);
    // Snow dusting on the dynamo roof
    const powerSnow = gridToWorld(3.8, 1.65);
    ctx.beginPath();
    ctx.ellipse(powerSnow.x, powerSnow.y - 87, 21, 6.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(232, 244, 255, 0.72)';
    ctx.fill();

    const center = gridToWorld(3.85, 1.65);
    // Spinning flywheel brass gear mounted on side
    const gearPos = gridToWorld(5.32, 1.68);
    this.drawGear(
      ctx,
      gearPos.x + 2,
      gearPos.y - 34,
      22,
      10,
      fixed ? s.time * 2.6 : Math.sin(s.time * 12) * 0.03,
      fixed ? '#dfb055' : '#78623d'
    );

    // Dual glass tesla coils
    [-34, 28].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(center.x + ox, center.y - 84);
      ctx.lineTo(center.x + ox, center.y - 118);
      ctx.strokeStyle = fixed ? '#f5cf7a' : '#6c6860';
      ctx.lineWidth = 8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(center.x + ox, center.y - 122, 10, 0, Math.PI * 2);
      ctx.fillStyle = fixed ? '#6bf5c2' : '#4a3d33';
      ctx.fill();
      if (fixed) {
        ctx.beginPath();
        ctx.arc(center.x + ox, center.y - 122, 22, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(107, 245, 194, 0.28)';
        ctx.fill();
      }
    });

    // Live electrical arc between coils!
    ctx.beginPath();
    ctx.moveTo(center.x - 24, center.y - 122);
    for (let i = 1; i < 6; i++) {
      const fx = -24 + i * 9;
      const jitter = (Math.random() - 0.5) * (fixed ? 8 : 16);
      ctx.lineTo(center.x + fx, center.y - 122 + jitter);
    }
    ctx.lineTo(center.x + 18, center.y - 122);
    ctx.strokeStyle = fixed ? '#8affd4' : Math.sin(s.time * 19) > 0.2 ? '#ffbf59' : 'rgba(255,100,60,0.25)';
    ctx.lineWidth = fixed ? 2.8 : 2.1;
    ctx.stroke();

    // Terminal panel on front face showing 4 wire status dots
    const panel = gridToWorld(3.9, 2.34);
    const wireColors = ['#e04f4f', '#4287f5', '#34c77b', '#f2b84b'];
    wireColors.forEach((c, idx) => {
      ctx.beginPath();
      ctx.arc(panel.x - 28 + idx * 18, panel.y - 32 + idx * 9, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = fixed ? c : '#3d2828';
      ctx.fill();
      ctx.strokeStyle = '#f0ca7d';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    // Status Beacon
    const blink = fixed || Math.sin(s.time * 6) > 0;
    ctx.beginPath();
    ctx.arc(center.x, center.y - 96, 7, 0, Math.PI * 2);
    ctx.fillStyle = fixed ? '#45e59d' : blink ? '#ff5142' : '#571915';
    ctx.fill();
  }

  private drawBoilerFurnace(ctx: CanvasRenderingContext2D, s: RenderState) {
    const fixed = s.completed.boiler;
    // Heavy iron hearth base
    this.drawIsoBox(ctx, 9.85, 1.0, 13.6, 2.55, 76, '#573a2c', '#3c2920', '#2b1c16', '#b57b42');
    // Copper boiler dome cylinder top
    const top = gridToWorld(11.7, 1.8);
    ctx.beginPath();
    ctx.ellipse(top.x, top.y - 78, 52, 26, 0, 0, Math.PI * 2);
    ctx.fillStyle = fixed ? '#c77f3c' : '#6e523a';
    ctx.fill();
    ctx.strokeStyle = '#f2c179';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Snow cap on the copper boiler dome
    ctx.beginPath();
    ctx.ellipse(top.x - 2, top.y - 84, 33, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(236, 246, 255, 0.82)';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(top.x - 12, top.y - 81, 15, 4.5, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fill();

    // Twin tall brass smokestacks
    [-34, 34].forEach((ox) => {
      ctx.fillStyle = '#3b3733';
      ctx.fillRect(top.x + ox - 9, top.y - 144, 18, 66);
      ctx.fillStyle = '#b8883e';
      ctx.fillRect(top.x + ox - 11, top.y - 146, 22, 8);
      ctx.fillRect(top.x + ox - 10, top.y - 112, 20, 5);
    });

    // Glowing firebox grate on SW face
    const grate = gridToWorld(11.4, 2.58);
    ctx.save();
    ctx.translate(grate.x - 10, grate.y - 26);
    ctx.transform(0.866, 0.433, 0, 1, 0, 0);
    ctx.fillStyle = fixed ? '#ff8b2b' : '#26140e';
    ctx.fillRect(-26, -18, 52, 32);
    if (fixed) {
      const glow = 0.72 + Math.sin(s.time * 10) * 0.25;
      ctx.fillStyle = `rgba(255, 224, 118, ${glow})`;
      ctx.fillRect(-20, -10, 40, 20);
    }
    // Iron bars
    ctx.strokeStyle = '#201511';
    ctx.lineWidth = 3.5;
    for (let i = -18; i <= 18; i += 9) {
      ctx.beginPath();
      ctx.moveTo(i, -18);
      ctx.lineTo(i, 14);
      ctx.stroke();
    }
    ctx.restore();

    // Brass analog pressure gauge + 3 red valve wheels
    const gPos = gridToWorld(12.85, 2.58);
    ctx.beginPath();
    ctx.arc(gPos.x, gPos.y - 44, 16, 0, Math.PI * 2);
    ctx.fillStyle = '#f3e5c7';
    ctx.fill();
    ctx.strokeStyle = '#c4913f';
    ctx.lineWidth = 4;
    ctx.stroke();
    const ang = fixed ? -0.4 + Math.sin(s.time * 2) * 0.08 : -2.2 + Math.sin(s.time * 14) * 0.6;
    ctx.beginPath();
    ctx.moveTo(gPos.x, gPos.y - 44);
    ctx.lineTo(gPos.x + Math.cos(ang) * 12, gPos.y - 44 + Math.sin(ang) * 12);
    ctx.strokeStyle = fixed ? '#2f9e66' : '#cc332b';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Three valve wheels
    [0, 1, 2].forEach((idx) => {
      const vPos = gridToWorld(10.6 + idx * 0.72, 2.62);
      ctx.save();
      ctx.translate(vPos.x, vPos.y - 16);
      ctx.rotate(fixed ? 0.5 * idx : s.time * 0.8 + idx);
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.strokeStyle = '#c93834';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 0);
      ctx.moveTo(0, -7);
      ctx.lineTo(0, 7);
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    });
  }

  private drawToyWorkbench(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    h: number
  ) {
    this.drawIsoBox(ctx, x1, y1, x2, y2, h, '#9c6b3d', '#6e4724', '#4d3118', '#331e0e');
    // Thick oak tabletop overhang with brass corner bolts
    this.drawIsoBox(ctx, x1 - 0.04, y1 - 0.04, x2 + 0.04, y2 + 0.04, 5, '#b27b48', '#7d5228', '#56371a', '#2e1b0b', h - 5);
    // Miniature wooden train, gift block & paint cans sitting on table
    const p = gridToWorld((x1 + x2) * 0.5, (y1 + y2) * 0.5);
    ctx.fillStyle = '#c9403e';
    ctx.fillRect(p.x - 16, p.y - 36, 16, 10);
    ctx.fillStyle = '#2d231b';
    ctx.beginPath();
    ctx.arc(p.x - 12, p.y - 25, 3, 0, Math.PI * 2);
    ctx.arc(p.x - 4, p.y - 25, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b8262';
    ctx.fillRect(p.x + 2, p.y - 38, 12, 12);
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(p.x + 18, p.y - 30, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawAssemblyJam(ctx: CanvasRenderingContext2D, s: RenderState) {
    const p = gridToWorld(4.8, 12.95);
    // Cluttered spilled crate, sack of coal, candy cane, brass cog
    this.drawIsoBox(ctx, 4.45, 12.6, 5.15, 13.3, 22, '#a3723f', '#734b24', '#523418', '#36200d', 12);
    // Coal sack
    ctx.beginPath();
    ctx.ellipse(p.x - 24, p.y - 16, 13, 10, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#262930';
    ctx.fill();
    ctx.strokeStyle = '#6b5340';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Giant candy cane
    ctx.beginPath();
    ctx.moveTo(p.x + 18, p.y - 12);
    ctx.lineTo(p.x + 36, p.y - 38);
    ctx.strokeStyle = '#fff5ee';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#cf3438';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.setLineDash([]);
    // Wedged brass cog
    this.drawGear(ctx, p.x - 6, p.y - 34, 12, 7, 0.35 + Math.sin(s.time * 12) * 0.04, '#c79238');
  }

  private drawWrappingPressOverhead(ctx: CanvasRenderingContext2D, s: RenderState) {
    const fixed = s.completed.wrapping;
    const p = gridToWorld(11.75, 12.95);

    // Ornate gantry bridge beam straddling the two separately depth-sorted pillars
    this.drawIsoBox(ctx, 10.95, 12.08, 12.55, 13.82, 24, '#a63336', '#781f22', '#571517', '#f0ca7d', 82);
    const pressSnow = gridToWorld(11.75, 12.95);
    ctx.beginPath();
    ctx.ellipse(pressSnow.x, pressSnow.y - 108, 27, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(235, 245, 255, 0.78)';
    ctx.fill();

    // Animated reciprocating stamping piston head!
    const stampDrop = fixed ? Math.max(0, Math.sin(s.time * 3.8)) * 28 : 4;
    ctx.fillStyle = '#c89b44';
    ctx.fillRect(p.x - 8, p.y - 84, 16, 26 + stampDrop);
    ctx.fillStyle = '#5e1a1d';
    ctx.fillRect(p.x - 24, p.y - 60 + stampDrop, 48, 12);
    ctx.strokeStyle = '#f5d287';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(p.x - 24, p.y - 60 + stampDrop, 48, 12);

    // Satin ribbon spool drums on gantry roof
    [
      { ox: -24, c: '#e04a4f' },
      { ox: 0, c: '#f2c14e' },
      { ox: 24, c: '#38b578' },
    ].forEach((r) => {
      ctx.beginPath();
      ctx.ellipse(p.x + r.ox, p.y - 110, 9, 12, 0, 0, Math.PI * 2);
      ctx.fillStyle = r.c;
      ctx.fill();
      ctx.strokeStyle = '#f0ca7d';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });
  }

  private drawInspectionConsole(ctx: CanvasRenderingContext2D, s: RenderState) {
    const fixed = s.completed.inspection;
    this.drawIsoBox(ctx, 18.3, 1.05, 20.9, 2.45, 58, '#465459', '#2b3538', '#1e2528', '#c89643');
    const consoleSnow = gridToWorld(19.6, 1.7);
    ctx.beginPath();
    ctx.ellipse(consoleSnow.x, consoleSnow.y - 60, 20, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(235, 245, 255, 0.75)';
    ctx.fill();
    const c = gridToWorld(19.6, 2.48);

    // Vintage CRT Oscilloscope glass face
    ctx.save();
    ctx.translate(c.x - 6, c.y - 34);
    ctx.transform(0.866, 0.433, 0, 1, 0, 0);
    ctx.fillStyle = fixed ? '#0d3625' : '#1b2024';
    ctx.fillRect(-30, -18, 60, 32);
    ctx.strokeStyle = '#c89643';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-30, -18, 60, 32);

    // Live waveform trace
    ctx.beginPath();
    for (let x = -26; x <= 26; x += 2) {
      const y = fixed
        ? Math.sin(x * 0.25 + s.time * 6) * 8
        : Math.sin(x * 0.14 + s.time * 12) * 10 * Math.cos(x * 0.35);
      if (x === -26) ctx.moveTo(x, y - 2);
      else ctx.lineTo(x, y - 2);
    }
    ctx.strokeStyle = fixed ? '#4effb4' : '#f0a24b';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  }

  private drawScannerArchOverhead(ctx: CanvasRenderingContext2D, s: RenderState) {
    const fixed = s.completed.inspection;
    const p = gridToWorld(21.1, 5.52);

    // Overhead scanner hood positioned cleanly EAST of the crossover bridge!
    this.drawIsoBox(ctx, 20.58, 4.84, 21.62, 6.2, 16, '#2a4a3f', '#1c332b', '#13241e', '#76f2be', 74);

    // Sweeping luminous optical scanner beam
    if (fixed) {
      const sweep = Math.sin(s.time * 4.2) * 18;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p.x - 16, p.y - 72);
      ctx.lineTo(p.x + 16, p.y - 72);
      ctx.lineTo(p.x + 28 + sweep, p.y - 6);
      ctx.lineTo(p.x - 28 + sweep, p.y - 6);
      ctx.closePath();
      const grad = ctx.createLinearGradient(p.x, p.y - 72, p.x, p.y - 6);
      grad.addColorStop(0, 'rgba(72, 245, 178, 0.48)');
      grad.addColorStop(1, 'rgba(72, 245, 178, 0.04)');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    }
  }

  private drawLoadingPedestal(ctx: CanvasRenderingContext2D, s: RenderState) {
    const ready =
      s.completed.power &&
      s.completed.boiler &&
      s.completed.assembly &&
      s.completed.wrapping &&
      s.completed.inspection;

    this.drawIsoBox(ctx, 19.8, 9.6, 21.1, 10.75, 48, '#543a25', '#3d2818', '#291a0f', '#d9aa57');
    const pedestalSnow = gridToWorld(20.45, 10.18);
    ctx.beginPath();
    ctx.ellipse(pedestalSnow.x, pedestalSnow.y - 50, 18, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(235, 245, 255, 0.76)';
    ctx.fill();
    const top = gridToWorld(20.45, 10.18);

    // Three safety lamp dots
    [-16, 0, 16].forEach((ox, idx) => {
      ctx.beginPath();
      ctx.arc(top.x + ox, top.y - 54 + idx * 4, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = s.completed.loading ? '#4dffb5' : ready ? '#f2c14e' : '#803232';
      ctx.fill();
    });

    // Big crimson launch lever ball!
    const leverTilt = s.completed.loading ? 0.55 : -0.4;
    ctx.save();
    ctx.translate(top.x, top.y - 52);
    ctx.rotate(leverTilt);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -34);
    ctx.strokeStyle = '#d9b571';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -36, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = ready || s.completed.loading ? '#e63c3c' : '#6e3434';
    ctx.fill();
    ctx.strokeStyle = '#ffdbd4';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  private drawSignalTower(ctx: CanvasRenderingContext2D, gx: number, gy: number, s: RenderState) {
    const p = gridToWorld(gx, gy);
    ctx.fillStyle = '#20262b';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#303940';
    ctx.fillRect(p.x - 6, p.y - 98, 12, 98);
    ctx.fillStyle = '#1d2226';
    ctx.fillRect(p.x - 14, p.y - 122, 28, 36);
    ctx.strokeStyle = '#c89643';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x - 14, p.y - 122, 28, 36);

    const allReady = s.completedCount >= 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 110, 7, 0, Math.PI * 2);
    ctx.fillStyle = !allReady ? '#ff4f42' : '#402020';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y - 96, 7, 0, Math.PI * 2);
    ctx.fillStyle = allReady ? '#4ef5a8' : '#1b3629';
    ctx.fill();
  }

  private drawPineTree(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    snowy: boolean,
    lit: boolean,
    time: number
  ) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Shadow
    ctx.beginPath();
    ctx.ellipse(0, 4, 30, 14, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fill();

    // Trunk
    ctx.fillStyle = '#4a2e19';
    ctx.fillRect(-7, -14, 14, 18);

    // Layered pine tiers
    const tiers = [
      { w: 42, y0: -10, h: 40 },
      { w: 34, y0: -34, h: 38 },
      { w: 25, y0: -58, h: 34 },
      { w: 16, y0: -80, h: 28 },
    ];
    tiers.forEach((t, i) => {
      ctx.beginPath();
      ctx.moveTo(0, t.y0 - t.h);
      ctx.lineTo(t.w, t.y0);
      ctx.lineTo(-t.w, t.y0);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#1b4733' : '#235941';
      ctx.fill();

      if (snowy) {
        ctx.beginPath();
        ctx.moveTo(0, t.y0 - t.h);
        ctx.lineTo(t.w * 0.65, t.y0 - t.h * 0.35);
        ctx.lineTo(0, t.y0 - t.h * 0.5);
        ctx.lineTo(-t.w * 0.65, t.y0 - t.h * 0.35);
        ctx.closePath();
        ctx.fillStyle = '#dcedfa';
        ctx.fill();
      }
    });

    if (lit) {
      const ornaments = [
        { ox: -16, oy: -22, c: '#f04a4a' },
        { ox: 14, oy: -26, c: '#f2ca52' },
        { ox: -10, oy: -48, c: '#4be3a2' },
        { ox: 12, oy: -44, c: '#f04a4a' },
        { ox: -4, oy: -66, c: '#f2ca52' },
        { ox: 5, oy: -82, c: '#6cf0ff' },
      ];
      ornaments.forEach((o, idx) => {
        const tw = 0.72 + Math.sin(time * 4 + idx * 1.4) * 0.28;
        ctx.beginPath();
        ctx.arc(o.ox, o.oy, 4, 0, Math.PI * 2);
        ctx.fillStyle = o.c;
        ctx.globalAlpha = tw;
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      // Golden Tree Topper Star
      ctx.beginPath();
      ctx.arc(0, -110, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe585';
      ctx.shadowColor = '#ffd55e';
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  private drawGiftStack(ctx: CanvasRenderingContext2D, gx: number, gy: number, ribboned: boolean) {
    const boxes = [
      { dx: -0.3, dy: 0.1, s: 0.48, h: 20, top: '#b83234', r: '#f2c14e' },
      { dx: 0.25, dy: 0.0, s: 0.45, h: 22, top: '#24694c', r: '#e34848' },
      { dx: -0.02, dy: 0.06, s: 0.36, h: 16, top: '#d9a441', r: '#a62626', z: 21 },
    ];
    boxes.forEach((b) => {
      const z = b.z || 0;
      this.drawIsoBox(
        ctx,
        gx + b.dx,
        gy + b.dy,
        gx + b.dx + b.s,
        gy + b.dy + b.s,
        b.h,
        ribboned ? b.top : '#8a623c',
        ribboned ? b.top : '#694a2d',
        '#47301b',
        ribboned ? b.r : '#4d351e',
        z
      );
    });
  }

  private collectConveyorGifts(list: Renderable[], s: RenderState) {
    s.gifts.forEach((gift) => {
      const { pos } = sampleConveyor(gift.progress);
      // Tuck gifts cleanly underneath flush crossover bridges so they NEVER clip through walking boots!
      const underBridge = CONVEYOR_BRIDGES.some(
        (b) => pos.x >= b.x1 + 0.05 && pos.x <= b.x2 - 0.05 && pos.y >= b.y1 + 0.05 && pos.y <= b.y2 - 0.05
      );
      if (underBridge) return;
      list.push({
        depth: pos.x + pos.y + 0.05,
        draw: (ctx) => {
          const w = gridToWorld(pos.x, pos.y);
          const bob = Math.sin(s.time * 5 + gift.bobOffset) * (s.completed.assembly ? 1.2 : 0);
          ctx.save();
          ctx.translate(w.x, w.y - 16 + bob);

          if (!gift.wrapped) {
            // Unwrapped wooden craft box / toy
            ctx.fillStyle = '#996a3f';
            ctx.fillRect(-10, -14, 20, 14);
            ctx.strokeStyle = '#523418';
            ctx.lineWidth = 1.4;
            ctx.strokeRect(-10, -14, 20, 14);
            // Tiny toy silhouette poking out top
            ctx.fillStyle = gift.toyKind === 'train' ? '#c93a38' : '#d6a066';
            ctx.beginPath();
            ctx.arc(0, -17, 5, 0, Math.PI * 2);
            ctx.fill();
          } else if (this.giftSprites.length > 0) {
            // Illustrated 2.5D wrapped gift box image rolling down the conveyor!
            const img = this.giftSprites[gift.id % this.giftSprites.length];
            ctx.drawImage(img, -15, -27, 30, 30);
            if (gift.scanned) {
              ctx.beginPath();
              ctx.arc(10, -21, 3.5, 0, Math.PI * 2);
              ctx.fillStyle = '#5effb8';
              ctx.fill();
              ctx.strokeStyle = '#0d291b';
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          } else {
            // Wrapped festive box with satin cross ribbon & bow!
            ctx.fillStyle = gift.wrapColor;
            ctx.fillRect(-11, -18, 22, 18);
            ctx.fillStyle = gift.ribbonColor;
            ctx.fillRect(-2.5, -18, 5, 18);
            ctx.fillRect(-11, -11, 22, 4);
            // Top bow loops
            ctx.beginPath();
            ctx.ellipse(-5, -20, 5, 3, -0.4, 0, Math.PI * 2);
            ctx.ellipse(5, -20, 5, 3, 0.4, 0, Math.PI * 2);
            ctx.fillStyle = gift.ribbonColor;
            ctx.fill();
            if (gift.scanned) {
              ctx.beginPath();
              ctx.arc(8, -16, 3.2, 0, Math.PI * 2);
              ctx.fillStyle = '#5effb8';
              ctx.fill();
            }
          }
          ctx.restore();
        },
      });
    });
  }

  private collectElves(list: Renderable[], s: RenderState) {
    // Playable Elf Engineer
    list.push({
      depth: s.player.x + s.player.y + 0.12,
      draw: (ctx) => this.drawPlayerElf(ctx, s.player, s.time),
    });

    // 4 Assistant Elves
    s.assistants.forEach((elf) => {
      list.push({
        depth: elf.x + elf.y + 0.1,
        draw: (ctx) => this.drawAssistantElf(ctx, elf, s.completed[elf.room], s.time),
      });
    });
  }

  private drawPlayerElf(ctx: CanvasRenderingContext2D, p: PlayerState, time: number) {
    const pos = gridToWorld(p.x, p.y);
    const moving = p.anim === 'walk' || p.anim === 'run';
    const running = p.anim === 'run';
    const repairing = p.anim === 'repair';
    const celebrating = p.anim === 'celebrate';
    const stride = moving ? Math.sin(p.animTime * (running ? 15 : 10)) : 0;
    const speed = Math.min(1, Math.hypot(p.vx, p.vy) / 6);
    const breathe = Math.sin(time * 2.5) * 0.9;
    const bob = celebrating
      ? -Math.abs(Math.sin(time * 9.5)) * 13
      : moving
        ? -Math.abs(stride) * (running ? 5 : 3) + breathe * 0.3
        : breathe;
    const lean = celebrating ? 0 : running ? 0.14 * p.facing : repairing ? 0.17 * p.facing : 0;

    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Soft, realistic contact shadow (two-layer so it reads on any floor).
    const shadow = ctx.createRadialGradient(0, 2, 1, 0, 2, 32);
    shadow.addColorStop(0, 'rgba(3, 7, 14, 0.58)');
    shadow.addColorStop(0.55, 'rgba(3, 7, 14, 0.3)');
    shadow.addColorStop(1, 'rgba(3, 7, 14, 0)');
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.ellipse(0, 4, 32, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm brass marker keeps the hero readable during the dark power outage.
    ctx.beginPath();
    ctx.ellipse(0, 2, 23, 11, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(245, 210, 130, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 2, 17, 8, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(245, 210, 130, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.translate(0, bob);
    ctx.rotate(lean);
    ctx.scale(p.facing, 1);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // ── Scarf tail streaming behind ─────────────────────────────────────────
    if (p.scarfTrail.length > 1) {
      ctx.beginPath();
      ctx.moveTo(-3, -52);
      p.scarfTrail.forEach((pt, idx) => {
        const w = gridToWorld(pt.x, pt.y);
        const dx = (w.x - pos.x) * 0.85;
        const dy = w.y - pos.y - 49 + bob * 0.4 + Math.sin(time * 8 + idx) * (1.6 + speed * 2);
        ctx.lineTo(dx, dy);
      });
      ctx.strokeStyle = '#641a20';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = '#c43235';
      ctx.lineWidth = 5.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 178, 166, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      const last = p.scarfTrail[p.scarfTrail.length - 1];
      const lw = gridToWorld(last.x, last.y);
      const lx = (lw.x - pos.x) * 0.85;
      const ly = lw.y - pos.y - 49;
      ctx.fillStyle = '#8f2429';
      for (let t = 0; t < 4; t++) {
        ctx.beginPath();
        ctx.moveTo(lx + (t - 1.5) * 1.6, ly);
        ctx.lineTo(lx + (t - 1.5) * 2.2, ly + 5.5);
        ctx.strokeStyle = '#8f2429';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    // ── Hooded cape behind the body ────────────────────────────────────────
    const flutter = Math.sin(time * 6.5) * 2 + speed * 6;
    const cape = ctx.createLinearGradient(-18, -56, -4, -10);
    cape.addColorStop(0, '#2b6b4b');
    cape.addColorStop(0.55, '#1c5138');
    cape.addColorStop(1, '#103425');
    ctx.beginPath();
    ctx.moveTo(-8, -54);
    ctx.quadraticCurveTo(-22, -42, -20 - flutter, -20);
    ctx.quadraticCurveTo(-13 - flutter * 0.6, -11, -4, -12);
    ctx.quadraticCurveTo(-9, -32, 5, -54);
    ctx.closePath();
    ctx.fillStyle = cape;
    ctx.fill();
    ctx.strokeStyle = '#0a241a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-20 - flutter, -20);
    ctx.quadraticCurveTo(-13 - flutter * 0.6, -11, -4, -12);
    ctx.strokeStyle = '#e9dcc0';
    ctx.lineWidth = 3;
    ctx.stroke();

    // ── Boots & articulated legs ───────────────────────────────────────────
    const legPhase = [0, Math.PI];
    for (let i = 0; i < 2; i++) {
      const swing = moving ? Math.sin(p.animTime * (running ? 15 : 10) + legPhase[i]) : 0;
      const hipX = i === 0 ? -4.5 : 4.5;
      const hipY = repairing ? -25 : -27;
      const step = moving ? swing * (running ? 9 : 6) : 0;
      const lift = moving ? Math.max(0, swing) * (running ? 5 : 3) : 0;
      const kneeX = hipX + step * 0.42;
      const kneeY = hipY + 9 - lift * 0.35;
      const footX = hipX + step;
      const footY = -lift;

      // Trouser leg
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.strokeStyle = i === 0 ? '#173d2b' : '#1d4a34';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(kneeX, kneeY);
      ctx.lineTo(footX, footY - 5);
      ctx.strokeStyle = '#123024';
      ctx.lineWidth = 7;
      ctx.stroke();

      // Fur boot cuff
      ctx.beginPath();
      ctx.ellipse(footX, footY - 7, 5.2, 3.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#e9dcc0';
      ctx.fill();

      // Boot body with sole and brass buckle
      ctx.save();
      ctx.translate(footX, footY - 3);
      const boot = ctx.createLinearGradient(0, -6, 0, 5);
      boot.addColorStop(0, '#7b4d27');
      boot.addColorStop(0.55, '#5a351a');
      boot.addColorStop(1, '#33200f');
      ctx.beginPath();
      ctx.roundRect(-5.5, -4, 11, 8, 3.4);
      ctx.fillStyle = boot;
      ctx.fill();
      ctx.strokeStyle = '#24150a';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // Toecap
      ctx.beginPath();
      ctx.ellipse(3.5, 1.4, 3.2, 2.3, -0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#8a5a30';
      ctx.fill();
      // Sole
      ctx.fillStyle = '#1c1108';
      ctx.fillRect(-5.5, 2.2, 11, 2.2);
      // Buckle
      ctx.fillStyle = '#e6b95e';
      ctx.fillRect(-2.4, -2.6, 3.2, 3.4);
      ctx.fillStyle = '#4b3113';
      ctx.fillRect(-1.6, -1.8, 1.6, 1.8);
      ctx.restore();
    }

    // ── Tunic with fur trim, belt & tools ──────────────────────────────────
    const tunic = ctx.createLinearGradient(0, -58, 0, -8);
    tunic.addColorStop(0, '#3d8a5f');
    tunic.addColorStop(0.5, '#276f4c');
    tunic.addColorStop(1, '#174a33');
    ctx.beginPath();
    ctx.moveTo(-12, -52);
    ctx.quadraticCurveTo(-16, -44, -14, -34);
    ctx.lineTo(-15, -18);
    ctx.quadraticCurveTo(-16, -9, -8, -8);
    ctx.lineTo(8, -8);
    ctx.quadraticCurveTo(16, -9, 15, -18);
    ctx.lineTo(14, -34);
    ctx.quadraticCurveTo(16, -44, 12, -52);
    ctx.quadraticCurveTo(0, -57, -12, -52);
    ctx.closePath();
    ctx.fillStyle = tunic;
    ctx.fill();
    ctx.strokeStyle = '#0c2a1d';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Side shading
    ctx.beginPath();
    ctx.moveTo(7, -51);
    ctx.quadraticCurveTo(15, -44, 13, -32);
    ctx.lineTo(14, -14);
    ctx.quadraticCurveTo(10, -10, 5, -10);
    ctx.lineTo(4, -50);
    ctx.closePath();
    ctx.fillStyle = 'rgba(5, 28, 19, 0.36)';
    ctx.fill();

    // Chest emblem: brass gear
    ctx.save();
    ctx.translate(-2, -38);
    ctx.rotate(time * 0.25);
    ctx.beginPath();
    for (let g = 0; g < 8; g++) {
      const a = (g / 8) * Math.PI * 2;
      const r = g % 2 === 0 ? 5.4 : 4;
      if (g === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = '#d9ab52';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 1.7, 0, Math.PI * 2);
    ctx.fillStyle = '#143526';
    ctx.fill();
    ctx.restore();

    // Fur hem
    ctx.beginPath();
    ctx.moveTo(-15, -15);
    ctx.quadraticCurveTo(0, -10, 15, -15);
    ctx.lineTo(14, -8);
    ctx.quadraticCurveTo(0, -4, -14, -8);
    ctx.closePath();
    ctx.fillStyle = '#f1e6cf';
    ctx.fill();
    for (let f = -12; f <= 12; f += 4) {
      ctx.beginPath();
      ctx.arc(f, -8, 2.2, 0, Math.PI);
      ctx.fillStyle = '#ded0b4';
      ctx.fill();
    }

    // Leather tool belt + buckle + tools
    ctx.fillStyle = '#4d2f17';
    ctx.beginPath();
    ctx.roundRect(-14, -26, 28, 5.5, 2.2);
    ctx.fill();
    ctx.strokeStyle = '#2a190b';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ecc56c';
    ctx.beginPath();
    ctx.roundRect(-3.6, -27, 7.2, 7.4, 1.6);
    ctx.fill();
    ctx.fillStyle = '#3a250f';
    ctx.beginPath();
    ctx.roundRect(-1.8, -25.4, 3.6, 4.2, 1);
    ctx.fill();

    // Pouch on the left hip
    ctx.fillStyle = '#5c3a1c';
    ctx.beginPath();
    ctx.roundRect(-14, -23, 7, 8, 2);
    ctx.fill();
    ctx.strokeStyle = '#2d1b0b';
    ctx.stroke();
    ctx.fillStyle = '#c9a15b';
    ctx.fillRect(-13.2, -23, 5.4, 1.4);

    // Screwdriver loop + hammer
    ctx.strokeStyle = '#c7d0d8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12.5, -23);
    ctx.lineTo(15.5, -13);
    ctx.stroke();
    ctx.fillStyle = '#b53235';
    ctx.beginPath();
    ctx.roundRect(11.6, -25, 3.2, 5, 1.2);
    ctx.fill();
    ctx.strokeStyle = '#9a6b38';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(8.5, -23);
    ctx.lineTo(7, -15);
    ctx.stroke();
    ctx.fillStyle = '#8d959d';
    ctx.fillRect(4.6, -16.5, 4.6, 2.8);

    // Fur collar + scarf knot
    ctx.beginPath();
    ctx.moveTo(-12, -53);
    ctx.quadraticCurveTo(0, -47, 12, -53);
    ctx.quadraticCurveTo(0, -48, -12, -53);
    ctx.closePath();
    ctx.fillStyle = '#f1e6cf';
    ctx.fill();
    ctx.fillStyle = '#c43235';
    ctx.beginPath();
    ctx.ellipse(8, -51, 4.5, 3.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a1f26';
    ctx.lineWidth = 1;
    ctx.stroke();

    // ── Arms (animated per action) ────────────────────────────────────────
    const armSwing = moving ? stride * 0.55 : 0;
    const leftHand = celebrating
      ? { x: -17, y: -68 }
      : repairing
        ? { x: -14, y: -38 }
        : { x: -14 - armSwing * 4, y: -30 };
    const rightHand = celebrating
      ? { x: 16, y: -68 }
      : repairing
        ? { x: 22, y: -36 }
        : { x: 15 + armSwing * 5, y: -30 };

    const drawArm = (
      shoulderX: number,
      handX: number,
      handY: number,
      front: boolean,
      bend: number
    ) => {
      const elbowX = shoulderX + (handX - shoulderX) * 0.52 + bend;
      const elbowY = -43 + (handY + 43) * 0.5;
      ctx.beginPath();
      ctx.moveTo(shoulderX, -49);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(handX, handY);
      ctx.strokeStyle = front ? '#2f7c55' : '#205c40';
      ctx.lineWidth = 7.5;
      ctx.stroke();
      // Fur cuff
      ctx.beginPath();
      ctx.arc(handX, handY, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#f1e6cf';
      ctx.fill();
      // Mitten
      ctx.beginPath();
      ctx.arc(handX + (front ? 1.6 : -1.6), handY + 1.4, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = '#6a4322';
      ctx.fill();
      ctx.strokeStyle = '#3c2511';
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    drawArm(-10, leftHand.x, leftHand.y, false, -2 + armSwing * 3);
    drawArm(10, rightHand.x, rightHand.y, true, 2 - armSwing * 3);

    // ── Head, ears, face ──────────────────────────────────────────────────
    const headY = -67;
    ctx.beginPath();
    ctx.roundRect(-4, -57, 8, 6, 2);
    ctx.fillStyle = '#e8b28c';
    ctx.fill();

    // Pointed ears (drawn behind the head)
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 10, headY - 1);
      ctx.quadraticCurveTo(side * 21, headY - 7, side * 19, headY + 1);
      ctx.quadraticCurveTo(side * 15, headY + 6, side * 10, headY + 4);
      ctx.closePath();
      ctx.fillStyle = '#f2c5a0';
      ctx.fill();
      ctx.strokeStyle = '#c48f6c';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(side * 13, headY + 1);
      ctx.quadraticCurveTo(side * 18, headY - 2, side * 17, headY + 2);
      ctx.strokeStyle = '#e59a8a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    const face = ctx.createRadialGradient(-3, headY - 5, 2, 0, headY, 16);
    face.addColorStop(0, '#ffe2c4');
    face.addColorStop(0.55, '#f7cba7');
    face.addColorStop(1, '#e3a77f');
    ctx.beginPath();
    ctx.ellipse(0, headY, 12.4, 13.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = face;
    ctx.fill();
    ctx.strokeStyle = '#c08c68';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Auburn fringe peeking under the hat
    ctx.beginPath();
    ctx.moveTo(-11, headY - 7);
    ctx.quadraticCurveTo(-7, headY - 13, 1, headY - 11);
    ctx.quadraticCurveTo(8, headY - 10, 11, headY - 6);
    ctx.quadraticCurveTo(5, headY - 8, 1, headY - 6);
    ctx.quadraticCurveTo(-4, headY - 5, -11, headY - 7);
    ctx.fillStyle = '#6a3a24';
    ctx.fill();

    // Eyebrows
    ctx.strokeStyle = '#6a3a24';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7.5, headY - 4.6);
    ctx.quadraticCurveTo(-4.4, headY - 5.8, -1.6, headY - 4.8);
    ctx.moveTo(2.4, headY - 4.9);
    ctx.quadraticCurveTo(5.4, headY - 5.8, 8.2, headY - 4.4);
    ctx.stroke();

    const blinkNow = Math.sin(time * 1.05 + 0.4) > 0.982;
    if (blinkNow) {
      ctx.strokeStyle = '#5a3522';
      ctx.lineWidth = 1.1;
      [-4.6, 5.6].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, headY + 0.2, 2.6, 0.15, Math.PI - 0.15);
        ctx.stroke();
      });
    } else {
      [-4.6, 5.6].forEach((ex, idx) => {
        // Sclera
        ctx.beginPath();
        ctx.ellipse(ex, headY + 0.4, 3.3, 3.7, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#fffaf1';
        ctx.fill();
        // Iris + pupil
        ctx.beginPath();
        ctx.arc(ex + 0.35, headY + 0.8, 2.15, 0, Math.PI * 2);
        ctx.fillStyle = idx === 0 ? '#3f6f4d' : '#3a6847';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ex + 0.55, headY + 0.9, 1.15, 0, Math.PI * 2);
        ctx.fillStyle = '#1b241b';
        ctx.fill();
        // Catchlight
        ctx.beginPath();
        ctx.arc(ex - 0.5, headY - 0.5, 0.9, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        // Upper lid + lashes
        ctx.strokeStyle = '#4a2c1b';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(ex, headY + 0.4, 3.3, Math.PI * 1.06, Math.PI * 1.94);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ex + (idx === 0 ? -3 : 3), headY - 1.2);
        ctx.lineTo(ex + (idx === 0 ? -4.6 : 4.6), headY - 2.4);
        ctx.stroke();
      });
    }

    // Nose
    ctx.beginPath();
    ctx.moveTo(0.4, headY + 2.4);
    ctx.quadraticCurveTo(3.4, headY + 5.6, 0.2, headY + 6.1);
    ctx.quadraticCurveTo(-2, headY + 5.2, -0.4, headY + 4.2);
    ctx.fillStyle = '#e5a184';
    ctx.fill();

    // Smile
    ctx.strokeStyle = '#9b4d3f';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    if (celebrating) {
      ctx.arc(0.6, headY + 8.2, 3.2, 0.12, Math.PI - 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0.6, headY + 8.8, 2.4, 0.2, Math.PI - 0.2);
      ctx.fillStyle = '#8f3f3f';
      ctx.fill();
    } else {
      ctx.moveTo(-2.6, headY + 8.3);
      ctx.quadraticCurveTo(0.4, headY + 10.4, 3.6, headY + 8.2);
      ctx.stroke();
    }

    // Blush + freckles
    const blush = ctx.createRadialGradient(7, headY + 4.6, 0, 7, headY + 4.6, 4.4);
    blush.addColorStop(0, 'rgba(232, 112, 104, 0.55)');
    blush.addColorStop(1, 'rgba(232, 112, 104, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.ellipse(7, headY + 4.6, 4.4, 2.8, 0, 0, Math.PI * 2);
    ctx.ellipse(-7.4, headY + 4.6, 4.4, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(160, 92, 58, 0.55)';
    [-8.4, -6.2, -4.4, 6.2, 8.2, 9.6].forEach((fx, i) => {
      ctx.beginPath();
      ctx.arc(fx, headY + 3.4 + (i % 2) * 1.1, 0.55, 0, Math.PI * 2);
      ctx.fill();
    });

    // ── Brass engineer goggles (pulled down over the eyes during repairs) ──
    if (repairing) {
      const goggleY = headY + 0.2;
      const goggleScale = 1;
      ctx.save();
    ctx.translate(0, goggleY);
    ctx.scale(goggleScale, goggleScale);
    ctx.strokeStyle = '#3a2613';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12.5, -1.6);
    ctx.quadraticCurveTo(0, -5.6, 12.5, -1.6);
    ctx.stroke();
    [-5, 5.4].forEach((gx) => {
      const glass = ctx.createLinearGradient(gx - 4, -5, gx + 4, 5);
      glass.addColorStop(0, 'rgba(180, 250, 255, 0.92)');
      glass.addColorStop(0.5, 'rgba(96, 210, 232, 0.8)');
      glass.addColorStop(1, 'rgba(40, 116, 142, 0.86)');
      ctx.beginPath();
      ctx.arc(gx, 0, 4.7, 0, Math.PI * 2);
      ctx.fillStyle = glass;
      ctx.fill();
      ctx.strokeStyle = '#d8ab5b';
      ctx.lineWidth = 2.1;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(gx - 1.1, -1.3, 2.4, Math.PI * 1.05, Math.PI * 1.55);
      ctx.stroke();
    });
      ctx.fillStyle = '#b98d43';
      ctx.fillRect(-1.2, -1.6, 2.8, 3.2);
      ctx.restore();
    }

    // ── Knitted red elf hat with fluffy fur brim & pom-pom ────────────────
    const hatY = headY - 10;
    ctx.save();
    ctx.translate(0, 0);
    const hatTilt = speed * 0.14 * (celebrating ? 1.2 : 1);
    const hat = ctx.createLinearGradient(-10, hatY - 32, 8, hatY + 2);
    hat.addColorStop(0, '#e14a4d');
    hat.addColorStop(0.55, '#c32c32');
    hat.addColorStop(1, '#84181f');
    ctx.beginPath();
    ctx.moveTo(-12.4, hatY);
    ctx.quadraticCurveTo(-14, hatY - 16, -3 + hatTilt * 22, hatY - 28);
    ctx.quadraticCurveTo(4 + hatTilt * 30 + p.pomOffset.x * 0.35, hatY - 34, 12 + hatTilt * 26, hatY - 25 + p.pomOffset.y * 0.25);
    ctx.quadraticCurveTo(16 + hatTilt * 20, hatY - 14, 12.4, hatY);
    ctx.quadraticCurveTo(0, hatY + 3, -12.4, hatY);
    ctx.closePath();
    ctx.fillStyle = hat;
    ctx.fill();
    ctx.strokeStyle = '#64141a';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Knit stitch details
    ctx.strokeStyle = 'rgba(255, 174, 164, 0.3)';
    ctx.lineWidth = 0.9;
    for (let s = 0; s < 3; s++) {
      ctx.beginPath();
      ctx.moveTo(-9 + s * 6, hatY - 3);
      ctx.quadraticCurveTo(-6 + s * 6, hatY - 17, 2 + s * 2.2, hatY - 26);
      ctx.stroke();
    }

    // Gold bell + holly accent
    ctx.fillStyle = '#f3cf7a';
    ctx.beginPath();
    ctx.arc(6.5, hatY - 2.6, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b5a1f';
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.fillStyle = '#255c3f';
    ctx.beginPath();
    ctx.ellipse(-9, hatY - 2.6, 3.4, 1.7, -0.35, 0, Math.PI * 2);
    ctx.ellipse(-5.6, hatY - 4.2, 2.8, 1.5, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Fluffy cream fur brim
    const brim = ctx.createLinearGradient(0, hatY - 4, 0, hatY + 5);
    brim.addColorStop(0, '#fffaf0');
    brim.addColorStop(1, '#d9c9ab');
    ctx.beginPath();
    ctx.roundRect(-14.5, hatY - 3.2, 29, 7, 3.5);
    ctx.fillStyle = brim;
    ctx.fill();
    ctx.strokeStyle = '#b8a585';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    for (let f = -12; f <= 12; f += 4) {
      ctx.beginPath();
      ctx.arc(f, hatY + 1.4, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = f % 8 === 0 ? '#fffaf0' : '#eee0c6';
      ctx.fill();
    }

    // Pom-pom with springy inertia
    const px = 12 + hatTilt * 26 + p.pomOffset.x * 0.55;
    const py = hatY - 25 + p.pomOffset.y * 0.45;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(px + Math.cos(a) * 2.2, py + Math.sin(a) * 2.2, 3.1, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? '#f4e8d2' : '#fffaf0';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(px - 1, py - 1.4, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    // Goggles resting visibly on the hat brim (over the eyes during repairs).
    if (!repairing) {
      ctx.save();
      ctx.translate(0, hatY - 2.2);
      ctx.strokeStyle = '#2b1b0e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-14.5, 0.6);
      ctx.quadraticCurveTo(0, -3.4, 14.5, 0.6);
      ctx.stroke();
      [-5, 5.4].forEach((gx) => {
        const glass = ctx.createLinearGradient(gx - 4, -4, gx + 4, 4);
        glass.addColorStop(0, 'rgba(190, 250, 255, 0.95)');
        glass.addColorStop(0.55, 'rgba(96, 210, 232, 0.82)');
        glass.addColorStop(1, 'rgba(38, 110, 138, 0.9)');
        ctx.beginPath();
        ctx.arc(gx, 0, 4.3, 0, Math.PI * 2);
        ctx.fillStyle = glass;
        ctx.fill();
        ctx.strokeStyle = '#d8ab5b';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(gx - 1.2, -1.2, 2.1, Math.PI * 1.05, Math.PI * 1.55);
        ctx.stroke();
      });
      ctx.fillStyle = '#b98d43';
      ctx.fillRect(-1.2, -1.3, 2.6, 2.8);
      ctx.restore();
    }

    // ── Brass wrench in the front hand ────────────────────────────────────
    const wrenchAngle = celebrating
      ? -1.9
      : repairing
        ? -0.15 + Math.sin(time * 17) * 0.55
        : 0.35 + armSwing * 0.25;
    ctx.save();
    ctx.translate(rightHand.x + 1.4, rightHand.y + 1);
    ctx.rotate(wrenchAngle);
    const brass = ctx.createLinearGradient(-2, 0, 4, 18);
    brass.addColorStop(0, '#ffe3a0');
    brass.addColorStop(0.45, '#d8a64c');
    brass.addColorStop(1, '#7d541a');
    ctx.strokeStyle = '#3d2a0e';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 14);
    ctx.stroke();
    ctx.strokeStyle = brass;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 16, 3.6, Math.PI * 0.8, Math.PI * 2.2);
    ctx.strokeStyle = '#3d2a0e';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.strokeStyle = brass;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Repair sparks at the wrench tip
    if (repairing && Math.sin(time * 18) > 0.15) {
      ctx.save();
      ctx.translate(rightHand.x + 4, rightHand.y + 12);
      for (let i = 0; i < 3; i++) {
        const a = time * 8 + i * 2.1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 2, Math.sin(a) * 2);
        ctx.lineTo(Math.cos(a) * (6 + (i % 2) * 3), Math.sin(a) * (6 + (i % 2) * 3));
        ctx.strokeStyle = i === 0 ? '#fff3b0' : '#ffb648';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Celebration sparkles
    if (celebrating) {
      for (let i = 0; i < 4; i++) {
        const a = time * 2.6 + (i / 4) * Math.PI * 2;
        const sx = Math.cos(a) * (20 + Math.sin(time * 3 + i) * 4);
        const sy = -44 + Math.sin(a) * 18;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 ? '#ffe28a' : '#fff4cf';
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawAssistantElf(
    ctx: CanvasRenderingContext2D,
    elf: AssistantElf,
    happy: boolean,
    time: number
  ) {
    const pos = gridToWorld(elf.x, elf.y);
    const jump = happy ? -Math.abs(Math.sin(time * 7 + elf.bobPhase)) * 7 : Math.sin(time * 14 + elf.bobPhase) * 0.7;

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.beginPath();
    ctx.ellipse(0, 2, 12, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fill();

    ctx.translate(0, jump);
    ctx.scale(elf.facing, 1);

    // Tunic with a soft gradient and fur hem
    const tunic = ctx.createLinearGradient(0, -26, 0, -6);
    tunic.addColorStop(0, elf.tunicColor);
    tunic.addColorStop(1, '#16382a');
    ctx.beginPath();
    ctx.moveTo(-9, -6);
    ctx.lineTo(-7, -25);
    ctx.lineTo(7, -25);
    ctx.lineTo(9, -6);
    ctx.closePath();
    ctx.fillStyle = tunic;
    ctx.fill();
    ctx.strokeStyle = '#0d241a';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.fillStyle = '#eadcc1';
    ctx.fillRect(-9, -8, 18, 2.4);
    // Belt & buckle
    ctx.fillStyle = '#4d2f17';
    ctx.fillRect(-8, -17, 16, 3);
    ctx.fillStyle = '#e6bd68';
    ctx.fillRect(-1.6, -17.6, 3.2, 4.2);

    // Head
    ctx.beginPath();
    ctx.arc(0, -33, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#f5cfb0';
    ctx.fill();
    ctx.strokeStyle = '#c08c68';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Face
    ctx.fillStyle = '#2a1b12';
    ctx.beginPath();
    ctx.arc(-3.1, -33.4, 1.15, 0, Math.PI * 2);
    ctx.arc(3.4, -33.4, 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(232, 112, 104, 0.4)';
    ctx.beginPath();
    ctx.ellipse(-5.8, -30.9, 2, 1.2, 0, 0, Math.PI * 2);
    ctx.ellipse(6.1, -30.9, 2, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9b4d3f';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-1.8, -29.5);
    ctx.quadraticCurveTo(0, -28, 1.8, -29.5);
    ctx.stroke();

    // Hat
    ctx.beginPath();
    ctx.moveTo(-9, -39);
    ctx.lineTo(0, -56);
    ctx.lineTo(9, -39);
    ctx.closePath();
    const hatGrad = ctx.createLinearGradient(0, -56, 0, -39);
    hatGrad.addColorStop(0, elf.hatColor);
    hatGrad.addColorStop(1, '#6f1d22');
    ctx.fillStyle = hatGrad;
    ctx.fill();
    ctx.fillStyle = '#f5ebd6';
    ctx.beginPath();
    ctx.roundRect(-10.5, -41.5, 21, 5, 2.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -57, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Raised arms when celebrating/working happily!
    if (happy) {
      ctx.strokeStyle = elf.tunicColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-7, -22);
      ctx.lineTo(-14, -34);
      ctx.moveTo(7, -22);
      ctx.lineTo(14, -34);
      ctx.stroke();
    }

    ctx.restore();
  }

  private collectSleighAndReindeer(list: Renderable[], s: RenderState) {
    list.push({
      depth: 25.4 + 11.4,
      draw: (ctx) => this.drawSleigh(ctx, s),
    });
  }

  private drawSleigh(ctx: CanvasRenderingContext2D, s: RenderState) {
    const p = gridToWorld(25.3, 11.35);
    const lights = s.completedCount >= 5 || s.completed.loading;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Shadow in snow
    ctx.beginPath();
    ctx.ellipse(6, 12, 68, 22, -0.1, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(18, 36, 56, 0.35)';
    ctx.fill();

    // Golden curved runners
    ctx.strokeStyle = '#e5b85c';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-48, 8);
    ctx.quadraticCurveTo(0, 18, 46, -4);
    ctx.quadraticCurveTo(58, -10, 52, -20);
    ctx.stroke();

    // Ornate crimson sleigh body
    ctx.beginPath();
    ctx.moveTo(-44, -4);
    ctx.lineTo(-50, -34);
    ctx.quadraticCurveTo(-24, -40, -16, -24);
    ctx.lineTo(28, -22);
    ctx.quadraticCurveTo(42, -24, 44, -36);
    ctx.lineTo(42, -6);
    ctx.quadraticCurveTo(0, 10, -44, -4);
    ctx.closePath();
    const bodyG = ctx.createLinearGradient(0, -40, 0, 8);
    bodyG.addColorStop(0, '#cf3236');
    bodyG.addColorStop(1, '#781518');
    ctx.fillStyle = bodyG;
    ctx.fill();
    ctx.strokeStyle = '#f2ca79';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Visible gifts piling up inside sleigh as production progresses!
    const count = Math.min(8, Math.floor(s.completedCount * 1.4));
    const giftCols = ['#2a825b', '#f2c14e', '#e04f4f', '#3876b8'];
    for (let i = 0; i < count; i++) {
      const gx = -30 + (i % 4) * 14;
      const gy = -28 - Math.floor(i / 4) * 12;
      ctx.fillStyle = giftCols[i % giftCols.length];
      ctx.fillRect(gx, gy, 13, 12);
      ctx.fillStyle = '#ffe59c';
      ctx.fillRect(gx + 5, gy, 3, 12);
    }

    // Glowing front brass sleigh lantern
    ctx.beginPath();
    ctx.arc(46, -28, lights ? 8 : 5, 0, Math.PI * 2);
    ctx.fillStyle = lights ? '#ffe994' : '#786240';
    ctx.fill();
    if (lights) {
      ctx.beginPath();
      ctx.arc(46, -28, 28, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 224, 130, 0.32)';
      ctx.fill();
    }

    // Subtle poised reindeer silhouettes hitched up front
    const rBob = Math.sin(s.time * (lights ? 5.5 : 1.5)) * (lights ? 3 : 1);
    ctx.strokeStyle = '#d4a355';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(46, -18);
    ctx.lineTo(86, -34 + rBob);
    ctx.stroke();

    // Lead reindeer sculpted silhouette
    ctx.save();
    ctx.translate(92, -32 + rBob);
    ctx.fillStyle = '#6e492e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 9, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(15, -14, 7, 5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Glowing red lead nose!
    ctx.beginPath();
    ctx.arc(22, -14, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = lights ? '#ff3f3f' : '#802525';
    ctx.fill();
    // Antlers
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, -18);
    ctx.lineTo(10, -29);
    ctx.moveTo(11, -24);
    ctx.lineTo(18, -28);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]) {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
      ctx.translate(p.x, p.y - p.z);
      if (p.rotation) ctx.rotate(p.rotation);

      if (p.kind === 'confetti') {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
      } else if (p.kind === 'star') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawFloatingPrompts(ctx: CanvasRenderingContext2D, s: RenderState) {
    ROOM_ORDER.forEach((id) => {
      const r = ROOMS[id];
      const done = s.completed[id];

      const sp = gridToWorld(r.stationPos.x, r.stationPos.y);
      const bob = Math.sin(s.time * 4 + r.orderIndex) * 5;
      const near = s.nearbyMission === id;

      const isTa = s.lang === 'ta';
      const canvasText = TRANSLATIONS[s.lang].canvas;

      if (done) {
        if (s.zoom < 0.62) return;
        const pulse = 0.7 + Math.sin(s.time * 2.4 + r.orderIndex) * 0.3;
        ctx.save();
        ctx.translate(sp.x, sp.y - 112 + Math.sin(s.time * 2 + r.orderIndex) * 2);
        ctx.font = isTa
          ? '700 9.5px "Noto Sans Tamil", "Plus Jakarta Sans", sans-serif'
          : '800 10px "Plus Jakarta Sans", sans-serif';
        const label = canvasText.restored;
        const textW = ctx.measureText(label).width;
        const pillW = Math.max(114, textW + 46);
        const halfW = pillW * 0.5;
        ctx.shadowColor = r.accentColor;
        ctx.shadowBlur = 16 * pulse;
        ctx.fillStyle = 'rgba(14, 31, 23, 0.92)';
        ctx.strokeStyle = r.accentColor;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-halfW, -15, pillW, 30, 9);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        const iconX = -halfW + 17;
        ctx.beginPath();
        ctx.arc(iconX, 0, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = r.accentColor;
        ctx.fill();
        ctx.strokeStyle = '#0d241a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(iconX - 3.5, 0.2);
        ctx.lineTo(iconX - 0.6, 3);
        ctx.lineTo(iconX + 3.4, -3);
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#f7edda';
        ctx.fillText(label, iconX + 12, isTa ? 0.6 : 0.2);
        ctx.restore();
        return;
      }

      ctx.save();
      ctx.translate(sp.x, sp.y - (near ? 132 : 120) + bob);

      if (near) {
        // Crisp glowing brass pill prompt sized dynamically for English & Tamil
        ctx.font = isTa
          ? '700 10.5px "Noto Sans Tamil", "Plus Jakarta Sans", sans-serif'
          : '700 12px "Plus Jakarta Sans", sans-serif';
        const promptLabel = canvasText.fixPrompt;
        const pillW = Math.max(96, ctx.measureText(promptLabel).width + 32);
        ctx.fillStyle = 'rgba(26, 18, 12, 0.94)';
        ctx.strokeStyle = '#f5ca73';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-pillW * 0.5, -17, pillW, 34, 17);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fae09e';
        ctx.fillText(promptLabel, 0, isTa ? 0.6 : 0);
      } else {
        // Subtle pulsing warning amber diamond beacon above broken machines
        const pulse = 0.72 + Math.sin(s.time * 5 + r.orderIndex) * 0.28;
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(11, 0);
        ctx.lineTo(0, 13);
        ctx.lineTo(-11, 0);
        ctx.closePath();
        ctx.fillStyle = `rgba(235, 138, 52, ${pulse})`;
        ctx.fill();
        ctx.strokeStyle = '#ffefca';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1c1006';
        ctx.fillText('!', 0, 0.5);
      }

      ctx.restore();
    });
  }

  private drawLightingOverlay(ctx: CanvasRenderingContext2D, s: RenderState) {
    const lW = Math.max(240, Math.floor(s.viewW * 0.4));
    const lH = Math.max(135, Math.floor(s.viewH * 0.4));
    if (this.lightCanvas.width !== lW || this.lightCanvas.height !== lH) {
      this.lightCanvas.width = lW;
      this.lightCanvas.height = lH;
    }

    const lctx = this.lightCtx;
    const scaleX = lW / s.viewW;
    const scaleY = lH / s.viewH;

    // Base ambient darkness transitions from moody blue-indigo (0.58 at 0%) to warm bright twilight (0.14 at 100%)
    const powerOn = s.completed.power;
    const progress = s.completedCount / 6;
    const baseDarkness = powerOn ? Math.max(0.12, 0.34 - progress * 0.22) : Math.max(0.42, 0.6 - progress * 0.14);

    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lW, lH);
    lctx.fillStyle = `rgba(7, 15, 30, ${baseDarkness})`;
    lctx.fillRect(0, 0, lW, lH);

    // Punch out warm pools of light around each room lamp, furnace, scanner, and Elf Engineer!
    lctx.globalCompositeOperation = 'destination-out';

    const worldToLight = (gx: number, gy: number) => {
      const w = gridToWorld(gx, gy);
      return {
        x: ((w.x - s.camX) * s.zoom + s.viewW * 0.5) * scaleX,
        y: ((w.y - s.camY) * s.zoom + s.viewH * 0.5) * scaleY,
      };
    };

    const punch = (x: number, y: number, r: number, strength = 1) => {
      const rad = Math.max(12, r * s.zoom * scaleX);
      const g = lctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(0.55, `rgba(0,0,0,${strength * 0.45})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(x, y, rad, 0, Math.PI * 2);
      lctx.fill();
    };

    // Elf personal warm headlamp halo (so player is ALWAYS clearly readable!)
    const pp = worldToLight(s.player.x, s.player.y - 0.3);
    punch(pp.x, pp.y, 240, 0.96);

    // Room overhead pendant lamps
    ROOM_LAMPS.forEach((lamp) => {
      const lp = worldToLight(lamp.x, lamp.y);
      const roomDone = s.completed[lamp.room];
      const rad = roomDone ? lamp.radius * 1.3 : powerOn ? lamp.radius * 0.95 : lamp.radius * 0.52;
      punch(lp.x, lp.y, rad, roomDone ? 0.95 : powerOn ? 0.7 : 0.48);
    });

    // Sleigh pad floodlight
    const sp = worldToLight(25.3, 11.35);
    punch(sp.x, sp.y, s.completed.loading ? 420 : 210, 0.78);

    // Draw darkness overlay onto main canvas
    ctx.drawImage(this.lightCanvas, 0, 0, s.viewW, s.viewH);

    // Additive warm golden bloom + light cones for repaired rooms!
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ROOM_LAMPS.forEach((lamp) => {
      const done = s.completed[lamp.room];
      if (!done && !powerOn) return;
      const w = gridToWorld(lamp.x, lamp.y);
      const sx = (w.x - s.camX) * s.zoom + s.viewW * 0.5;
      const sy = (w.y - 40 - s.camY) * s.zoom + s.viewH * 0.5;
      const r = (done ? 210 : 120) * s.zoom;
      const alpha = done ? 0.14 : 0.06;
      const rgb = hexToRgb(lamp.color);
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      sg.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`);
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();

      if (done) {
        // Volumetric cone from the pendant to the floor
        const floor = gridToWorld(lamp.x + 1.4, lamp.y + 1.4);
        const fx = (floor.x - s.camX) * s.zoom + s.viewW * 0.5;
        const fy = (floor.y - s.camY) * s.zoom + s.viewH * 0.5;
        const cone = ctx.createLinearGradient(sx, sy, fx, fy);
        cone.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.16)`);
        cone.addColorStop(0.7, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.05)`);
        cone.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(sx - 8 * s.zoom, sy + 18 * s.zoom);
        ctx.lineTo(sx + 8 * s.zoom, sy + 18 * s.zoom);
        ctx.lineTo(fx + 54 * s.zoom, fy);
        ctx.lineTo(fx - 54 * s.zoom, fy);
        ctx.closePath();
        ctx.fill();

        // Floor pool
        const pool = ctx.createRadialGradient(fx, fy, 0, fx, fy, 70 * s.zoom);
        pool.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.12)`);
        pool.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pool;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 70 * s.zoom, 30 * s.zoom, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Full-workshop finale warmth
    if (progress > 0.66) {
      const warm = (progress - 0.66) / 0.34;
      const wash = ctx.createRadialGradient(
        s.viewW * 0.5,
        s.viewH * 0.52,
        20,
        s.viewW * 0.5,
        s.viewH * 0.52,
        Math.max(s.viewW, s.viewH) * 0.72
      );
      wash.addColorStop(0, `rgba(255, 197, 106, ${0.09 * warm})`);
      wash.addColorStop(0.6, `rgba(255, 170, 84, ${0.05 * warm})`);
      wash.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, s.viewW, s.viewH);
    }

    // Sleigh beacon at full restoration
    if (s.completed.loading) {
      const sw = gridToWorld(25.3, 11.35);
      const bx = (sw.x - s.camX) * s.zoom + s.viewW * 0.5;
      const by = (sw.y - s.camY) * s.zoom + s.viewH * 0.5;
      const beam = ctx.createRadialGradient(bx, by - 20, 0, bx, by - 20, 220 * s.zoom);
      beam.addColorStop(0, 'rgba(255, 226, 150, 0.28)');
      beam.addColorStop(0.5, 'rgba(255, 190, 100, 0.08)');
      beam.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.arc(bx, by - 20, 220 * s.zoom, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawForegroundSnow(
    ctx: CanvasRenderingContext2D,
    snow: AmbientSnowflake[],
    w: number,
    h: number,
    time: number
  ) {
    ctx.save();
    for (let i = 0; i < snow.length; i++) {
      const f = snow[i];
      const sway = Math.sin(time * 0.9 + f.phase) * 14;
      const x = ((f.x * w + sway) % w + w) % w;
      const y = ((f.y * h) % h + h) % h;
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = '#eef7ff';
      ctx.beginPath();
      ctx.arc(x, y, f.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}
