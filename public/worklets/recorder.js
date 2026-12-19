// Records the microphone input only. The beat is never routed into this node.
// Capture starts at an exact AudioContext time so the take can be lined up with the beat.
class JigbaRecorder extends AudioWorkletProcessor {
  constructor() {
    super();
    this.startFrame = -1;
    this.recording = false;
    this.buf = new Float32Array(8192);
    this.fill = 0;
    this.peak = 0;
    this.blocks = 0;
    this.port.onmessage = (e) => {
      const m = e.data;
      if (m.cmd === "start") {
        this.startFrame = Math.round(m.at * sampleRate);
        this.recording = true;
        this.fill = 0;
      } else if (m.cmd === "stop") {
        this.recording = false;
        this.flush();
        this.port.postMessage({ type: "stopped" });
      }
    };
  }

  flush() {
    if (this.fill > 0) {
      const out = this.buf.slice(0, this.fill);
      this.port.postMessage({ type: "data", data: out }, [out.buffer]);
      this.fill = 0;
    }
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0) return true;
    const n = input[0].length;
    const chans = input.length;
    const blockStart = currentFrame;
    const capture = this.recording && blockStart + n > this.startFrame;
    const from = capture ? Math.max(0, this.startFrame - blockStart) : n;
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let c = 0; c < chans; c++) s += input[c][i];
      s /= chans;
      const a = s < 0 ? -s : s;
      if (a > this.peak) this.peak = a;
      if (i >= from) {
        this.buf[this.fill++] = s;
        if (this.fill === this.buf.length) this.flush();
      }
    }
    // Input meter, about 20 times a second.
    if (++this.blocks >= 16) {
      this.port.postMessage({ type: "level", peak: this.peak });
      this.peak = 0;
      this.blocks = 0;
    }
    return true;
  }
}
registerProcessor("jigba-recorder", JigbaRecorder);
