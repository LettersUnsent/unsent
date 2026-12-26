(() => {
  'use strict';

  // 用 Web Audio API 实时合成轻柔书桌环境音，不额外加载音频文件
  class DeskAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.mode = 'off'; // off | rain | fire
      this.penEnabled = false;
      this.activeNodes = [];
      this.crackleTimer = null;
      this.lastStrokeAt = 0;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.32;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    createNoiseBuffer(ctx, seconds, color) {
      const length = Math.floor(ctx.sampleRate * seconds);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      if (color === 'pink') {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
          b6 = white * 0.115926;
        }
      } else if (color === 'brown') {
        let last = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.02 * white) / 1.02;
          data[i] = last * 1.8;
        }
      } else {
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.5;
        }
      }
      return buffer;
    }

    stopAmbient() {
      if (this.crackleTimer) {
        clearTimeout(this.crackleTimer);
        this.crackleTimer = null;
      }
      for (const node of this.activeNodes) {
        try {
          if (typeof node.stop === 'function') node.stop();
          node.disconnect();
        } catch {
          // 忽略已停止的节点
        }
      }
      this.activeNodes = [];
    }

    setMode(mode) {
      this.mode = mode;
      this.stopAmbient();
      if (mode === 'off') return;

      const ctx = this.ensureContext();
      if (!ctx) return;

      const envGain = ctx.createGain();
      envGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      envGain.gain.exponentialRampToValueAtTime(1.0, ctx.currentTime + 0.8);
      envGain.connect(this.masterGain);
      this.activeNodes.push(envGain);

      if (mode === 'rain') {
        const src = ctx.createBufferSource();
        src.buffer = this.createNoiseBuffer(ctx, 4, 'pink');
        src.loop = true;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1050;
        bp.Q.value = 0.55;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2600;

        const gain = ctx.createGain();
        gain.gain.value = 0.62;

        src.connect(bp);
        bp.connect(lp);
        lp.connect(gain);
        gain.connect(envGain);
        src.start();
        this.activeNodes.push(src, bp, lp, gain);
      } else if (mode === 'fire') {
        const src = ctx.createBufferSource();
        src.buffer = this.createNoiseBuffer(ctx, 4, 'brown');
        src.loop = true;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 260;

        const gain = ctx.createGain();
        gain.gain.value = 0.52;

        src.connect(lp);
        lp.connect(gain);
        gain.connect(envGain);
        src.start();
        this.activeNodes.push(src, lp, gain);

        this.scheduleCrackle(envGain);
      }
    }

    scheduleCrackle(targetGain) {
      if (this.mode !== 'fire' || !this.ctx) return;
      const delay = 220 + Math.random() * 1450;
      this.crackleTimer = setTimeout(() => {
        if (this.mode !== 'fire' || !this.ctx) return;
        const ctx = this.ctx;
        const len = Math.floor(ctx.sampleRate * (0.014 + Math.random() * 0.022));
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, 2.2);
          d[i] = (Math.random() * 2 - 1) * env * 0.45;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;

        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 1800 + Math.random() * 2200;
        hp.Q.value = 1.4;

        const g = ctx.createGain();
        g.gain.value = 0.25 + Math.random() * 0.35;

        src.connect(hp);
        hp.connect(g);
        g.connect(targetGain);
        src.start();
        this.scheduleCrackle(targetGain);
      }, delay);
    }

    setPenSound(enabled) {
      this.penEnabled = Boolean(enabled);
      if (this.penEnabled) this.ensureContext();
    }

    playPenStroke() {
      if (!this.penEnabled) return;
      const nowMs = performance.now();
      if (nowMs - this.lastStrokeAt < 45) return;
      this.lastStrokeAt = nowMs;

      const ctx = this.ensureContext();
      if (!ctx) return;

      const dur = 0.028 + Math.random() * 0.018;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.sin(t * Math.PI);
        d[i] = (Math.random() * 2 - 1) * env * 0.18;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2600 + Math.random() * 900;
      bp.Q.value = 1.8;

      const g = ctx.createGain();
      g.gain.value = 0.26;

      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start();
    }
  }

  window.UnsentAudio = new DeskAudio();
})();
