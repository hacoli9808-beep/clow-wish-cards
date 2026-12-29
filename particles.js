/* ==========================================================================
   particles.js — 封印之杖/星之杖光标 + 克洛里多旋转魔法阵 + 樱花瓣星尘雨
   ========================================================================== */

(function (global) {
  'use strict';

  class StarfieldAndFX {
    constructor(bgCanvas, fxCanvas) {
      this.bgCanvas = bgCanvas;
      this.fxCanvas = fxCanvas;
      this.bgCtx = bgCanvas.getContext('2d');
      this.fxCtx = fxCanvas.getContext('2d');

      this.width = 0;
      this.height = 0;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.stars = [];
      this.meteors = [];
      this.stardust = [];
      this.petals = [];
      this.shockwaves = [];
      this.burstParticles = [];

      // Anime Cardcaptor Sakura "Wand Strike on Clow Card" FX pools
      this.strikeAnim = null;
      this.impactFlares = [];
      this.magicPillars = [];
      this.tiltedRings = [];
      this.lightRibbons = [];

      // Wand mode: 'sealing' (鸟头封印之杖) | 'star' (粉金星之杖) | 'orb' (经典光团)
      this.wandMode = 'sealing';
      this.wandAngle = -0.58;
      this.wandTapPulse = 0;

      // Persistent rotating Clow Magic Circle behind cards
      this.magicCircle = {
        alpha: 0.14,
        targetAlpha: 0.14,
        scale: 0.88,
        targetScale: 0.88,
        rotation: 0,
        pinkMix: 0,       // 0 = classic Clow gold/crimson, 1 = Sakura pink/gold
        targetPinkMix: 0
      };

      // Sakura shower mode (triggered by Hidden Sakura Card SSR!)
      this.sakuraStormUntil = 0;

      // Pointer / Hand wand coordinates
      this.pointer = {
        x: 0,
        y: 0,
        tx: 0,
        ty: 0,
        prevX: 0,
        prevY: 0,
        active: false,
        energy: 0
      };

      this.nextMeteorAt = performance.now() + 1400;
      this.resize();
      this.initStars();
    }

    resize() {
      const rect = this.bgCanvas.parentElement.getBoundingClientRect();
      this.width = Math.max(1, rect.width);
      this.height = Math.max(1, rect.height);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      [this.bgCanvas, this.fxCanvas].forEach((cv) => {
        cv.width = Math.floor(this.width * this.dpr);
        cv.height = Math.floor(this.height * this.dpr);
      });

      this.bgCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.fxCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      if (!this.pointer.active) {
        this.pointer.x = this.pointer.tx = this.pointer.prevX = this.width * 0.5;
        this.pointer.y = this.pointer.ty = this.pointer.prevY = this.height * 0.5;
      }
    }

    initStars() {
      this.stars = [];
      const count = 240;
      const palette = ['#fff6db', '#ffd8e8', '#f5cb6e', '#ffecc2', '#e8d0ff'];
      for (let i = 0; i < count; i++) {
        const isHero = i < 34;
        this.stars.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: isHero ? 1.5 + Math.random() * 1.9 : 0.45 + Math.random() * 1.15,
          baseAlpha: isHero ? 0.52 + Math.random() * 0.4 : 0.16 + Math.random() * 0.42,
          twinkleSpeed: 0.001 + Math.random() * 0.0032,
          phase: Math.random() * Math.PI * 2,
          vx: (Math.random() - 0.5) * 0.08,
          vy: -0.04 - Math.random() * 0.08,
          color: palette[i % palette.length],
          glow: isHero
        });
      }
    }

    setWandMode(mode) {
      this.wandMode = mode;
    }

    setPointerNormalized(nx, ny, active = true) {
      this.pointer.tx = nx * this.width;
      this.pointer.ty = ny * this.height;
      this.pointer.active = active;
    }

    setPointerActive(active) {
      this.pointer.active = active;
    }

    setMagicCircleState({ alpha, scale, pink = false }) {
      if (typeof alpha === 'number') this.magicCircle.targetAlpha = alpha;
      if (typeof scale === 'number') this.magicCircle.targetScale = scale;
      this.magicCircle.targetPinkMix = pink ? 1 : 0;
    }

    // Trigger Clow Magic Circle pulse + golden-pink shockwave when shuffling/collecting
    triggerShockwave(cx = this.width * 0.5, cy = this.height * 0.46, isSakura = false) {
      this.magicCircle.alpha = Math.max(this.magicCircle.alpha, 0.88);
      this.magicCircle.scale = 0.55;
      this.magicCircle.targetScale = 1.02;
      this.magicCircle.targetAlpha = 0.22;
      this.magicCircle.targetPinkMix = isSakura ? 1 : 0;

      this.shockwaves.push({
        x: cx,
        y: cy,
        radius: 42,
        maxRadius: Math.min(this.width, this.height) * 0.48,
        alpha: 0.85,
        lineWidth: 2.2,
        isSakura
      });

      for (let i = 0; i < 42; i++) {
        const a = (Math.PI * 2 / 42) * i + Math.random() * 0.12;
        const speed = 1.8 + Math.random() * 3.8;
        this.burstParticles.push({
          x: cx + Math.cos(a) * 56,
          y: cy + Math.sin(a) * 56,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          r: 1.4 + Math.random() * 2.4,
          life: 1,
          decay: 0.015 + Math.random() * 0.014,
          hue: isSakura || i % 3 === 0 ? 336 : 42
        });
      }

      this.spawnSakuraPetals(cx, cy, 14, true);
    }

    // Trigger Cardcaptor Sakura anime signature: Wand raises -> strikes down on Clow Card ->
    // Cross Star Flare + Sacred Light Pillar + 3D Tilted Seal Rings + Spiraling Magic Ribbons!
    triggerWandStrike(targetX, targetY, isSakura = false, onImpact = null) {
      const now = performance.now();
      const startX = this.pointer.active ? this.pointer.x : targetX + 120;
      const startY = this.pointer.active ? this.pointer.y : targetY - 95;
      this.strikeAnim = {
        startTime: now,
        duration: 740,
        startX,
        startY,
        targetX,
        targetY,
        isSakura,
        impacted: false,
        onImpact
      };
    }

    spawnAnimeStrikeFX(cx, cy, isSakura = false) {
      // 1. Sharp anime 8-point cross star flare at exact beak-tip impact
      this.impactFlares.push({
        x: cx,
        y: cy,
        life: 1,
        decay: 0.032,
        maxSize: isSakura ? 215 : 175,
        rot: 0,
        isSakura
      });

      // 2. Vertical rising sacred light pillar from the struck card
      this.magicPillars.push({
        x: cx,
        y: cy,
        width: isSakura ? 250 : 210,
        life: 1,
        decay: 0.022,
        isSakura
      });

      // 3. Dual 3D-tilted glowing magic seal rings (signature anime card-tap halo)
      [
        { tiltY: 0.34, rot: -0.18, speed: 0.045, maxR: 255, delay: 0 },
        { tiltY: 0.42, rot: 0.22, speed: -0.038, maxR: 310, delay: 4 }
      ].forEach((cfg, idx) => {
        this.tiltedRings.push({
          x: cx,
          y: cy,
          r: 28,
          maxR: cfg.maxR + (isSakura ? 35 : 0),
          tiltY: cfg.tiltY,
          rot: cfg.rot,
          phase: idx * Math.PI,
          spin: cfg.speed,
          life: 1,
          decay: 0.02,
          isSakura: isSakura || idx === 1
        });
      });

      // 4. Three spiraling golden-pink magic light ribbons ascending around the card
      for (let i = 0; i < 3; i++) {
        this.lightRibbons.push({
          cx,
          cy,
          baseAngle: (Math.PI * 2 / 3) * i,
          progress: 0,
          speed: 0.024 + i * 0.003,
          radiusX: 118 + i * 24,
          riseH: 290,
          isSakura: isSakura || i === 1,
          points: []
        });
      }

      // 5. Crisp expanding shockwave & sakura burst
      this.shockwaves.push({
        x: cx,
        y: cy,
        radius: 26,
        maxRadius: Math.min(this.width, this.height) * 0.44,
        alpha: 0.92,
        lineWidth: 2.6,
        isSakura
      });

      this.triggerRevealBurst(cx, cy, isSakura);
    }
    // Trigger "RELEASE!" (封印解除) card reveal burst + wand tap
    triggerRevealBurst(cx = this.width * 0.5, cy = this.height * 0.44, isSakura = false) {
      this.wandTapPulse = 1.0;
      this.magicCircle.targetAlpha = isSakura ? 0.68 : 0.46;
      this.magicCircle.targetScale = isSakura ? 1.18 : 1.06;
      this.magicCircle.targetPinkMix = isSakura ? 1 : 0.25;

      const count = isSakura ? 120 : 84;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.14;
        const rx = 135 + Math.random() * 52;
        const ry = 210 + Math.random() * 60;
        const speed = 1.2 + Math.random() * (isSakura ? 4.8 : 3.4);
        this.burstParticles.push({
          x: cx + Math.cos(a) * rx,
          y: cy + Math.sin(a) * ry,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 0.85,
          r: 1.5 + Math.random() * 3.2,
          life: 1,
          decay: 0.011 + Math.random() * 0.012,
          hue: isSakura ? (i % 2 === 0 ? 336 : 44) : (i % 3 === 0 ? 342 : 42)
        });
      }

      this.spawnSakuraPetals(cx, cy, isSakura ? 46 : 20, true);
      if (isSakura) {
        this.sakuraStormUntil = performance.now() + 4500;
      }
    }

    spawnSakuraPetals(x, y, count = 4, radial = false) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = radial ? 1.4 + Math.random() * 4.2 : 0.5 + Math.random() * 1.4;
        this.petals.push({
          x: x + (Math.random() - 0.5) * (radial ? 160 : 24),
          y: y + (Math.random() - 0.5) * (radial ? 200 : 24),
          vx: radial ? Math.cos(ang) * spd : (Math.random() - 0.3) * 1.6,
          vy: radial ? Math.sin(ang) * spd - 0.5 : 0.65 + Math.random() * 1.35,
          size: 5.5 + Math.random() * 6.5,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.09,
          swayPhase: Math.random() * Math.PI * 2,
          life: 1,
          decay: radial ? 0.007 + Math.random() * 0.006 : 0.012 + Math.random() * 0.01,
          tint: i % 3 === 0 ? '#ffe5f0' : '#ffa7cc'
        });
      }
      if (this.petals.length > 220) {
        this.petals.splice(0, this.petals.length - 220);
      }
    }

    spawnMeteor() {
      const fromRight = Math.random() > 0.35;
      const startX = fromRight ? this.width * (0.45 + Math.random() * 0.55) : this.width * (Math.random() * 0.45);
      const startY = this.height * (0.04 + Math.random() * 0.3);
      const speed = 11 + Math.random() * 7;
      const angle = fromRight ? Math.PI * 0.76 + Math.random() * 0.14 : Math.PI * 0.16 + Math.random() * 0.14;
      this.meteors.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 75 + Math.random() * 95,
        life: 1,
        decay: 0.018 + Math.random() * 0.01
      });
    }

    emitWandTrail(x, y, dx, dy, speed) {
      const count = Math.min(13, Math.max(3, Math.floor(speed * 0.46) + 3));
      for (let i = 0; i < count; i++) {
        const t = i / count;
        const px = x - dx * t + (Math.random() - 0.5) * (14 + speed * 0.22);
        const py = y - dy * t + (Math.random() - 0.5) * (14 + speed * 0.22);
        this.stardust.push({
          x: px,
          y: py,
          vx: -dx * 0.05 + (Math.random() - 0.5) * 1.1,
          vy: -dy * 0.05 + (Math.random() - 0.5) * 1.1 + 0.18,
          r: 1.1 + Math.random() * 2.8,
          life: 1,
          decay: 0.018 + Math.random() * 0.022,
          twinkle: Math.random() * Math.PI * 2,
          pink: Math.random() < (this.wandMode === 'star' ? 0.55 : 0.38)
        });
      }
      if (speed > 4.2 && Math.random() < 0.42) {
        this.spawnSakuraPetals(x, y, 1, false);
      }
      if (this.stardust.length > 420) {
        this.stardust.splice(0, this.stardust.length - 420);
      }
    }

    updateAndRender(now) {
      this.renderBackground(now);
      this.renderFX(now);
    }

    // =======================================================================
    // Layer 1: Starry Twilight + Shooting Stars + Rotating Clow Magic Circle
    // =======================================================================
    renderBackground(now) {
      const ctx = this.bgCtx;
      const W = this.width;
      const H = this.height;
      ctx.clearRect(0, 0, W, H);

      // Rich nocturnal magic violet-navy backdrop
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.44, 30, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      bg.addColorStop(0, '#221236');
      bg.addColorStop(0.46, '#0f0920');
      bg.addColorStop(1, '#05030c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Rotating Clow Reed / Sakura Magic Circle in center
      const mc = this.magicCircle;
      mc.alpha += (mc.targetAlpha - mc.alpha) * 0.06;
      mc.scale += (mc.targetScale - mc.scale) * 0.06;
      mc.pinkMix += (mc.targetPinkMix - mc.pinkMix) * 0.06;
      mc.rotation += 0.0028 + mc.alpha * 0.004;

      if (mc.alpha > 0.015) {
        this.drawClowMagicCircle(ctx, W * 0.5, H * 0.46, Math.min(W, H) * 0.38 * mc.scale, mc.rotation, mc.alpha, mc.pinkMix);
      }

      // Drifting twinkling stars
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        s.x += s.vx;
        s.y += s.vy;
        if (s.y < -4) { s.y = H + 4; s.x = Math.random() * W; }
        if (s.x < -4) s.x = W + 4;
        if (s.x > W + 4) s.x = -4;

        const alpha = Math.max(0.05, s.baseAlpha * (0.58 + 0.42 * Math.sin(now * s.twinkleSpeed + s.phase)));
        ctx.globalAlpha = alpha;

        if (s.glow) {
          const g = ctx.createRadialGradient(s.x, s.y, 0.2, s.x, s.y, s.r * 3.8);
          g.addColorStop(0, s.color);
          g.addColorStop(1, 'rgba(255, 210, 170, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 3.8, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Delicate shooting stars
      if (now >= this.nextMeteorAt) {
        this.spawnMeteor();
        this.nextMeteorAt = now + 2200 + Math.random() * 2800;
      }

      for (let i = this.meteors.length - 1; i >= 0; i--) {
        const m = this.meteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life -= m.decay;
        if (m.life <= 0) {
          this.meteors.splice(i, 1);
          continue;
        }
        const spd = Math.hypot(m.vx, m.vy) || 1;
        const tailX = m.x - (m.vx / spd) * m.len;
        const tailY = m.y - (m.vy / spd) * m.len;
        const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 240, 224, ${m.life * 0.85})`);
        grad.addColorStop(1, 'rgba(255, 190, 210, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }
    }

    // Authentic Clow Reed Magic Circle (Sun, Crescent Moon, Hexagram, Zodiac Ring)
    drawClowMagicCircle(ctx, cx, cy, R, rot, alpha, pinkMix) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = alpha;

      const rCol = Math.round(244 + (255 - 244) * pinkMix);
      const gCol = Math.round(202 + (152 - 202) * pinkMix);
      const bCol = Math.round(112 + (206 - 112) * pinkMix);
      const strokeMain = `rgba(${rCol}, ${gCol}, ${bCol}, 0.92)`;
      const strokeSoft = `rgba(${rCol}, ${gCol}, ${bCol}, 0.45)`;

      // Ambient magic aura
      const aura = ctx.createRadialGradient(0, 0, R * 0.15, 0, 0, R * 1.15);
      aura.addColorStop(0, `rgba(${rCol}, ${gCol}, ${bCol}, 0.18)`);
      aura.addColorStop(0.65, `rgba(${rCol}, ${gCol}, ${bCol}, 0.06)`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = strokeMain;
      ctx.fillStyle = strokeMain;

      // Outer concentric rune rings (rotate clockwise)
      ctx.save();
      ctx.rotate(rot);

      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, 0, R * 0.91, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, R * 0.72, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, R * 0.66, 0, Math.PI * 2); ctx.stroke();

      // 24 mystical notches + 12 zodiac diamond stars between outer rings
      for (let i = 0; i < 24; i++) {
        const a = (Math.PI * 2 / 24) * i;
        ctx.strokeStyle = i % 2 === 0 ? strokeMain : strokeSoft;
        ctx.lineWidth = i % 2 === 0 ? 1.5 : 0.9;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * R * 0.91, Math.sin(a) * R * 0.91);
        ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R);
        ctx.stroke();

        if (i % 2 === 0) {
          const sr = R * 0.815;
          this.drawTinyStar(ctx, Math.cos(a) * sr, Math.sin(a) * sr, 5.2, strokeMain);
        }
      }

      // Grand 12-point interlaced squares / hexagram (signature Clow Circle geometry)
      ctx.strokeStyle = strokeMain;
      ctx.lineWidth = 1.5;
      for (let tri = 0; tri < 2; tri++) {
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const a = (Math.PI * 2 / 3) * k + (tri * Math.PI / 3) - Math.PI / 2;
          const x = Math.cos(a) * R * 0.66;
          const y = Math.sin(a) * R * 0.66;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }
      // Subtle counter square for extra sacred intricacy
      ctx.strokeStyle = strokeSoft;
      ctx.lineWidth = 1.1;
      for (let sq = 0; sq < 2; sq++) {
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = (Math.PI / 2) * k + (sq * Math.PI / 4);
          const x = Math.cos(a) * R * 0.72;
          const y = Math.sin(a) * R * 0.72;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();

      // Inner counter-rotating Sun & Crescent Moon core
      ctx.save();
      ctx.rotate(-rot * 0.8);
      ctx.strokeStyle = strokeMain;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, R * 0.34, 0, Math.PI * 2); ctx.stroke();

      // Sun rays
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI * 2 / 16) * i;
        const innerR = R * 0.17;
        const outerR = i % 2 === 0 ? R * 0.33 : R * 0.26;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
        ctx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
        ctx.stroke();
      }

      // Flanking crescent moons on left/right of inner ring
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.translate(side * R * 0.49, 0);
        if (side === -1) ctx.scale(-1, 1);
        ctx.fillStyle = strokeMain;
        ctx.beginPath();
        ctx.arc(0, 0, R * 0.08, 0.25 * Math.PI, 1.75 * Math.PI);
        ctx.arc(R * 0.03, 0, R * 0.065, 1.65 * Math.PI, 0.35 * Math.PI, true);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });

      // Center sun/star emblem
      this.drawTinyStar(ctx, 0, 0, R * 0.14, strokeMain);
      ctx.restore();

      ctx.restore();
    }

    drawTinyStar(ctx, x, y, size, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.quadraticCurveTo(size * 0.18, -size * 0.18, size, 0);
      ctx.quadraticCurveTo(size * 0.18, size * 0.18, 0, size);
      ctx.quadraticCurveTo(-size * 0.18, size * 0.18, -size, 0);
      ctx.quadraticCurveTo(-size * 0.18, -size * 0.18, 0, -size);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // =======================================================================
    // Layer 3: Sakura Petals + Stardust Trail + Shockwaves + Sealing Wand Cursor
    // =======================================================================
    renderFX(now) {
      const ctx = this.fxCtx;
      const W = this.width;
      const H = this.height;
      ctx.clearRect(0, 0, W, H);

      // Continuous sakura rain during Hidden Sakura Card celebration
      if (now < this.sakuraStormUntil && Math.random() < 0.55) {
        this.spawnSakuraPetals(Math.random() * W, -12, 2, false);
      }

      // Smooth pointer tracking
      this.pointer.prevX = this.pointer.x;
      this.pointer.prevY = this.pointer.y;
      this.pointer.x += (this.pointer.tx - this.pointer.x) * 0.26;
      this.pointer.y += (this.pointer.ty - this.pointer.y) * 0.26;

      const dx = this.pointer.x - this.pointer.prevX;
      const dy = this.pointer.y - this.pointer.prevY;
      const speed = Math.hypot(dx, dy);

      // Dynamic wand tilt follows horizontal hand/mouse velocity naturally
      const targetAngle = 0.24 + Math.max(-0.34, Math.min(0.34, dx * 0.02));
      this.wandAngle += (targetAngle - this.wandAngle) * 0.16;
      this.wandTapPulse *= 0.86;

      if (this.pointer.active) {
        this.pointer.energy = Math.min(1, this.pointer.energy + 0.1);
        this.emitWandTrail(this.pointer.x, this.pointer.y, dx, dy, speed);
      } else {
        this.pointer.energy = Math.max(0, this.pointer.energy - 0.07);
      }

      // 1. Floating sakura petals (normal blend for crisp silky pink petals)
      for (let i = this.petals.length - 1; i >= 0; i--) {
        const pt = this.petals[i];
        pt.swayPhase += 0.04;
        pt.x += pt.vx + Math.sin(pt.swayPhase) * 0.55;
        pt.y += pt.vy;
        pt.vx *= 0.985;
        pt.vy = Math.min(2.4, pt.vy + 0.015);
        pt.rot += pt.vRot;
        pt.life -= pt.decay;
        if (pt.life <= 0 || pt.y > H + 30) {
          this.petals.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.globalAlpha = Math.min(0.92, pt.life * 1.15);
        ctx.fillStyle = pt.tint;
        const s = pt.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.bezierCurveTo(s * 0.72, -s * 0.65, s * 0.72, s * 0.48, 0, s);
        ctx.bezierCurveTo(-s * 0.72, s * 0.48, -s * 0.72, -s * 0.65, 0, -s);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 2. Additive glow pass: Shockwaves + Stardust + Burst
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * 0.075 + 2.4;
        sw.alpha *= 0.945;
        if (sw.alpha < 0.015 || sw.radius >= sw.maxRadius) {
          this.shockwaves.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = sw.isSakura
          ? `rgba(255, 178, 214, ${sw.alpha})`
          : `rgba(255, 224, 148, ${sw.alpha})`;
        ctx.lineWidth = sw.lineWidth;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = sw.isSakura
          ? `rgba(255, 128, 184, ${sw.alpha * 0.38})`
          : `rgba(255, 192, 112, ${sw.alpha * 0.32})`;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let i = this.stardust.length - 1; i >= 0; i--) {
        const p = this.stardust[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.97;
        p.vy *= 0.97;
        p.life -= p.decay;
        if (p.life <= 0) {
          this.stardust.splice(i, 1);
          continue;
        }
        const flicker = 0.65 + 0.35 * Math.sin(now * 0.02 + p.twinkle);
        const a = p.life * flicker;
        const rad = p.r * (0.5 + p.life * 0.8);

        const g = ctx.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, rad * 3.4);
        if (p.pink) {
          g.addColorStop(0, `rgba(255, 240, 248, ${a})`);
          g.addColorStop(0.45, `rgba(255, 146, 198, ${a * 0.72})`);
          g.addColorStop(1, 'rgba(255, 108, 172, 0)');
        } else {
          g.addColorStop(0, `rgba(255, 250, 220, ${a})`);
          g.addColorStop(0.45, `rgba(248, 202, 98, ${a * 0.7})`);
          g.addColorStop(1, 'rgba(240, 170, 50, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft tip sparkle glow
      if (this.pointer.energy > 0.02) {
        const orbR = this.wandMode === 'orb' ? 26 + Math.min(18, speed * 0.45) : 16 + Math.min(10, speed * 0.25);
        const og = ctx.createRadialGradient(this.pointer.x, this.pointer.y, 1, this.pointer.x, this.pointer.y, orbR * 2.1);
        og.addColorStop(0, `rgba(255, 250, 232, ${0.76 * this.pointer.energy})`);
        og.addColorStop(0.4, `rgba(255, 174, 206, ${0.42 * this.pointer.energy})`);
        og.addColorStop(1, 'rgba(240, 174, 58, 0)');
        ctx.fillStyle = og;
        ctx.beginPath();
        ctx.arc(this.pointer.x, this.pointer.y, orbR * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = this.burstParticles.length - 1; i >= 0; i--) {
        const p = this.burstParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.965;
        p.vy *= 0.965;
        p.life -= p.decay;
        if (p.life <= 0) {
          this.burstParticles.splice(i, 1);
          continue;
        }
        const a = p.life;
        const g = ctx.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, p.r * 3.6);
        g.addColorStop(0, `hsla(${p.hue}, 100%, 92%, ${a})`);
        g.addColorStop(0.45, `hsla(${p.hue}, 94%, 68%, ${a * 0.68})`);
        g.addColorStop(1, `hsla(${p.hue}, 90%, 52%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2.5 Anime Card-Strike Effects: Sacred Light Pillar + Tilted Seal Rings + Ribbons + Cross Flare
      // (A) Rising vertical sacred light pillar
      for (let i = this.magicPillars.length - 1; i >= 0; i--) {
        const pl = this.magicPillars[i];
        pl.life -= pl.decay;
        if (pl.life <= 0) {
          this.magicPillars.splice(i, 1);
          continue;
        }
        const curW = pl.width * (0.45 + Math.sin(pl.life * Math.PI) * 0.65);
        const pg = ctx.createLinearGradient(pl.x - curW * 0.5, 0, pl.x + curW * 0.5, 0);
        const coreColor = pl.isSakura
          ? `rgba(255, 224, 240, ${pl.life * 0.68})`
          : `rgba(255, 246, 206, ${pl.life * 0.62})`;
        const midColor = pl.isSakura
          ? `rgba(255, 132, 192, ${pl.life * 0.42})`
          : `rgba(255, 194, 108, ${pl.life * 0.36})`;
        pg.addColorStop(0, 'rgba(255, 180, 140, 0)');
        pg.addColorStop(0.28, midColor);
        pg.addColorStop(0.5, coreColor);
        pg.addColorStop(0.72, midColor);
        pg.addColorStop(1, 'rgba(255, 180, 140, 0)');
        ctx.fillStyle = pg;
        ctx.fillRect(pl.x - curW * 0.5, 0, curW, H);
      }

      // (B) 3D-tilted dual rotating magic seal rings around the struck card
      for (let i = this.tiltedRings.length - 1; i >= 0; i--) {
        const tr = this.tiltedRings[i];
        tr.r += (tr.maxR - tr.r) * 0.13 + 3.2;
        tr.phase += tr.spin;
        tr.life -= tr.decay;
        if (tr.life <= 0) {
          this.tiltedRings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(tr.x, tr.y);
        ctx.rotate(tr.rot);
        ctx.scale(1, tr.tiltY);

        ctx.strokeStyle = tr.isSakura
          ? `rgba(255, 168, 214, ${tr.life * 0.92})`
          : `rgba(255, 228, 142, ${tr.life * 0.92})`;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, tr.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 250, 232, ${tr.life * 0.58})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, tr.r * 0.86, 0, Math.PI * 2);
        ctx.stroke();

        // Orbiting rune spark nodes along tilted ring
        for (let k = 0; k < 12; k++) {
          const a = tr.phase + (Math.PI * 2 / 12) * k;
          ctx.fillStyle = `rgba(255, 246, 214, ${tr.life})`;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * tr.r, Math.sin(a) * tr.r, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // (C) Spiraling pink-gold anime release light ribbons swirling upwards
      for (let i = this.lightRibbons.length - 1; i >= 0; i--) {
        const rb = this.lightRibbons[i];
        rb.progress += rb.speed;
        if (rb.progress <= 1.0) {
          const p = rb.progress;
          const ang = rb.baseAngle + p * Math.PI * 3.4;
          const rad = rb.radiusX * (0.55 + Math.sin(p * Math.PI) * 0.65);
          const rx = rb.cx + Math.cos(ang) * rad;
          const ry = rb.cy + 140 - p * rb.riseH + Math.sin(ang) * 28;
          rb.points.push({ x: rx, y: ry, alpha: 1 });
        }
        for (let k = rb.points.length - 1; k >= 0; k--) {
          rb.points[k].alpha -= 0.045;
          if (rb.points[k].alpha <= 0) rb.points.splice(k, 1);
        }
        if (rb.progress > 1.0 && rb.points.length === 0) {
          this.lightRibbons.splice(i, 1);
          continue;
        }
        if (rb.points.length > 2) {
          for (let k = 1; k < rb.points.length; k++) {
            const p0 = rb.points[k - 1];
            const p1 = rb.points[k];
            const a = p1.alpha;
            ctx.strokeStyle = rb.isSakura
              ? `rgba(255, 152, 206, ${a * 0.85})`
              : `rgba(255, 224, 132, ${a * 0.85})`;
            ctx.lineWidth = 2 + a * 6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();

            ctx.strokeStyle = `rgba(255, 252, 240, ${a * 0.9})`;
            ctx.lineWidth = 1 + a * 2.2;
            ctx.stroke();
          }
        }
      }

      // (D) Sharp 8-point anime cross flare flash right at impact point
      for (let i = this.impactFlares.length - 1; i >= 0; i--) {
        const fl = this.impactFlares[i];
        fl.life -= fl.decay;
        fl.rot += 0.015;
        if (fl.life <= 0) {
          this.impactFlares.splice(i, 1);
          continue;
        }
        const ease = Math.sin(Math.min(1, (1 - fl.life) * 2.2) * (Math.PI / 2));
        const sz = fl.maxSize * (0.35 + ease * 0.75);
        ctx.save();
        ctx.translate(fl.x, fl.y);
        ctx.rotate(fl.rot);
        ctx.globalAlpha = fl.life;

        // Luminous core flash sphere
        const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, sz * 0.55);
        cg.addColorStop(0, 'rgba(255, 255, 255, 1)');
        cg.addColorStop(0.35, fl.isSakura ? 'rgba(255, 168, 214, 0.85)' : 'rgba(255, 232, 146, 0.85)');
        cg.addColorStop(1, 'rgba(255, 160, 120, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, sz * 0.55, 0, Math.PI * 2);
        ctx.fill();

        // Main sharp 4-point cross spike
        this.drawSharpSpikeStar(ctx, 0, 0, sz, sz * 0.08, '#ffffff');
        // Secondary diagonal golden-pink spikes
        ctx.rotate(Math.PI / 4);
        this.drawSharpSpikeStar(ctx, 0, 0, sz * 0.62, sz * 0.06, fl.isSakura ? '#ffb2da' : '#ffe696');
        ctx.restore();
      }

      ctx.restore();

      // 3. Draw Cardcaptor Sakura Sealing Wand / Star Wand cursor
      // (Priority: choreographed strike-down animation when tapping a Clow Card!)
      if (this.strikeAnim) {
        const st = this.strikeAnim;
        const elapsed = now - st.startTime;
        const p = Math.min(1, elapsed / st.duration);

        let wx, wy, wAngle, wAlpha = 1;
        // Exact rotated tip offset of pointed beak (-14, 42) * 1.12 at -0.42 rad is (+5, +49)
        const impactX = st.targetX - 5;
        const impactY = st.targetY - 49;

        if (p < 0.28) {
          // Phase 1: Raise wand high above-right of card to wind up!
          const t = p / 0.28;
          const ease = 1 - Math.pow(1 - t, 3);
          const raiseX = impactX + 62;
          const raiseY = impactY - 82;
          wx = st.startX + (raiseX - st.startX) * ease;
          wy = st.startY + (raiseY - st.startY) * ease;
          wAngle = 0.24 + 0.58 * ease; // tilt tip UPWARD (+0.82 rad swings left bird-head upward!)
        } else if (p < 0.44) {
          // Phase 2: Crisp rapid strike downward onto the Clow Card!
          const t = (p - 0.28) / 0.16;
          const ease = t * t * (3 - 2 * t);
          const raiseX = impactX + 62;
          const raiseY = impactY - 82;
          wx = raiseX + (impactX - raiseX) * ease;
          wy = raiseY + (impactY - raiseY) * ease;
          wAngle = 0.82 - 1.24 * ease; // swing decisively down to -0.42 rad so beak taps card!
        } else {
          // Trigger anime impact FX & card flip exactly on strike contact!
          if (!st.impacted) {
            st.impacted = true;
            this.spawnAnimeStrikeFX(st.targetX, st.targetY, st.isSakura);
            if (typeof st.onImpact === 'function') st.onImpact();
          }
          // Phase 3: Crisp rebound lift & graceful fade-out so revealed card is unobstructed
          const t = (p - 0.44) / 0.56;
          const rebound = Math.sin(Math.min(1, t * 2.2) * (Math.PI / 2));
          wx = impactX + rebound * 78;
          wy = impactY - rebound * 64;
          wAngle = -0.42 + rebound * 0.72;
          wAlpha = Math.max(0, 1 - Math.max(0, (t - 0.28) / 0.72));
        }

        // Emit golden-pink charge & strike sparks along wand tip arc
        if (p < 0.55) {
          this.emitWandTrail(wx - 18, wy + 18, 0, -4, 14);
        }

        ctx.save();
        ctx.globalAlpha = wAlpha;
        if (this.wandMode === 'star') {
          this.drawStarWand(ctx, wx, wy, wAngle - 0.82);
        } else {
          this.drawSealingWand(ctx, wx, wy, wAngle);
        }
        ctx.restore();

        if (p >= 1) {
          this.strikeAnim = null;
        }
      } else if (this.pointer.energy > 0.04 && this.wandMode !== 'orb') {
        ctx.save();
        ctx.globalAlpha = this.pointer.energy;
        if (this.wandMode === 'sealing') {
          this.drawSealingWand(ctx, this.pointer.x, this.pointer.y, this.wandAngle - this.wandTapPulse * 0.28);
        } else {
          this.drawStarWand(ctx, this.pointer.x, this.pointer.y, this.wandAngle - 0.82 - this.wandTapPulse * 0.28);
        }
        ctx.restore();
      }
    }

    drawSharpSpikeStar(ctx, x, y, len, halfW, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.quadraticCurveTo(halfW * 0.35, -halfW * 0.35, len, 0);
      ctx.quadraticCurveTo(halfW * 0.35, halfW * 0.35, 0, len);
      ctx.quadraticCurveTo(-halfW * 0.35, halfW * 0.35, -len, 0);
      ctx.quadraticCurveTo(-halfW * 0.35, -halfW * 0.35, 0, -len);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // =======================================================================
    // Official Side-Profile Bird-Head Sealing Wand (百变小樱原版鸟头封印之杖)
    // Matched to CLAMP artwork: long white swept-up wings, pearl-white round
    // head, large faceted pink gem eye, golden lower jaw collar, curved rosy
    // red bird beak, slender candy-pink staff, and gold-ringed pink finial.
    // =======================================================================
    drawSealingWand(ctx, x, y, angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(1.12, 1.12);

      // Soft magical warm-pink aura
      ctx.shadowColor = 'rgba(255, 178, 212, 0.52)';
      ctx.shadowBlur = 14;

      // 1. Slender glossy candy-pink staff shaft extending to the right-bottom
      const shaftGrad = ctx.createLinearGradient(18, -7, 18, 7);
      shaftGrad.addColorStop(0, '#ff9bc0');
      shaftGrad.addColorStop(0.35, '#ff5c93');
      shaftGrad.addColorStop(0.75, '#dc2c68');
      shaftGrad.addColorStop(1, '#a91b4c');
      ctx.fillStyle = shaftGrad;
      ctx.strokeStyle = '#991844';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.roundRect(18, -5.2, 138, 10.4, 5.2);
      ctx.fill();
      ctx.stroke();

      // Glossy specular highlight ribbon along top of pink staff
      ctx.fillStyle = 'rgba(255, 232, 242, 0.55)';
      ctx.beginPath();
      ctx.roundRect(22, -3.4, 130, 2.5, 1.5);
      ctx.fill();

      // 2. Staff tail golden triple-ring collar + small pink ruby bead finial
      ctx.fillStyle = '#f8d262';
      ctx.strokeStyle = '#a87414';
      ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.roundRect(150, -7.2, 4.5, 14.4, 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(155.5, -8.2, 5.2, 16.4, 2.2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(161.5, -6.4, 3.6, 12.8, 1.8); ctx.fill(); ctx.stroke();

      const tailGem = ctx.createRadialGradient(167, -2, 1, 168.5, 0, 6);
      tailGem.addColorStop(0, '#ffd6e6');
      tailGem.addColorStop(0.55, '#f2437d');
      tailGem.addColorStop(1, '#9e1947');
      ctx.fillStyle = tailGem;
      ctx.beginPath(); ctx.arc(168.5, 0, 5.2, 0, Math.PI * 2); ctx.fill();

      // 3. Swept-up twin white angel wings rising behind/above the bird head
      // Back wing (slightly taller & softer shade for depth)
      ctx.save();
      const backWingGrad = ctx.createLinearGradient(-16, -54, 18, -6);
      backWingGrad.addColorStop(0, '#ffffff');
      backWingGrad.addColorStop(0.75, '#f0eaf4');
      backWingGrad.addColorStop(1, '#d8cee2');
      ctx.fillStyle = backWingGrad;
      ctx.strokeStyle = '#c4b8cc';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(4, -6);
      ctx.bezierCurveTo(2, -24, -10, -44, -22, -55);
      ctx.bezierCurveTo(-13, -52, -2, -40, 5, -31);
      ctx.bezierCurveTo(7, -40, 2, -49, -6, -54);
      ctx.bezierCurveTo(9, -46, 18, -28, 18, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Front main wing (crisp snowy white feathered silhouette matching official art)
      const frontWingGrad = ctx.createLinearGradient(-28, -50, 14, 0);
      frontWingGrad.addColorStop(0, '#ffffff');
      frontWingGrad.addColorStop(0.68, '#fff9fb');
      frontWingGrad.addColorStop(1, '#e6dce8');
      ctx.fillStyle = frontWingGrad;
      ctx.strokeStyle = '#cabcd0';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.bezierCurveTo(-14, -26, -26, -42, -32, -52);
      ctx.bezierCurveTo(-22, -49, -12, -39, -5, -28);
      ctx.bezierCurveTo(-8, -38, -14, -46, -18, -50);
      ctx.bezierCurveTo(-5, -43, 6, -28, 12, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle feather crease line
      ctx.strokeStyle = 'rgba(182, 168, 194, 0.55)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.quadraticCurveTo(-14, -28, -23, -43);
      ctx.stroke();
      ctx.restore();

      // 4. Sharp Pointed Hooked Bird Beak (百变小樱原版经典尖鸟嘴，绝非圆嘴！)
      ctx.save();
      const beakGrad = ctx.createLinearGradient(-22, 6, 4, 42);
      beakGrad.addColorStop(0, '#ff88b0');
      beakGrad.addColorStop(0.4, '#f03470');
      beakGrad.addColorStop(0.78, '#c5184d');
      beakGrad.addColorStop(1, '#8c0d35');
      ctx.fillStyle = beakGrad;
      ctx.strokeStyle = '#7e0d33';
      ctx.lineWidth = 1.3;

      // Upper pointed avian beak: sleek outer curve tapering to a crisp sharp hooked point
      ctx.beginPath();
      ctx.moveTo(-16, 4);
      ctx.bezierCurveTo(-24, 15, -24, 30, -14, 42); // sharp downward-hooked beak tip at (-14, 42)!
      ctx.quadraticCurveTo(-5, 34, -2, 23);         // crisp concave cutting edge
      ctx.lineTo(5, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lower tucked beak (slightly shorter, sharp inner wedge forming realistic closed bird beak)
      const lowerBeakGrad = ctx.createLinearGradient(-10, 18, 9, 34);
      lowerBeakGrad.addColorStop(0, '#dd2862');
      lowerBeakGrad.addColorStop(1, '#921039');
      ctx.fillStyle = lowerBeakGrad;
      ctx.beginPath();
      ctx.moveTo(-10, 34);
      ctx.quadraticCurveTo(2, 31, 8, 20);
      ctx.lineTo(4, 11);
      ctx.lineTo(-3, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crisp mouth-line crease separating upper & lower pointed beak
      ctx.strokeStyle = '#6d0a2b';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-11, 35);
      ctx.quadraticCurveTo(-2, 26, 4, 15);
      ctx.stroke();

      // Sharp glossy specular facet along outer ridge of pointed beak
      ctx.fillStyle = 'rgba(255, 226, 238, 0.72)';
      ctx.beginPath();
      ctx.moveTo(-15, 9);
      ctx.quadraticCurveTo(-20, 20, -15, 34);
      ctx.quadraticCurveTo(-12, 24, -10, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 5. Sculpted Golden Collar & Crescent Cradle embracing the bird head & neck
      const goldGrad = ctx.createLinearGradient(-16, -12, 28, 22);
      goldGrad.addColorStop(0, '#fff4ba');
      goldGrad.addColorStop(0.42, '#f5c74c');
      goldGrad.addColorStop(0.8, '#d49622');
      goldGrad.addColorStop(1, '#9e670e');

      ctx.fillStyle = goldGrad;
      ctx.strokeStyle = '#99640d';
      ctx.lineWidth = 1.25;

      // Golden neck join rings connecting head to pink staff
      ctx.beginPath();
      ctx.roundRect(14, -9.5, 9, 19, 4.2);
      ctx.fill();
      ctx.stroke();

      // Golden lower crescent collar cradling under white head above the beak
      ctx.beginPath();
      ctx.arc(-2, 0, 18.8, -0.35, Math.PI * 1.18, false);
      ctx.bezierCurveTo(-18, 12, -22, 4, -19, -4);
      ctx.bezierCurveTo(-14, 9, 5, 11, 16, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Small sculpted gold scroll accent at neck base
      ctx.beginPath();
      ctx.arc(14, 7, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 6. Iconic Pearl-White Round Bird Head (sits cleanly inside golden cradle)
      const headGrad = ctx.createRadialGradient(-7, -7, 2, -2, -2, 18);
      headGrad.addColorStop(0, '#ffffff');
      headGrad.addColorStop(0.7, '#fff7fa');
      headGrad.addColorStop(1, '#e4d6e0');
      ctx.fillStyle = headGrad;
      ctx.strokeStyle = '#d4a138';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-2, -2, 15.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 7. Large Luminous Faceted Pink Gem Eye in center of white bird head
      // Thin gold bezel around gem
      ctx.fillStyle = '#f3c349';
      ctx.beginPath();
      ctx.arc(-2.5, -1.5, 9.6, 0, Math.PI * 2);
      ctx.fill();

      const gemGrad = ctx.createRadialGradient(-5, -4, 1.2, -2.5, -1.5, 8.6);
      gemGrad.addColorStop(0, '#ffd8e8');
      gemGrad.addColorStop(0.35, '#ff6ea4');
      gemGrad.addColorStop(0.78, '#e32b6a');
      gemGrad.addColorStop(1, '#9c1244');
      ctx.fillStyle = gemGrad;
      ctx.beginPath();
      ctx.arc(-2.5, -1.5, 8.2, 0, Math.PI * 2);
      ctx.fill();

      // Crisp specular sparkles on pink gem eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-5.2, -4.4, 2.5, 1.6, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0.8, 1.8, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glowing 4-point star sparkle right at the sharp beak tip!
      ctx.shadowBlur = 16;
      this.drawTinyStar(ctx, -14, 42, 6.8, '#fff5cc');

      ctx.restore();
    }

    // =======================================================================
    // Star Wand (百变小樱 · 第三季星之杖)
    // =======================================================================
    drawStarWand(ctx, x, y, angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      ctx.shadowColor = 'rgba(255, 162, 212, 0.65)';
      ctx.shadowBlur = 14;

      // Pastel pink staff shaft
      const shaft = ctx.createLinearGradient(-4, 24, 4, 130);
      shaft.addColorStop(0, '#ffa3c8');
      shaft.addColorStop(0.5, '#f05f97');
      shaft.addColorStop(1, '#c4356e');
      ctx.fillStyle = shaft;
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-4.2, 24, 8.4, 106, 4.2);
      ctx.fill();
      ctx.stroke();

      // Gold rings & tail star
      ctx.fillStyle = '#f9d56e';
      ctx.beginPath(); ctx.roundRect(-7.5, 22, 15, 5, 2.5); ctx.fill();
      this.drawTinyStar(ctx, 0, 134, 8, '#ffe696');

      // White wings
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.scale(side, 1);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#f2b8d0';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(15, 10);
        ctx.bezierCurveTo(32, -2, 46, -5, 48, 4);
        ctx.bezierCurveTo(43, 12, 34, 15, 38, 19);
        ctx.bezierCurveTo(28, 25, 18, 22, 14, 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Outer crimson-pink ring halo
      ctx.strokeStyle = '#ff68a2';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 6, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffe9a6';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 6, 20.5, 0, Math.PI * 2);
      ctx.stroke();

      // Inner 5-point gleaming golden star
      ctx.fillStyle = '#ffe384';
      ctx.strokeStyle = '#fff9df';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const r = i % 2 === 0 ? 15.5 : 6.8;
        const px = Math.cos(a) * r;
        const py = 6 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tip starlight sparkle
      this.drawTinyStar(ctx, 0, -16, 8, '#fff8d4');

      ctx.restore();
    }
  }

  global.StarfieldAndFX = StarfieldAndFX;
})(window);
