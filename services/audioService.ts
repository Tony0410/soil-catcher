
export class AudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isPlaying: boolean = false;
  private nextNoteTime: number = 0;
  private timerID: number | undefined;

  // C Major Pentatonic Scale frequencies
  private notes = [
    261.63, // C4
    293.66, // D4
    329.63, // E4
    392.00, // G4
    440.00, // A4
    523.25  // C5
  ];

  constructor() {
    // Initialize lazily to avoid auto-play policy issues until interaction
  }

  private init() {
    if (!this.ctx) {
      const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
        this.masterGain = this.ctx.createGain();
        this.masterGain.connect(this.ctx.destination);
        this.masterGain.gain.value = 0.3; // Default volume
      }
    }
  }

  private scheduleNotes() {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return;

    const lookahead = 0.1; // How far ahead to schedule
    const currentTime = this.ctx.currentTime;

    while (this.nextNoteTime < currentTime + lookahead) {
      this.playRandomNote(this.nextNoteTime);
      // Schedule next note randomly between 0.5s and 2s
      this.nextNoteTime += 0.5 + Math.random() * 1.5;
    }

    this.timerID = requestAnimationFrame(() => this.scheduleNotes());
  }

  private playRandomNote(time: number) {
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();

    // Random note from scale
    const freq = this.notes[Math.floor(Math.random() * this.notes.length)];
    
    // Occasionally play an octave higher
    const finalFreq = Math.random() > 0.8 ? freq * 2 : freq;

    osc.type = 'sine';
    osc.frequency.value = finalFreq;

    osc.connect(noteGain);
    noteGain.connect(this.masterGain);

    // Envelope (Attack -> Decay)
    noteGain.gain.setValueAtTime(0, time);
    noteGain.gain.linearRampToValueAtTime(0.2, time + 0.1); // Soft attack
    noteGain.gain.exponentialRampToValueAtTime(0.001, time + 3.0); // Long release

    osc.start(time);
    osc.stop(time + 3.0);
  }

  public async start() {
    this.init();
    if (!this.ctx) return;

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    if (!this.isPlaying) {
      this.isPlaying = true;
      this.nextNoteTime = this.ctx.currentTime;
      this.scheduleNotes();
    }
  }

  public stop() {
    this.isPlaying = false;
    if (this.timerID) cancelAnimationFrame(this.timerID);
  }

  public toggleMute(muted: boolean) {
    this.init();
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      // Smooth fade out/in
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.3, now, 0.1);
    }
  }
}

export const audioService = new AudioService();
