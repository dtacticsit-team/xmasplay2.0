// Synthesized Web Audio API foley, cozy workshop ambience & Jingle Bells background music

interface MusicNote {
  freq: number; // 0 = rest
  beats: number;
  bass?: number; // optional warm bass accompaniment freq
  jingle?: boolean; // subtle sleigh-bell shimmer on strong beats
}

// Cozy "Jingle Bells" in F Major (gentle warm register: F3 bass, F4–D5 celesta melody)
const F3 = 174.61;
const G3 = 196.0;
const Bb3 = 233.08;
const C4 = 261.63;
const F4 = 349.23;
const G4 = 392.0;
const A4 = 440.0;
const Bb4 = 466.16;
const C5 = 523.25;
const D5 = 587.33;

const JINGLE_BELLS_SCORE: MusicNote[] = [
  // "Jingle bells, jingle bells, jingle all the way!"
  { freq: A4, beats: 1, bass: F3, jingle: true },
  { freq: A4, beats: 1 },
  { freq: A4, beats: 2, bass: C4, jingle: true },

  { freq: A4, beats: 1, bass: F3, jingle: true },
  { freq: A4, beats: 1 },
  { freq: A4, beats: 2, bass: C4, jingle: true },

  { freq: A4, beats: 1, bass: F3, jingle: true },
  { freq: C5, beats: 1 },
  { freq: F4, beats: 1.5, bass: C4, jingle: true },
  { freq: G4, beats: 0.5 },

  { freq: A4, beats: 3.5, bass: F3, jingle: true },
  { freq: 0, beats: 0.5 },

  // "Oh what fun it is to ride in a one-horse open sleigh, hey!"
  { freq: Bb4, beats: 1, bass: Bb3, jingle: true },
  { freq: Bb4, beats: 1 },
  { freq: Bb4, beats: 1.5, bass: F3, jingle: true },
  { freq: Bb4, beats: 0.5 },

  { freq: Bb4, beats: 1, bass: F3, jingle: true },
  { freq: A4, beats: 1 },
  { freq: A4, beats: 1, bass: C4, jingle: true },
  { freq: A4, beats: 0.5 },
  { freq: A4, beats: 0.5 },

  { freq: A4, beats: 1, bass: G3, jingle: true },
  { freq: G4, beats: 1 },
  { freq: G4, beats: 1, bass: C4, jingle: true },
  { freq: A4, beats: 1 },

  { freq: G4, beats: 2, bass: C4, jingle: true },
  { freq: C5, beats: 2, bass: G3, jingle: true },

  // "Jingle bells, jingle bells, jingle all the way!"
  { freq: A4, beats: 1, bass: F3, jingle: true },
  { freq: A4, beats: 1 },
  { freq: A4, beats: 2, bass: C4, jingle: true },

  { freq: A4, beats: 1, bass: F3, jingle: true },
  { freq: A4, beats: 1 },
  { freq: A4, beats: 2, bass: C4, jingle: true },

  { freq: A4, beats: 1, bass: F3, jingle: true },
  { freq: C5, beats: 1 },
  { freq: F4, beats: 1.5, bass: C4, jingle: true },
  { freq: G4, beats: 0.5 },

  { freq: A4, beats: 3.5, bass: F3, jingle: true },
  { freq: 0, beats: 0.5 },

  // "Oh what fun it is to ride in a one-horse open sleigh!"
  { freq: Bb4, beats: 1, bass: Bb3, jingle: true },
  { freq: Bb4, beats: 1 },
  { freq: Bb4, beats: 1.5, bass: F3, jingle: true },
  { freq: Bb4, beats: 0.5 },

  { freq: Bb4, beats: 1, bass: F3, jingle: true },
  { freq: A4, beats: 1 },
  { freq: A4, beats: 1, bass: C4, jingle: true },
  { freq: A4, beats: 0.5 },
  { freq: A4, beats: 0.5 },

  { freq: C5, beats: 1, bass: C4, jingle: true },
  { freq: C5, beats: 1 },
  { freq: Bb4, beats: 1, bass: G3, jingle: true },
  { freq: G4, beats: 1 },

  { freq: F4, beats: 4, bass: F3, jingle: true },

  // Warm Christmas music-box bridge ("Dashing through the snow..." motif)
  { freq: C4, beats: 1, bass: F3, jingle: true },
  { freq: A4, beats: 1 },
  { freq: G4, beats: 1, bass: C4 },
  { freq: F4, beats: 1 },

  { freq: C4, beats: 3, bass: F3, jingle: true },
  { freq: C4, beats: 0.5 },
  { freq: C4, beats: 0.5 },

  { freq: C4, beats: 1, bass: F3, jingle: true },
  { freq: A4, beats: 1 },
  { freq: G4, beats: 1, bass: Bb3 },
  { freq: F4, beats: 1 },

  { freq: G4, beats: 3.5, bass: G3, jingle: true },
  { freq: 0, beats: 0.5 },

  { freq: G4, beats: 1, bass: Bb3, jingle: true },
  { freq: Bb4, beats: 1 },
  { freq: A4, beats: 1, bass: C4 },
  { freq: G4, beats: 1 },

  { freq: C5, beats: 2, bass: C4, jingle: true },
  { freq: C5, beats: 1 },
  { freq: D5, beats: 1 },

  { freq: C5, beats: 1, bass: C4, jingle: true },
  { freq: Bb4, beats: 1 },
  { freq: G4, beats: 1, bass: Bb3 },
  { freq: E4_SAFE(), beats: 1 },

  { freq: F4, beats: 3, bass: F3, jingle: true },
  { freq: 0, beats: 1 },
];

function E4_SAFE() {
  return 329.63;
}

class NorthPoleAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOsc1: OscillatorNode | null = null;
  private ambientOsc2: OscillatorNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private muted = false;
  private initialized = false;
  private noiseBuffer: AudioBuffer | null = null;
  private lastRatchet = 0;

  // Jingle Bells MP3 background music state
  private bgmAudio: HTMLAudioElement | null = null;
  private noteIndex = 0;
  private nextNoteTime = 0;
  private readonly beatDuration = 0.42; // ~142 BPM brisk cozy holiday tempo

  constructor() {
    try {
      if (typeof window !== 'undefined' && window.localStorage.getItem('satnp_muted') === '1') {
        this.muted = true;
      }
    } catch {
      // Ignore storage restrictions
    }
  }

  public isMuted() {
    return this.muted;
  }

  private ensureBgmPlaying() {
    if (typeof Audio === 'undefined') return;
    if (!this.bgmAudio) {
      this.bgmAudio = new Audio('/jingle-bells.mp3');
      this.bgmAudio.loop = true;
      this.bgmAudio.volume = 0.3;
      this.bgmAudio.muted = this.muted;
    }
    if (!this.muted && this.bgmAudio.paused) {
      this.bgmAudio.play().catch(() => { });
    }
  }

  public unlock() {
    this.ensureBgmPlaying();
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx
          .resume()
          .then(() => {
            if (this.ctx && this.nextNoteTime < this.ctx.currentTime) {
              this.nextNoteTime = this.ctx.currentTime + 0.08;
            }
          })
          .catch(() => { });
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      // Dedicated cozy background music bus (always softer than SFX)
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.28;
      this.musicGain.connect(this.masterGain);

      // Build reusable white/pink-ish noise buffer
      const length = this.ctx.sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.96 * b0 + white * 0.08;
        data[i] = b0 * 1.4 + white * 0.15;
      }

      // Cozy workshop ambient drone (very soft, warms as factory wakes up)
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.018;
      this.ambientFilter = this.ctx.createBiquadFilter();
      this.ambientFilter.type = 'lowpass';
      this.ambientFilter.frequency.value = 180;

      this.ambientOsc1 = this.ctx.createOscillator();
      this.ambientOsc1.type = 'triangle';
      this.ambientOsc1.frequency.value = 55; // low A1 hum

      this.ambientOsc2 = this.ctx.createOscillator();
      this.ambientOsc2.type = 'sine';
      this.ambientOsc2.frequency.value = 82.4; // soft fifth E2

      this.ambientOsc1.connect(this.ambientFilter);
      this.ambientOsc2.connect(this.ambientFilter);
      this.ambientFilter.connect(this.ambientGain);
      this.ambientGain.connect(this.masterGain);

      this.ambientOsc1.start();
      this.ambientOsc2.start();
      this.initialized = true;

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => { });
      }
    } catch {
      // Ignore if audio unavailable
    }
  }


  private scheduleMusicAhead() {
    if (!this.ctx || !this.musicGain || this.muted || this.ctx.state !== 'running') {
      return;
    }

    const lookAhead = 0.35;
    if (this.nextNoteTime < this.ctx.currentTime - 0.5) {
      // Catch up cleanly after tab sleep without playing a backlog burst
      this.nextNoteTime = this.ctx.currentTime + 0.06;
    }

    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      const note = JINGLE_BELLS_SCORE[this.noteIndex];
      const dur = note.beats * this.beatDuration;

      if (note.freq > 0) {
        this.scheduleMusicBoxNote(note.freq, this.nextNoteTime, dur * 0.92);
      }
      if (note.bass) {
        this.scheduleWarmBassNote(note.bass, this.nextNoteTime, Math.min(dur * 1.4, 0.85));
      }
      if (note.jingle) {
        this.scheduleMicroSleighShimmer(this.nextNoteTime);
      }

      this.nextNoteTime += dur;
      this.noteIndex = (this.noteIndex + 1) % JINGLE_BELLS_SCORE.length;
    }
  }

  private scheduleMusicBoxNote(freq: number, when: number, duration: number) {
    if (!this.ctx || !this.musicGain) return;
    // Warm celesta fundamental
    const osc1 = this.ctx.createOscillator();
    const g1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, when);

    g1.gain.setValueAtTime(0.0001, when);
    g1.gain.linearRampToValueAtTime(0.26, when + 0.014);
    g1.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.18, duration));

    osc1.connect(g1);
    g1.connect(this.musicGain);
    osc1.start(when);
    osc1.stop(when + duration + 0.04);

    // Delicate bell octave harmonic
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, when);

    g2.gain.setValueAtTime(0.0001, when);
    g2.gain.linearRampToValueAtTime(0.055, when + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.0001, when + Math.min(0.24, duration * 0.65));

    osc2.connect(g2);
    g2.connect(this.musicGain);
    osc2.start(when);
    osc2.stop(when + Math.min(0.28, duration) + 0.02);
  }

  private scheduleWarmBassNote(freq: number, when: number, duration: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, when);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(0.14, when + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(when);
    osc.stop(when + duration + 0.03);
  }

  private scheduleMicroSleighShimmer(when: number) {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(6400, when);
    hp.Q.setValueAtTime(3.2, when);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.045, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.09);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicGain);
    src.start(when, Math.random() * 0.6, 0.11);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.bgmAudio) {
      this.bgmAudio.muted = muted;
      if (!muted && this.bgmAudio.paused) {
        this.bgmAudio.play().catch(() => { });
      }
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.05);
      if (!muted) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => { });
        }
        this.nextNoteTime = this.ctx.currentTime + 0.06;
      }
    }
  }

  public updateAmbience(completedCount: number) {
    if (!this.ctx || !this.ambientFilter || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const warmth = completedCount / 6;
    this.ambientFilter.frequency.setTargetAtTime(160 + warmth * 260, now, 0.6);
    this.ambientGain.gain.setTargetAtTime(0.016 + warmth * 0.022, now, 0.6);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    slideTo?: number,
    delay = 0
  ) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, volume = 0.1, q = 1.2, type: BiquadFilterType = 'bandpass') {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 0.8, duration + 0.05);
  }

  public playFootstep(surface: 'oak' | 'iron' | 'dock', running = false) {
    const pitchJitter = 0.92 + Math.random() * 0.16;
    const vol = running ? 0.065 : 0.04;
    if (surface === 'iron') {
      this.playTone(170 * pitchJitter, 0.055, 'triangle', vol * 0.7, 90);
      this.playNoise(0.04, 1800 * pitchJitter, vol * 0.5, 2.5, 'highpass');
    } else if (surface === 'dock') {
      this.playNoise(0.07, 950 * pitchJitter, vol * 0.85, 1.4, 'bandpass');
    } else {
      this.playTone(130 * pitchJitter, 0.06, 'sine', vol, 65);
      this.playNoise(0.045, 700 * pitchJitter, vol * 0.4, 1.8, 'bandpass');
    }
  }

  public playUiClick() {
    this.playTone(540, 0.05, 'triangle', 0.08, 420);
  }

  public playWireSnap(correct: boolean) {
    if (correct) {
      this.playTone(320, 0.08, 'triangle', 0.14, 520);
      this.playTone(640, 0.18, 'sine', 0.12, 880, 0.04);
      this.playNoise(0.06, 2600, 0.07, 3);
    } else {
      this.playTone(150, 0.14, 'sawtooth', 0.1, 95);
      this.playNoise(0.1, 1400, 0.09, 2);
    }
  }

  public playSpark() {
    this.playNoise(0.08, 3600 + Math.random() * 1400, 0.08, 2.2, 'bandpass');
    this.playTone(900 + Math.random() * 600, 0.04, 'square', 0.04, 300);
  }

  public playValveRatchet(pitch = 1) {
    const now = performance.now();
    if (now - this.lastRatchet < 45) return;
    this.lastRatchet = now;
    this.playTone(260 * pitch, 0.04, 'triangle', 0.09, 170 * pitch);
    this.playNoise(0.035, 1500 * pitch, 0.045, 2.5);
  }

  public playSteamHiss(intensity = 0.5) {
    this.playNoise(0.28, 2200, 0.055 * intensity, 0.8, 'highpass');
  }

  public playTossClatter(metal = false) {
    if (metal) {
      this.playTone(390, 0.14, 'triangle', 0.14, 210);
      this.playTone(680, 0.12, 'sine', 0.08, 440, 0.03);
      this.playNoise(0.12, 2400, 0.08, 1.5);
    } else {
      this.playTone(145, 0.1, 'triangle', 0.14, 68);
      this.playNoise(0.1, 680, 0.09, 1.2);
    }
  }

  public playStampSlam() {
    this.playTone(110, 0.22, 'triangle', 0.26, 42);
    this.playNoise(0.16, 480, 0.18, 0.9, 'lowpass');
    this.playTone(760, 0.16, 'sine', 0.1, 1020, 0.09);
  }

  public playPaperPull() {
    this.playNoise(0.18, 1600, 0.08, 1.1, 'bandpass');
    this.playTone(280, 0.12, 'triangle', 0.06, 360);
  }

  public playScanPing(step = 0) {
    const notes = [523.25, 659.25, 783.99];
    const base = notes[step % notes.length];
    this.playTone(base, 0.28, 'sine', 0.13);
    this.playTone(base * 1.5, 0.35, 'triangle', 0.08, undefined, 0.08);
  }

  public playSwitchClunk(heavy = false) {
    this.playTone(heavy ? 180 : 280, 0.07, 'square', heavy ? 0.11 : 0.07, 90);
    this.playNoise(0.05, heavy ? 1100 : 2100, 0.08, 2);
  }

  public playLaunchLever() {
    this.playTone(95, 0.4, 'sawtooth', 0.1, 190);
    this.playTone(180, 0.3, 'triangle', 0.14, 90, 0.22);
    this.playNoise(0.55, 1800, 0.08, 1.2, 'bandpass');
  }

  public playSleighBells() {
    const bellNotes = [1760, 2093, 2349, 2637, 2093];
    bellNotes.forEach((n, idx) => {
      this.playTone(n, 0.45, 'sine', 0.05, undefined, idx * 0.075);
      this.playTone(n * 1.5, 0.25, 'sine', 0.025, undefined, idx * 0.075);
    });
  }

  public playMissionComplete() {
    // Cozy warm celesta Christmas arpeggio (C - E - G - B - C6)
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.65, 'sine', 0.12, undefined, i * 0.085);
      this.playTone(freq * 2, 0.35, 'triangle', 0.035, undefined, i * 0.085);
    });
    setTimeout(() => this.playSleighBells(), 260);
  }

  public playFinaleFanfare() {
    const chord = [
      { f: 261.63, t: 0.0 },
      { f: 329.63, t: 0.05 },
      { f: 392.0, t: 0.1 },
      { f: 523.25, t: 0.18 },
      { f: 659.25, t: 0.28 },
      { f: 783.99, t: 0.4 },
      { f: 1046.5, t: 0.56 },
    ];
    chord.forEach(({ f, t }) => {
      this.playTone(f, 1.4, 'triangle', 0.1, undefined, t);
      this.playTone(f * 1.5, 0.9, 'sine', 0.04, undefined, t + 0.04);
    });
    setTimeout(() => this.playSleighBells(), 420);
    setTimeout(() => this.playSleighBells(), 1100);
    setTimeout(() => this.playSleighBells(), 1850);
  }
}

export const audio = new NorthPoleAudio();
