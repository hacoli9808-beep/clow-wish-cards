/* ==========================================================================
   hand-tracker.js — 本地离线 MediaPipe Hands + 空中画圈召唤魔法阵 + 虚拟骨骼
   ========================================================================== */

(function (global) {
  'use strict';

  const HAND_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [5, 9], [9, 10], [10, 11], [11, 12],
    [9, 13], [13, 14], [14, 15], [15, 16],
    [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]
  ];

  class VirtualHandRig {
    constructor() {
      this.x = 0.5;
      this.y = 0.55;
      this.tx = 0.5;
      this.ty = 0.55;
      this.openness = 0.35;
      this.targetOpenness = 0.35;
      this.tilt = 0;
    }

    setPose(nx, ny, poseName) {
      this.tx = nx;
      this.ty = ny;
      if (poseName === 'FIST') this.targetOpenness = 0.04;
      else if (poseName === 'OPEN') this.targetOpenness = 1.0;
      else this.targetOpenness = 0.28;
    }

    getLandmarks(now) {
      const prevX = this.x;
      this.x += (this.tx - this.x) * 0.18;
      this.y += (this.ty - this.y) * 0.18;
      this.openness += (this.targetOpenness - this.openness) * 0.18;

      const vx = this.x - prevX;
      this.tilt += (Math.max(-0.35, Math.min(0.35, vx * 4.5)) - this.tilt) * 0.15;

      const cx = 0.24 + this.x * 0.52;
      const cy = 0.64 + (this.y - 0.5) * 0.26 + Math.sin(now * 0.004) * 0.012;
      const scale = 0.34;
      const o = this.openness;

      const pts = new Array(21);
      pts[0] = { x: 0, y: 0.52 };

      function buildFinger(baseX, baseY, angleOpen, lenScale, curlBias) {
        const angle = angleOpen * (0.35 + o * 0.65);
        const mcp = { x: baseX, y: baseY };
        const dirX = Math.sin(angle);
        const dirY = -Math.cos(angle);
        const ext = 0.18 + o * 0.82;
        const curlY = (1 - o) * (0.28 + curlBias * 0.05);

        const pip = {
          x: mcp.x + dirX * 0.28 * lenScale * ext,
          y: mcp.y + dirY * 0.28 * lenScale * ext + curlY * 0.18
        };
        const dip = {
          x: pip.x + dirX * 0.22 * lenScale * (ext * 0.9),
          y: pip.y + dirY * 0.22 * lenScale * (o > 0.35 ? 1 : -0.35) + curlY * 0.36
        };
        const tip = {
          x: dip.x + dirX * 0.19 * lenScale * (ext * 0.85),
          y: dip.y + dirY * 0.19 * lenScale * (o > 0.45 ? 1 : -0.7) + curlY * 0.42
        };
        return [mcp, pip, dip, tip];
      }

      const thumbExt = 0.25 + o * 0.75;
      pts[1] = { x: -0.14, y: 0.34 };
      pts[2] = { x: -0.26 * thumbExt - 0.04, y: 0.16 };
      pts[3] = { x: -0.38 * thumbExt - 0.02, y: 0.02 + (1 - o) * 0.12 };
      pts[4] = { x: -0.49 * thumbExt + (1 - o) * 0.18, y: -0.10 + (1 - o) * 0.24 };

      const fIndex = buildFinger(-0.16, 0.06, -0.34, 0.96, 0.2);
      const fMiddle = buildFinger(-0.03, 0.01, -0.04, 1.06, 0.0);
      const fRing = buildFinger(0.10, 0.04, 0.24, 0.98, 0.15);
      const fPinky = buildFinger(0.22, 0.12, 0.52, 0.78, 0.35);

      [fIndex, fMiddle, fRing, fPinky].forEach((f, fi) => {
        const start = 5 + fi * 4;
        for (let k = 0; k < 4; k++) pts[start + k] = f[k];
      });

      const cosT = Math.cos(this.tilt);
      const sinT = Math.sin(this.tilt);

      return pts.map((p) => {
        const rx = p.x * cosT - p.y * sinT;
        const ry = p.x * sinT + p.y * cosT;
        return {
          x: cx + rx * scale * 0.85,
          y: cy + ry * scale * 1.15
        };
      });
    }
  }

  class HandGestureTracker {
    constructor({ videoEl, canvasEl, pipEl, badgeEl, onFrame, onCircleGesture, onError, onStatus }) {
      this.videoEl = videoEl;
      this.canvasEl = canvasEl;
      this.pipEl = pipEl;
      this.badgeEl = badgeEl;
      this.ctx = canvasEl.getContext('2d');
      this.onFrame = onFrame;
      this.onCircleGesture = onCircleGesture;
      this.onError = onError;
      this.onStatus = onStatus;

      this.hands = null;
      this.handsReady = false;
      this.cameraActive = false;
      this.showVideoPreview = false;
      this.isBusy = false;
      this.frameCount = 0;
      this.consecutiveErrors = 0;
      this.cameraLabel = '';
      this.statusHint = '';

      this.smoothX = 0.5;
      this.smoothY = 0.5;
      this.rawGesture = 'NONE';
      this.stableGesture = 'NONE';
      this.gestureFrames = 0;
      this.latestLandmarks = null;
      this.lastSeenAt = 0;

      // Trajectory history for air-circle magic summon gesture
      this.trailHistory = [];
      this.lastCircleAt = 0;

      this.virtualRig = new VirtualHandRig();
    }

    setVideoPreview(show) {
      this.showVideoPreview = !!show;
      return this.showVideoPreview;
    }

    async ensureHandsModel() {
      if (this.hands && this.handsReady) return;
      if (typeof global.Hands === 'undefined') {
        throw new Error('本地 MediaPipe 脚本加载失败，请确认使用 http://localhost:8765/ 访问');
      }

      this.setStatus('正在加载本地手势模型…');

      this.hands = new global.Hands({
        locateFile: (file) => `./vendor/mediapipe/hands/${file}`
      });

      this.hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.52,
        minTrackingConfidence: 0.48
      });

      this.hands.onResults((results) => this.handleResults(results));

      if (typeof this.hands.initialize === 'function') {
        await this.hands.initialize();
      }
      this.handsReady = true;
    }

    async startCamera() {
      if (this.cameraActive) return true;

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('当前窗口不支持调用摄像头（请用 Chrome / Safari 打开 http://localhost:8765/）');
      }

      this.setStatus('正在请求摄像头权限…');
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
          audio: false
        });
      } catch (err) {
        const name = err && err.name;
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          throw new Error('摄像头权限被拒绝：请在浏览器地址栏允许摄像头权限，或在 Chrome/Safari 打开');
        }
        if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          throw new Error('未检测到可用摄像头设备');
        }
        if (name === 'NotReadableError' || name === 'TrackStartError') {
          throw new Error('摄像头正被其他软件占用，请关闭占用后重试');
        }
        throw new Error(err && err.message ? err.message : '无法打开摄像头');
      }

      const track = stream.getVideoTracks()[0];
      this.cameraLabel = (track && track.label) || '';

      this.videoEl.srcObject = stream;
      this.videoEl.muted = true;
      this.videoEl.playsInline = true;
      await this.videoEl.play();

      await new Promise((resolve) => {
        if (this.videoEl.videoWidth > 0) return resolve();
        const onMeta = () => {
          this.videoEl.removeEventListener('loadedmetadata', onMeta);
          resolve();
        };
        this.videoEl.addEventListener('loadedmetadata', onMeta);
        setTimeout(resolve, 1500);
      });

      try {
        await this.ensureHandsModel();
      } catch (err) {
        this.stopCamera();
        throw err;
      }

      this.cameraActive = true;
      this.frameCount = 0;
      this.consecutiveErrors = 0;
      this.latestLandmarks = null;
      this.stableGesture = 'NONE';
      this.trailHistory = [];

      const isFakeCam = /fake|virtual\s*device|test/i.test(this.cameraLabel);
      if (isFakeCam) {
        this.setStatus('内置虚拟镜头 · 请用 Chrome/Safari 打开');
        if (this.onError) {
          this.onError('当前内置预览窗连接的是虚拟测试镜头。请复制 http://localhost:8765/ 到 Chrome 或 Safari 打开即可体验真实手势！');
        }
      } else {
        this.setStatus('封印模型就绪 · 请伸手挥杖');
      }

      const loop = async () => {
        if (!this.cameraActive) return;
        if (!this.isBusy && this.videoEl.readyState >= 2 && this.videoEl.videoWidth > 0) {
          this.isBusy = true;
          try {
            await this.hands.send({ image: this.videoEl });
            this.frameCount++;
            this.consecutiveErrors = 0;
          } catch (err) {
            this.consecutiveErrors++;
            console.error('[HandGestureTracker] send frame error:', err);
            if (this.consecutiveErrors === 5 && this.onError) {
              this.onError(`手势模型推理异常：${err && err.message ? err.message : '请刷新页面或用 Chrome 打开'}`);
            }
          }
          this.isBusy = false;
        }
        if (this.cameraActive) requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);

      return {
        label: this.cameraLabel,
        width: this.videoEl.videoWidth,
        height: this.videoEl.videoHeight,
        isFakeCam
      };
    }

    stopCamera() {
      this.cameraActive = false;
      this.latestLandmarks = null;
      this.stableGesture = 'NONE';
      this.statusHint = '';
      this.trailHistory = [];
      if (this.videoEl.srcObject) {
        this.videoEl.srcObject.getTracks().forEach((t) => t.stop());
        this.videoEl.srcObject = null;
      }
      this.updatePipVisual('NONE');
    }

    setStatus(text) {
      this.statusHint = text;
      if (this.badgeEl) this.badgeEl.textContent = text;
      if (this.pipEl) this.pipEl.classList.toggle('show-badge', Boolean(text));
      if (this.onStatus) this.onStatus(text);
    }

    handleResults(results) {
      const lm = results && results.multiHandLandmarks && results.multiHandLandmarks[0];
      if (!lm) {
        if (performance.now() - this.lastSeenAt > 360) {
          this.latestLandmarks = null;
          this.stableGesture = 'NONE';
          this.trailHistory = [];
          this.updatePipVisual('NONE');
        }
        return;
      }

      const now = performance.now();
      this.lastSeenAt = now;

      const mirrored = lm.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z }));
      this.latestLandmarks = mirrored;

      // Track index finger tip (8) blended with palm center (9) for crisp wand aiming
      const aimX = mirrored[8].x * 0.55 + mirrored[9].x * 0.45;
      const aimY = mirrored[8].y * 0.55 + mirrored[9].y * 0.45;

      this.smoothX += (aimX - this.smoothX) * 0.36;
      this.smoothY += (aimY - this.smoothY) * 0.36;

      const detected = this.classifyGesture(mirrored);
      if (detected === this.rawGesture) {
        this.gestureFrames++;
      } else {
        this.rawGesture = detected;
        this.gestureFrames = 1;
      }

      const needed = detected === 'OPEN' ? 4 : detected === 'FIST' ? 3 : 2;
      if (this.gestureFrames >= needed) {
        this.stableGesture = detected;
      }

      // Check for air-circle drawing gesture during BROWSE mode
      if (this.stableGesture === 'BROWSE') {
        this.detectAirCircle(this.smoothX, this.smoothY, now);
      } else {
        this.trailHistory = [];
      }

      this.updatePipVisual(this.stableGesture);

      if (this.onFrame) {
        this.onFrame({
          x: this.smoothX,
          y: this.smoothY,
          gesture: this.stableGesture,
          rawGesture: detected,
          landmarks: mirrored
        });
      }
    }

    // Detects drawing a full magic circle in the air (~300+ degrees around a loop)
    detectAirCircle(x, y, now) {
      this.trailHistory.push({ x, y, t: now });
      while (this.trailHistory.length > 0 && now - this.trailHistory[0].t > 1250) {
        this.trailHistory.shift();
      }
      if (this.trailHistory.length < 18 || now - this.lastCircleAt < 2200) return;

      let minX = 1, maxX = 0, minY = 1, maxY = 0;
      for (const p of this.trailHistory) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      const w = maxX - minX;
      const h = maxY - minY;
      // Must be a clear round gesture (not a flat horizontal swipe)
      if (w < 0.14 || h < 0.14 || w / h > 2.2 || h / w > 2.2) return;

      const cx = (minX + maxX) * 0.5;
      const cy = (minY + maxY) * 0.5;

      let totalAngle = 0;
      for (let i = 1; i < this.trailHistory.length; i++) {
        const a1 = Math.atan2(this.trailHistory[i - 1].y - cy, this.trailHistory[i - 1].x - cx);
        const a2 = Math.atan2(this.trailHistory[i].y - cy, this.trailHistory[i].x - cx);
        let diff = a2 - a1;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        totalAngle += diff;
      }

      if (Math.abs(totalAngle) > Math.PI * 1.75) {
        this.lastCircleAt = now;
        this.trailHistory = [];
        if (this.onCircleGesture) this.onCircleGesture();
      }
    }

    classifyGesture(lm) {
      const dist = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);
      const palmSize = Math.max(0.04, dist(0, 9));

      const fingers = [
        { tip: 8, pip: 6, mcp: 5 },
        { tip: 12, pip: 10, mcp: 9 },
        { tip: 16, pip: 14, mcp: 13 },
        { tip: 20, pip: 18, mcp: 17 }
      ];

      let extendedCount = 0;
      let curledCount = 0;

      fingers.forEach(({ tip, pip, mcp }) => {
        const dTip = dist(0, tip);
        const dPip = dist(0, pip);
        const dMcp = dist(0, mcp);
        if (dTip > dPip * 1.10 && dTip > palmSize * 1.22) {
          extendedCount++;
        } else if (dTip < dPip * 1.06 || dTip < dMcp * 1.22) {
          curledCount++;
        }
      });

      const thumbOpen = dist(4, 17) > palmSize * 1.06 && dist(4, 5) > palmSize * 0.42;
      const spreadRatio = dist(8, 20) / palmSize;

      if (extendedCount === 4 && (thumbOpen || spreadRatio > 0.68)) {
        return 'OPEN';
      }
      if (curledCount >= 3 && extendedCount <= 1) {
        return 'FIST';
      }
      return 'BROWSE';
    }

    updatePipVisual(gesture) {
      if (!this.pipEl) return;
      this.pipEl.classList.toggle('state-open', gesture === 'OPEN');
      this.pipEl.classList.toggle('state-fist', gesture === 'FIST');

      const hasHand = Boolean(this.latestLandmarks);
      this.pipEl.classList.toggle('show-badge', this.cameraActive && !hasHand);

      if (this.badgeEl) {
        const labels = {
          OPEN: '🖐 五指张开 · 解除封印',
          FIST: '✊ 握拳 · 收卡/魔法阵洗牌',
          BROWSE: '🪄 挥动封印之杖选牌',
          NONE: this.cameraActive ? (this.statusHint || '请伸手对准摄像头…') : ''
        };
        this.badgeEl.textContent = labels[gesture] || '';
      }
    }

    renderSkeleton(now, overrideLandmarks = null, poseLabel = null) {
      const ctx = this.ctx;
      const W = this.canvasEl.width;
      const H = this.canvasEl.height;
      ctx.clearRect(0, 0, W, H);

      if (this.cameraActive && this.showVideoPreview && this.videoEl.readyState >= 2) {
        ctx.save();
        ctx.globalAlpha = 0.36;
        ctx.translate(W, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(this.videoEl, 0, 0, W, H);
        ctx.restore();
      }

      const lm = overrideLandmarks || (this.cameraActive ? this.latestLandmarks : this.virtualRig.getLandmarks(now));
      if (!lm) {
        if (this.cameraActive) {
          const pulse = 0.28 + 0.16 * Math.sin(now * 0.004);
          ctx.fillStyle = `rgba(255, 212, 224, ${pulse})`;
          ctx.font = '12px "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('请将手掌伸入摄像头画面', W / 2, H * 0.56);
        }
        return;
      }

      if (poseLabel) this.updatePipVisual(poseLabel);

      const cx = lm[9].x * W;
      const cy = lm[9].y * H;
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 58);
      glow.addColorStop(0, 'rgba(255, 198, 224, 0.18)');
      glow.addColorStop(1, 'rgba(255, 198, 224, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(255, 240, 245, 0.88)';
      ctx.lineWidth = 1.75;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      for (let i = 0; i < HAND_CONNECTIONS.length; i++) {
        const [a, b] = HAND_CONNECTIONS[i];
        ctx.moveTo(lm[a].x * W, lm[a].y * H);
        ctx.lineTo(lm[b].x * W, lm[b].y * H);
      }
      ctx.stroke();

      for (let i = 0; i < lm.length; i++) {
        const p = lm[i];
        const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
        ctx.fillStyle = isTip ? '#ffe59c' : '#fff0f6';
        ctx.beginPath();
        ctx.arc(p.x * W, p.y * H, isTip ? 3.1 : 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  global.HandGestureTracker = HandGestureTracker;
})(window);
