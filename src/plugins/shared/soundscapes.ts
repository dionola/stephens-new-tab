/**
 * Procedurally generated soundscapes (no audio files, no network).
 */
export const SOUNDSCAPES = [
  { key: "rain", name: "Rain", icon: "cloud-rain" },
  { key: "waves", name: "Ocean waves", icon: "wind" },
  { key: "brown", name: "Brown noise", icon: "radio" },
  { key: "pink", name: "Pink noise", icon: "radio" },
  { key: "white", name: "White noise", icon: "radio" },
] as const;

export type SoundscapeKey = (typeof SOUNDSCAPES)[number]["key"];

type NoiseColour = "white" | "pink" | "brown";

/** Fill a buffer with coloured noise. Exported for tests. */
export function fillNoise(data: Float32Array, colour: NoiseColour, random = Math.random) {
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = random() * 2 - 1;
    if (colour === "white") {
      data[i] = white * 0.5;
    } else if (colour === "pink") {
      // Paul Kellet's refined method
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    } else {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
  }
  return data;
}

class Engine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private nodes: AudioNode[] = [];
  private timers: number[] = [];
  current: SoundscapeKey | null = null;
  volume = 0.5;

  private noise(ctx: AudioContext, colour: NoiseColour) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    fillNoise(buffer.getChannelData(0), colour);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    return src;
  }

  play(key: SoundscapeKey) {
    this.stop();
    const ctx = (this.ctx ??= new AudioContext());
    ctx.resume();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.gain.linearRampToValueAtTime(this.volume, ctx.currentTime + 1.5);
    master.connect(ctx.destination);
    this.master = master;
    this.current = key;

    if (key === "white" || key === "pink" || key === "brown") {
      const src = this.noise(ctx, key);
      src.connect(master);
      src.start();
      this.nodes.push(src);
    } else if (key === "rain") {
      // Steady hiss + random droplets
      const src = this.noise(ctx, "pink");
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 600;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 7000;
      src.connect(hp).connect(lp).connect(master);
      src.start();
      this.nodes.push(src, hp, lp);
      const drop = () => {
        if (!this.ctx || this.current !== "rain") return;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.setValueAtTime(1800 + Math.random() * 2500, t);
        osc.frequency.exponentialRampToValueAtTime(400, t + 0.04);
        g.gain.setValueAtTime(0.04 * Math.random(), t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
        osc.connect(g).connect(master);
        osc.start(t);
        osc.stop(t + 0.06);
        this.timers.push(window.setTimeout(drop, 20 + Math.random() * 120));
      };
      drop();
    } else if (key === "waves") {
      const src = this.noise(ctx, "brown");
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 900;
      const swell = ctx.createGain();
      swell.gain.value = 0.5;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.09; // ~11s per wave
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.45;
      lfo.connect(lfoGain).connect(swell.gain);
      src.connect(lp).connect(swell).connect(master);
      src.start();
      lfo.start();
      this.nodes.push(src, lp, swell, lfo, lfoGain);
    }
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
  }

  stop() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.nodes.forEach((n) => {
      try {
        (n as AudioScheduledSourceNode).stop?.();
      } catch {}
      n.disconnect();
    });
    this.nodes = [];
    this.master?.disconnect();
    this.master = null;
    this.current = null;
  }
}

export const soundscapes = new Engine();

/** A short, soft two-note chime for timers. */
export function chime() {
  try {
    const ctx = new AudioContext();
    [660, 880].forEach((f, i) => {
      const t = ctx.currentTime + i * 0.22;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.3);
    });
    setTimeout(() => ctx.close(), 2000);
  } catch {}
}

/** Show a desktop notification if permitted (silently ignored otherwise). */
export function notify(title: string, body: string) {
  try {
    if (BUILD_TARGET !== "web" && typeof browser !== "undefined" && browser.notifications) {
      browser.notifications.create({ type: "basic", title, message: body, iconUrl: "icons/128.png" });
      return;
    }
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body });
    }
  } catch {}
}
