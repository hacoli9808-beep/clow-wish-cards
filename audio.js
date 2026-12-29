/* ==========================================================================
   audio.js — 默认静音背景乐(可选开《Catch You Catch Me》) + 动漫级点击/敲牌魔法音效
   ========================================================================== */

(function (global) {
  'use strict';

  const DB_NAME = 'WishCardMusicDB';
  const STORE_NAME = 'tracks';
  const CUSTOM_KEY = 'catch_you_catch_me_custom';

  function openMusicDB() {
    return new Promise((resolve) => {
      if (!window.indexedDB) return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
  }

  async function saveCustomTrackBlob(blob, fileName) {
    try {
      const db = await openMusicDB();
      if (!db) return;
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({ blob, fileName }, CUSTOM_KEY);
        tx.oncomplete = resolve;
        tx.onerror = resolve;
      });
    } catch (_) {}
  }

  async function loadCustomTrackBlob() {
    try {
      const db = await openMusicDB();
      if (!db) return null;
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(CUSTOM_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (_) {
      return null;
    }
  }

  class MagicAudio {
    constructor() {
      this.ctx = null;
      this.sfxBus = null;
      this.sfxEnabled = true;
      this.lastHoverAt = 0;

      // Default BGM OFF; supports local manifest audio or user-imported file (safe for public web deploy)
      this.tracks = [
        {
          id: 'catch',
          label: '主题曲 BGM',
          shortLabel: '🎵 主题曲',
          url: null
        }
      ];

      this.currentTrackIdx = 0;
      this.bgmEnabled = false;
      this.audioEl = new Audio();
      this.audioEl.loop = true;
      this.audioEl.volume = 0.36;
      this.customObjectUrl = null;
    }

    async initTracks() {
      const saved = await loadCustomTrackBlob();
      if (saved && saved.blob) {
        this.setCustomCatchTrackBlob(saved.blob, saved.fileName, false);
        return this.tracks[0];
      }
      try {
        const res = await fetch('./assets/manifest.json', { cache: 'no-store' });
        if (res.ok) {
          const manifest = await res.json();
          if (manifest && manifest.catchYouBgm) {
            this.tracks[0].url = manifest.catchYouBgm;
            this.tracks[0].label = 'Catch You Catch Me';
            this.tracks[0].shortLabel = '🎵 Catch You';
          }
        }
      } catch (_) {}
      return this.tracks[0];
    }

    async importCustomAudioFile(file) {
      if (!file) return null;
      const track = this.setCustomCatchTrackBlob(file, file.name, true);
      this.currentTrackIdx = 0;
      await this.setBgm(true);
      return track;
    }

    setCustomCatchTrackBlob(blob, fileName, persist = true) {
      if (this.customObjectUrl) URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = URL.createObjectURL(blob);
      this.tracks[0].url = this.customObjectUrl;
      this.tracks[0].label = fileName ? fileName.replace(/\.[^.]+$/, '') : 'Catch You Catch Me';
      this.tracks[0].shortLabel = '🎵 Catch You';
      if (persist) saveCustomTrackBlob(blob, fileName);
      return this.tracks[0];
    }

    ensureContext() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();

        // Master SFX bus with soft limiter + sparkling stereo-like shimmer echo
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -10;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        comp.attack.value = 0.003;
        comp.release.value = 0.12;
        comp.connect(this.ctx.destination);

        // Subtle magical shimmer delay tail (gives crystal bells anime hall depth)
        const delay = this.ctx.createDelay(0.5);
        delay.delayTime.value = 0.115;
        const fb = this.ctx.createGain();
        fb.gain.value = 0.24;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 4200;
        const wet = this.ctx.createGain();
        wet.gain.value = 0.28;

        delay.connect(lp);
        lp.connect(fb);
        fb.connect(delay);
        lp.connect(wet);
        wet.connect(comp);

        this.sfxBus = this.ctx.createGain();
        this.sfxBus.gain.value = 0.95;
        this.sfxBus.connect(comp);
        this.sfxBus.connect(delay);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    getCurrentTrack() {
      return this.tracks[this.currentTrackIdx];
    }

    getButtonLabel() {
      return this.bgmEnabled ? '🎵 Catch You (开)' : '🔇 音乐关';
    }

    async setBgm(on) {
      this.bgmEnabled = !!on;
      this.ensureContext();
      this.audioEl.pause();
      if (!this.bgmEnabled) return false;

      const track = this.getCurrentTrack();
      if (track && track.url) {
        const absUrl = new URL(track.url, window.location.href).href;
        if (this.audioEl.src !== absUrl) {
          this.audioEl.src = track.url;
        }
        try {
          await this.audioEl.play();
          return true;
        } catch (_) {
          this.bgmEnabled = false;
          return false;
        }
      }
      return false;
    }

    async toggleBgm() {
      const playing = await this.setBgm(!this.bgmEnabled);
      return {
        playing,
        track: this.getCurrentTrack(),
        label: this.getButtonLabel()
      };
    }

    // =======================================================================
    // High-Definition Anime Magic Sound Effects (Clear, tactile, unmasked!)
    // =======================================================================

    // 1. Soft magical starlight chime when hovering/gliding across Clow Cards
    playHover() {
      if (!this.sfxEnabled) return;
      const nowMs = performance.now();
      if (nowMs - this.lastHoverAt < 85) return;
      this.lastHoverAt = nowMs;

      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const notes = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0];
      const freq = notes[Math.floor(Math.random() * notes.length)];

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.14);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);

      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.24);
    }

    // 2. Instant click feedback: Sealing Wand lifts & charges magic ("Shwing~")
    playWandRaise() {
      if (!this.sfxEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Airy upward wand-swing whoosh
      const dur = 0.24;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(900, t);
      bp.frequency.exponentialRampToValueAtTime(3200, t + dur);
      bp.Q.value = 2.4;

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime(0.16, t + 0.07);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxBus);
      noise.start(t);

      // Rising twin crystal twinkle notes (instant tactile feedback on click!)
      [1174.66, 1567.98].forEach((freq, i) => {
        const st = t + i * 0.055;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, st);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.12, st + 0.16);
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(0.18, st + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.22);
        osc.connect(g);
        g.connect(this.sfxBus);
        osc.start(st);
        osc.stop(st + 0.24);
      });
    }

    // 3. Signature Cardcaptor Sakura wand-strike impact on Clow Card ("Clink-Ding!✨")
    playWandStrike() {
      if (!this.sfxEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      // (a) Crisp physical tap thump (wand tip knocking the card surface)
      const thump = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(340, t);
      thump.frequency.exponentialRampToValueAtTime(95, t + 0.085);
      thumpGain.gain.setValueAtTime(0.001, t);
      thumpGain.gain.linearRampToValueAtTime(0.32, t + 0.005);
      thumpGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      thump.connect(thumpGain);
      thumpGain.connect(this.sfxBus);
      thump.start(t);
      thump.stop(t + 0.12);

      // (b) Bright crystalline bell chime + magical bell overtones
      const partials = [
        { freq: 1567.98, amp: 0.28, dur: 0.58, type: 'sine' },
        { freq: 2349.32, amp: 0.20, dur: 0.48, type: 'triangle' },
        { freq: 3135.96, amp: 0.16, dur: 0.42, type: 'sine' },
        { freq: 4186.01, amp: 0.10, dur: 0.30, type: 'sine' }
      ];
      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = p.type;
        osc.frequency.setValueAtTime(p.freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(p.amp, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + p.dur);
        osc.connect(g);
        g.connect(this.sfxBus);
        osc.start(t);
        osc.stop(t + p.dur + 0.02);
      });
    }

    // 4. "RELEASE!" Harp & Celesta shimmer cascade as Clow Card flips open
    playReveal(isSakura = false) {
      if (!this.sfxEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const t = ctx.currentTime;
      const chord = isSakura
        ? [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98, 2093.0, 2637.02]
        : [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0, 2349.32];

      chord.forEach((freq, i) => {
        const start = t + i * (isSakura ? 0.05 : 0.042);
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, start);

        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(isSakura ? 0.19 : 0.16, start + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0001, start + (isSakura ? 1.05 : 0.78));

        osc.connect(g);
        g.connect(this.sfxBus);
        osc.start(start);
        osc.stop(start + (isSakura ? 1.1 : 0.82));
      });
    }

    // 5. Clow Magic Circle summon & deck shuffle whoosh + mystical chord
    playShuffle() {
      if (!this.sfxEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const t = ctx.currentTime;
      const bufSize = Math.floor(ctx.sampleRate * 0.46);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520, t);
      filter.frequency.exponentialRampToValueAtTime(2200, t + 0.24);
      filter.frequency.exponentialRampToValueAtTime(580, t + 0.46);
      filter.Q.value = 1.9;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, t);
      nGain.gain.linearRampToValueAtTime(0.22, t + 0.09);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.sfxBus);
      noise.start(t);

      [440, 554.37, 659.25, 880, 1108.73].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t + idx * 0.032);
        g.gain.setValueAtTime(0.0001, t + idx * 0.032);
        g.gain.linearRampToValueAtTime(0.11, t + idx * 0.032 + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
        osc.connect(g);
        g.connect(this.sfxBus);
        osc.start(t + idx * 0.032);
        osc.stop(t + 0.66);
      });
    }

    // 6. Crisp twin crystal chime when sealing card into bottom-left collection
    playCollect() {
      if (!this.sfxEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const t = ctx.currentTime;
      [987.77, 1479.98, 1975.53].forEach((freq, i) => {
        const start = t + i * 0.055;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.16, start + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.38);
        osc.connect(g);
        g.connect(this.sfxBus);
        osc.start(start);
        osc.stop(start + 0.4);
      });
    }
  }

  global.MagicAudio = MagicAudio;
})(window);
