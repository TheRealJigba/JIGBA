"use client";

import { newId, putChunk, readTakeAudio, saveTake, type Take } from "./db";

/**
 * Audio engine for the Studio.
 *
 * Two separate paths:
 *  - Playback: beat + earlier takes → speakers/headphones.
 *  - Capture: microphone → recorder worklet → IndexedDB.
 * The playback path is never connected to the capture path, so a take holds
 * only the voice. (With speakers instead of headphones the beat can still leak
 * into the mic acoustically; the UI recommends headphones.)
 */
export class StudioEngine {
  readonly ctx: AudioContext;
  private beat: AudioBuffer | null = null;
  private beatGain: GainNode;
  private takeBuffers = new Map<string, AudioBuffer>();
  private sources: AudioBufferSourceNode[] = [];
  private beatSource: AudioBufferSourceNode | null = null;
  private t0 = 0;
  private from = 0;
  playing = false;

  private stream: MediaStream | null = null;
  private micNode: MediaStreamAudioSourceNode | null = null;
  private recNode: AudioWorkletNode | null = null;
  private workletLoaded = false;
  private inputLatency = 0;

  private rec: {
    take: Take;
    seq: number;
    pending: Float32Array[];
    pendingLen: number;
    writes: Promise<void>;
    stopped: Promise<void>;
    resolveStopped: () => void;
  } | null = null;

  onLevel: ((peak: number) => void) | null = null;
  onEnded: (() => void) | null = null;

  constructor() {
    this.ctx = new AudioContext({ latencyHint: "interactive" });
    this.beatGain = this.ctx.createGain();
    this.beatGain.connect(this.ctx.destination);
  }

  get duration() {
    return this.beat?.duration ?? 0;
  }

  get micArmed() {
    return this.recNode !== null;
  }

  get isRecording() {
    return this.rec !== null;
  }

  async loadBeat(url: string) {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Could not load the beat.");
    this.beat = await this.ctx.decodeAudioData(await res.arrayBuffer());
  }

  setBeatVolume(v: number) {
    this.beatGain.gain.value = v;
  }

  position(): number {
    if (!this.playing) return this.from;
    return Math.min(
      this.duration,
      this.from + Math.max(0, this.ctx.currentTime - this.t0),
    );
  }

  setCursor(sec: number) {
    this.from = Math.max(0, Math.min(sec, this.duration));
  }

  /** Total delay between scheduling a beat sample and the matching voice reaching the recorder. */
  latency(): number {
    return (
      (this.ctx.baseLatency || 0) +
      (this.ctx.outputLatency || 0) +
      this.inputLatency
    );
  }

  async loadTake(take: Take) {
    if (this.takeBuffers.has(take.id)) return;
    const data = await readTakeAudio(take.id);
    if (data.length === 0) return;
    const buf = this.ctx.createBuffer(1, data.length, take.sampleRate);
    buf.copyToChannel(data, 0);
    this.takeBuffers.set(take.id, buf);
  }

  takeBuffer(id: string) {
    return this.takeBuffers.get(id);
  }

  forgetTake(id: string) {
    this.takeBuffers.delete(id);
  }

  /** Start beat + enabled takes from the cursor, at a shared clock time. */
  private schedule(takes: Take[], lead = 0.08): number {
    if (!this.beat) throw new Error("Beat not loaded.");
    this.stopSources();
    const t0 = this.ctx.currentTime + lead;
    const from = this.from;
    const src = this.ctx.createBufferSource();
    src.buffer = this.beat;
    src.connect(this.beatGain);
    src.start(t0, from);
    src.onended = () => {
      if (this.beatSource === src && this.playing) {
        this.playing = false;
        this.from = 0;
        this.stopSources();
        this.onEnded?.();
      }
    };
    this.beatSource = src;
    this.sources.push(src);

    for (const t of takes) {
      const buf = this.takeBuffers.get(t.id);
      if (!t.enabled || !buf) continue;
      const g = this.ctx.createGain();
      g.gain.value = t.gain;
      g.connect(this.ctx.destination);
      const s = this.ctx.createBufferSource();
      s.buffer = buf;
      s.connect(g);
      const start = t.startSec + t.nudgeMs / 1000;
      if (start >= from) s.start(t0 + (start - from));
      else if (from - start < buf.duration) s.start(t0, from - start);
      else continue;
      this.sources.push(s);
    }
    this.t0 = t0;
    this.playing = true;
    return t0;
  }

  async play(takes: Take[]) {
    await this.ctx.resume();
    if (this.from >= this.duration - 0.05) this.from = 0;
    this.schedule(takes);
  }

  stop() {
    if (this.playing) this.from = this.position();
    this.playing = false;
    this.stopSources();
  }

  private stopSources() {
    for (const s of this.sources) {
      s.onended = null;
      try {
        s.stop();
      } catch {
        /* not started */
      }
      s.disconnect();
    }
    this.sources = [];
    this.beatSource = null;
  }

  /** Ask for the microphone. Browser processing is off by default because it degrades the voice. */
  async armMic(opts: { echoCancellation: boolean }) {
    await this.ctx.resume();
    this.disarmMic();
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: opts.echoCancellation,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: 1,
      },
    });
    const settings = this.stream
      .getAudioTracks()[0]
      ?.getSettings() as MediaTrackSettings & { latency?: number };
    this.inputLatency =
      typeof settings?.latency === "number" ? settings.latency : 0;
    if (!this.workletLoaded) {
      await this.ctx.audioWorklet.addModule("/worklets/recorder.js");
      this.workletLoaded = true;
    }
    this.micNode = this.ctx.createMediaStreamSource(this.stream);
    this.recNode = new AudioWorkletNode(this.ctx, "jigba-recorder", {
      numberOfInputs: 1,
      numberOfOutputs: 1,
    });
    this.recNode.port.onmessage = (e) => this.onWorklet(e.data);
    // Keep the node pulled by the graph without making it audible.
    const silent = this.ctx.createGain();
    silent.gain.value = 0;
    this.micNode.connect(this.recNode);
    this.recNode.connect(silent);
    silent.connect(this.ctx.destination);
  }

  disarmMic() {
    this.micNode?.disconnect();
    this.recNode?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.micNode = null;
    this.recNode = null;
    this.stream = null;
  }

  private onWorklet(m: { type: string; data?: Float32Array; peak?: number }) {
    if (m.type === "level") this.onLevel?.(m.peak ?? 0);
    else if (m.type === "data" && this.rec && m.data) {
      this.rec.pending.push(m.data);
      this.rec.pendingLen += m.data.length;
      if (this.rec.pendingLen >= this.ctx.sampleRate) this.flushPending();
    } else if (m.type === "stopped") this.rec?.resolveStopped();
  }

  private flushPending() {
    const r = this.rec;
    if (!r || r.pendingLen === 0) return;
    const out = new Float32Array(r.pendingLen);
    let o = 0;
    for (const p of r.pending) {
      out.set(p, o);
      o += p.length;
    }
    r.pending = [];
    r.pendingLen = 0;
    const seq = r.seq++;
    r.take.frames += out.length;
    const snapshot = { ...r.take };
    r.writes = r.writes.then(async () => {
      await putChunk(snapshot.id, seq, out);
      await saveTake(snapshot);
    });
  }

  /** Start the beat (and enabled takes) and capture the mic in sync. */
  async startRecording(
    projectId: string,
    name: string,
    takes: Take[],
  ): Promise<Take> {
    if (!this.recNode) throw new Error("Microphone is not enabled.");
    await this.ctx.resume();
    if (this.from >= this.duration - 0.5) this.from = 0;
    const latency = this.latency();
    const take: Take = {
      id: newId(),
      projectId,
      name,
      createdAt: Date.now(),
      sampleRate: this.ctx.sampleRate,
      frames: 0,
      startSec: this.from - latency,
      latencySec: latency,
      nudgeMs: 0,
      gain: 1,
      enabled: true,
      complete: false,
    };
    await saveTake(take);
    let resolveStopped = () => {};
    const stopped = new Promise<void>((r) => (resolveStopped = r));
    this.rec = {
      take,
      seq: 0,
      pending: [],
      pendingLen: 0,
      writes: Promise.resolve(),
      stopped,
      resolveStopped,
    };
    const t0 = this.schedule(takes, 0.15);
    this.recNode.port.postMessage({ cmd: "start", at: t0 });
    return take;
  }

  async stopRecording(): Promise<Take | null> {
    const r = this.rec;
    if (!r || !this.recNode) return null;
    this.recNode.port.postMessage({ cmd: "stop" });
    await Promise.race([
      r.stopped,
      new Promise((res) => setTimeout(res, 1000)),
    ]);
    this.stop();
    this.flushPending();
    await r.writes;
    r.take.complete = true;
    await saveTake(r.take);
    this.rec = null;
    this.takeBuffers.delete(r.take.id);
    if (r.take.frames > 0) await this.loadTake(r.take);
    return r.take;
  }

  /** Beat + enabled takes, rendered offline. */
  async renderMix(takes: Take[]): Promise<AudioBuffer> {
    if (!this.beat) throw new Error("Beat not loaded.");
    const sr = this.beat.sampleRate;
    const off = new OfflineAudioContext(
      2,
      Math.ceil(this.beat.duration * sr),
      sr,
    );
    const b = off.createBufferSource();
    b.buffer = this.beat;
    const bg = off.createGain();
    bg.gain.value = this.beatGain.gain.value;
    b.connect(bg).connect(off.destination);
    b.start(0);
    for (const t of takes) {
      const buf = this.takeBuffers.get(t.id);
      if (!t.enabled || !buf) continue;
      const s = off.createBufferSource();
      s.buffer = buf;
      const g = off.createGain();
      g.gain.value = t.gain;
      s.connect(g).connect(off.destination);
      const start = t.startSec + t.nudgeMs / 1000;
      if (start >= 0) s.start(start);
      else s.start(0, -start);
    }
    return off.startRendering();
  }

  async close() {
    this.stop();
    this.disarmMic();
    await this.ctx.close();
  }
}

/** The take as a mono buffer padded/trimmed so sample 0 = beat 0:00. Drop it at the start of a DAW session. */
export function alignedTake(buf: AudioBuffer, take: Take): Float32Array {
  const data = buf.getChannelData(0);
  const offset = Math.round(
    (take.startSec + take.nudgeMs / 1000) * buf.sampleRate,
  );
  if (offset >= 0) {
    const out = new Float32Array(offset + data.length);
    out.set(data, offset);
    return out;
  }
  return data.slice(-offset);
}
