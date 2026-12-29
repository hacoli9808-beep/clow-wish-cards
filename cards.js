/* ==========================================================================
   cards.js — 正统红金库洛牌背 + 10 张具象反差奇愿库洛牌 + 隐藏粉金小樱牌 + 存图海报
   ========================================================================== */

(function (global) {
  'use strict';

  const DEFAULT_CARDS_META = [
    {
      id: 'weight',
      enTitle: 'THE WEIGHT',
      subBadge: 'CLOW WISH · NO.01',
      wish: '体重变存款',
      quote: '每轻一斤余额暴涨一万，脂肪无罪，全部折现！',
      theme: 'weight',
      isSakura: false
    },
    {
      id: 'mute_boss',
      enTitle: 'THE MUTE',
      subBadge: 'CLOW WISH · NO.02',
      wish: '下班老板失忆',
      quote: '18:00 封印生效，所有工作消息自动散成樱花退散！',
      theme: 'mute_boss',
      isSakura: false
    },
    {
      id: 'zero_cal',
      enTitle: 'THE CALORIE',
      subBadge: 'CLOW WISH · NO.03',
      wish: '奶茶热量清零',
      quote: '凡入口之奶茶与夜宵，皆自动转化为纯快乐！',
      theme: 'zero_cal',
      isSakura: false
    },
    {
      id: 'hair',
      enTitle: 'THE HAIR',
      subBadge: 'CLOW WISH · NO.04',
      wish: '发际线原地反攻',
      quote: '每掉一根原地长三根，熬夜再晚发量照样封神！',
      theme: 'hair',
      isSakura: false
    },
    {
      id: 'sleep',
      enTitle: 'THE SLEEP',
      subBadge: 'CLOW WISH · NO.05',
      wish: '睡5小时顶10小时',
      quote: '时间魔法折叠生效：凌晨两点睡，早起照样满血复活！',
      theme: 'sleep',
      isSakura: false
    },
    {
      id: 'green_light',
      enTitle: 'THE GREEN',
      subBadge: 'CLOW WISH · NO.06',
      wish: '出门一路全绿灯',
      quote: '红灯退散、电梯秒开，打卡永远早到一分钟！',
      theme: 'green_light',
      isSakura: false
    },
    {
      id: 'front_row',
      enTitle: 'THE FRONT',
      subBadge: 'CLOW WISH · NO.07',
      wish: '抢票永远第一排',
      quote: '网速手速双开挂，大麦 12306 见你自动让路！',
      theme: 'front_row',
      isSakura: false
    },
    {
      id: 'waive',
      enTitle: 'THE WAIVE',
      subBadge: 'CLOW WISH · NO.08',
      wish: '刷卡永远免单',
      quote: '账单已由宇宙买单，余额只增不减！',
      theme: 'waive',
      isSakura: false
    },
    {
      id: 'extra_zero',
      enTitle: 'THE ZERO',
      subBadge: 'CLOW WISH · NO.09',
      wish: '工资条多打个零',
      quote: '数字星辰移位，本月入账通知多出惊喜一位！',
      theme: 'extra_zero',
      isSakura: false
    },
    {
      id: 'sakura_miracle',
      enTitle: 'THE MIRACLE',
      subBadge: '★ 隐藏 SSR · 小樱牌 ★',
      wish: '万愿直接显化',
      quote: '隐藏粉金小樱牌已激活！你脑海里刚闪过的愿望，马上成真！',
      theme: 'sakura_miracle',
      isSakura: true
    }
  ];

  async function loadManifest() {
    try {
      const res = await fetch('./assets/manifest.json', { cache: 'no-store' });
      if (!res.ok) return {};
      return await res.json();
    } catch (_) {
      return {};
    }
  }

  // =========================================================================
  // 1. Authentic Crimson & Antique Gold Clow Card Back (760 x 1230)
  // =========================================================================
  function createClowCardBackDataURL() {
    const W = 760;
    const H = 1230;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    // Deep royal crimson velvet base
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, H * 0.68);
    bg.addColorStop(0, '#8a1b2e');
    bg.addColorStop(0.52, '#5e1020');
    bg.addColorStop(1, '#310610');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle vintage radial damask glow
    const goldGrad = ctx.createLinearGradient(0, 0, W, H);
    goldGrad.addColorStop(0, '#ffefc0');
    goldGrad.addColorStop(0.28, '#e0b152');
    goldGrad.addColorStop(0.52, '#fff5cf');
    goldGrad.addColorStop(0.76, '#c99335');
    goldGrad.addColorStop(1, '#f7d886');

    // Outer double ornamental Clow borders
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 6;
    roundRect(ctx, 20, 20, W - 40, H - 40, 16);
    ctx.stroke();

    ctx.lineWidth = 2.2;
    roundRect(ctx, 36, 36, W - 72, H - 72, 10);
    ctx.stroke();

    // Inner framed rectangle with subtle dark crimson inset
    ctx.strokeStyle = 'rgba(255, 224, 152, 0.55)';
    ctx.lineWidth = 1.4;
    roundRect(ctx, 54, 54, W - 108, H - 108, 6);
    ctx.stroke();

    // Classical 4-corner Clow scroll flourishes
    function drawCornerScroll() {
      ctx.save();
      ctx.strokeStyle = goldGrad;
      ctx.fillStyle = goldGrad;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(62, 168);
      ctx.bezierCurveTo(62, 102, 102, 62, 168, 62);
      ctx.stroke();
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(62, 128);
      ctx.quadraticCurveTo(106, 118, 128, 62);
      ctx.stroke();
      drawFourPointStar(ctx, 94, 94, 14, '#fff0bc');
      ctx.beginPath(); ctx.arc(178, 62, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(62, 178, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    [[1, 1, 0, 0], [-1, 1, W, 0], [1, -1, 0, H], [-1, -1, W, H]].forEach(([sx, sy, tx, ty]) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(sx, sy);
      drawCornerScroll();
      ctx.restore();
    });

    // Vertical celestial axis line
    ctx.strokeStyle = 'rgba(255, 224, 148, 0.65)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(W / 2, 74);
    ctx.lineTo(W / 2, H - 74);
    ctx.stroke();

    // Top & Bottom Sun & Moon medallions (Iconic Clow Card back symmetry!)
    [1, -1].forEach((dir) => {
      ctx.save();
      ctx.translate(W / 2, dir === 1 ? 215 : H - 215);
      if (dir === -1) ctx.scale(1, -1);

      // Decorative arch crown above medallion
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 104, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      // Sun rays
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI * 2 / 16) * i;
        const r1 = 44;
        const r2 = i % 2 === 0 ? 86 : 66;
        ctx.lineWidth = i % 2 === 0 ? 3 : 1.6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }

      // Golden Sun disc (top) / Crescent moon pair (sides)
      ctx.fillStyle = goldGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5e1020';
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
      drawFourPointStar(ctx, 0, 0, 22, '#ffefc0');

      // Flanking crescent moons
      [-1, 1].forEach((s) => {
        ctx.save();
        ctx.translate(s * 162, 16);
        if (s === -1) ctx.scale(-1, 1);
        ctx.fillStyle = goldGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0.25 * Math.PI, 1.75 * Math.PI);
        ctx.arc(9, 0, 21, 1.65 * Math.PI, 0.35 * Math.PI, true);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });

      ctx.restore();
    });

    // Grand Central Clow Crest: Sacred Magic Circle + Twin Wings + Star Emblem
    ctx.save();
    ctx.translate(W / 2, H / 2);

    // Outer luminous crimson-gold diamond halo
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -245);
    ctx.lineTo(195, 0);
    ctx.lineTo(0, 245);
    ctx.lineTo(-195, 0);
    ctx.closePath();
    ctx.stroke();

    // Inner circles
    [168, 152, 114].forEach((r, idx) => {
      ctx.strokeStyle = idx === 1 ? 'rgba(255, 228, 158, 0.55)' : goldGrad;
      ctx.lineWidth = idx === 0 ? 3.2 : 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Twin symmetrical celestial wings spreading from center
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.scale(side, 1);
      ctx.fillStyle = 'rgba(248, 212, 122, 0.24)';
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(42, -16);
      ctx.bezierCurveTo(118, -110, 248, -125, 276, -54);
      ctx.bezierCurveTo(240, -28, 200, -24, 232, 0);
      ctx.bezierCurveTo(194, 24, 154, 20, 182, 46);
      ctx.bezierCurveTo(132, 62, 82, 44, 42, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Hexagram inside central medallion
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 2.2;
    for (let t = 0; t < 2; t++) {
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const a = (Math.PI * 2 / 3) * k + (t * Math.PI / 3) - Math.PI / 2;
        const px = Math.cos(a) * 112;
        const py = Math.sin(a) * 112;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Center glowing 8-point star jewel
    ctx.fillStyle = '#4a0b18';
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 3;
    ctx.stroke();
    drawEightPointStar(ctx, 0, 0, 42, '#fff2be');

    ctx.restore();

    return c.toDataURL('image/png');
  }

  // =========================================================================
  // 2. Concrete Hilarious Wish Illustrations in Vintage Clow Art Nouveau Style
  // =========================================================================
  function createWishArtDataURL(theme) {
    const W = 700;
    const H = 860;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    // Warm Art-Nouveau Clow Card sky backdrop tailored to each wish
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.42, 45, W * 0.5, H * 0.5, H * 0.72);
    if (theme === 'sakura_miracle') {
      bg.addColorStop(0, '#ffd4ea');
      bg.addColorStop(0.42, '#c84b86');
      bg.addColorStop(1, '#3b0e2d');
    } else if (theme === 'green_light') {
      bg.addColorStop(0, '#1e5c4a');
      bg.addColorStop(0.5, '#132836');
      bg.addColorStop(1, '#09101f');
    } else if (theme === 'sleep' || theme === 'front_row') {
      bg.addColorStop(0, '#442b6a');
      bg.addColorStop(0.48, '#1e1438');
      bg.addColorStop(1, '#0c081a');
    } else if (theme === 'mute_boss') {
      bg.addColorStop(0, '#6b2848');
      bg.addColorStop(0.48, '#2b132b');
      bg.addColorStop(1, '#10081a');
    } else {
      bg.addColorStop(0, '#6a3c1d');
      bg.addColorStop(0.48, '#321723');
      bg.addColorStop(1, '#120816');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Art-Nouveau decorative golden halo arch behind every subject (keeps all 10 cards 100% cohesive!)
    drawArtNouveauHalo(ctx, W * 0.5, H * 0.42, 235, theme === 'sakura_miracle');

    // Soft floating magical bokeh dots
    for (let i = 0; i < 36; i++) {
      const bx = ((Math.sin(i * 41.3 + theme.length * 9) * 10000) % 1 + 1) % 1 * W;
      const by = ((Math.cos(i * 77.9 + theme.length * 4) * 10000) % 1 + 1) % 1 * H;
      const br = 6 + (i % 6) * 5;
      const g = ctx.createRadialGradient(bx, by, 1, bx, by, br);
      g.addColorStop(0, theme === 'sakura_miracle' ? 'rgba(255, 224, 240, 0.42)' : 'rgba(255, 226, 148, 0.34)');
      g.addColorStop(1, 'rgba(255, 200, 120, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
    }

    // Dispatch bespoke concrete illustration
    switch (theme) {
      case 'weight': drawSceneWeightToCash(ctx); break;
      case 'mute_boss': drawSceneMuteBoss(ctx); break;
      case 'zero_cal': drawSceneZeroCalorie(ctx); break;
      case 'hair': drawSceneHairComeback(ctx); break;
      case 'sleep': drawSceneSuperSleep(ctx); break;
      case 'green_light': drawSceneAllGreenLight(ctx); break;
      case 'front_row': drawSceneFrontRowTicket(ctx); break;
      case 'waive': drawSceneFreeCard(ctx); break;
      case 'extra_zero': drawSceneExtraZero(ctx); break;
      case 'sakura_miracle': drawSceneSakuraMiracle(ctx); break;
      default: drawSceneWeightToCash(ctx);
    }

    // Crisp sparkling foreground stars
    for (let i = 0; i < 18; i++) {
      const sx = ((Math.sin(i * 19.3 + theme.length * 13) * 10000) % 1 + 1) % 1 * (W - 80) + 40;
      const sy = ((Math.cos(i * 53.7 + theme.length * 7) * 10000) % 1 + 1) % 1 * (H - 80) + 40;
      drawFourPointStar(ctx, sx, sy, 6 + (i % 4) * 2.5, 'rgba(255, 246, 208, 0.9)');
    }

    return c.toDataURL('image/png');
  }

  function drawArtNouveauHalo(ctx, cx, cy, r, isSakura) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = isSakura ? 'rgba(255, 224, 240, 0.65)' : 'rgba(248, 212, 130, 0.45)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, r - 18, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * 2 / 24) * i;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - 18), Math.sin(a) * (r - 18));
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Scene 1: 体重变存款 (Golden Balance Scale: -10kg weight -> overflowing Gold Ingots & Bankbook)
  function drawSceneWeightToCash(ctx) {
    ctx.save();
    // Ornate golden balance stand
    const gold = makeGoldGrad(ctx, 180, 220, 520, 720);
    ctx.strokeStyle = gold;
    ctx.fillStyle = gold;
    ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(350, 220); ctx.lineTo(350, 680); ctx.stroke();
    roundRect(ctx, 250, 668, 200, 32, 14); ctx.fill();

    // Tilted golden balance beam (right side heavy with cash & gold!)
    ctx.save();
    ctx.translate(350, 290);
    ctx.rotate(0.18);
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-200, 0); ctx.lineTo(200, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Left pan (high & light): tiny scale showing -10kg
    ctx.strokeStyle = 'rgba(255, 232, 165, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(156, 255); ctx.lineTo(116, 405); ctx.moveTo(156, 255); ctx.lineTo(196, 405); ctx.stroke();
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.arc(156, 405, 62, 0, Math.PI); ctx.fill();

    // Cute bathroom scale tile on left pan
    ctx.fillStyle = '#fff5e0';
    ctx.strokeStyle = '#d49a3a';
    ctx.lineWidth = 4;
    roundRect(ctx, 110, 336, 92, 68, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#992038';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('-10kg', 156, 380);

    // Right pan (low & overflowing): gleaming bankbook + gold ingots!
    ctx.strokeStyle = 'rgba(255, 232, 165, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(542, 326); ctx.lineTo(490, 495); ctx.moveTo(542, 326); ctx.lineTo(594, 495); ctx.stroke();
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.arc(542, 495, 76, 0, Math.PI); ctx.fill();

    // Overflowing gold ingots & coins
    drawGoldCoinsCluster(ctx, 542, 488, 22);
    drawYuanbao(ctx, 542, 446, 1.15);

    // Floating bank balance banner
    ctx.fillStyle = 'rgba(122, 22, 42, 0.94)';
    ctx.strokeStyle = '#ffdf88';
    ctx.lineWidth = 4;
    roundRect(ctx, 180, 560, 340, 86, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff1b8';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('¥ 888,888', 350, 616);

    // Magic conversion arrow
    ctx.strokeStyle = '#ff98c4';
    ctx.lineWidth = 5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(228, 355); ctx.quadraticCurveTo(355, 290, 468, 390); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Scene 2: 下班老板失忆 (18:00 Clock + Chat Bubble "在吗" disintegrating into Sakura petals!)
  function drawSceneMuteBoss(ctx) {
    ctx.save();
    // Glowing 18:00 sunset clock at top
    const cg = ctx.createRadialGradient(350, 240, 12, 350, 240, 118);
    cg.addColorStop(0, '#fff7d8');
    cg.addColorStop(0.65, '#f2c15a');
    cg.addColorStop(1, 'rgba(242, 193, 90, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(350, 240, 118, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#fff5df';
    ctx.strokeStyle = '#c88d2c';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(350, 240, 84, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#75182d';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('18:00', 350, 242);

    // Vintage smartphone frame in center
    ctx.fillStyle = '#1b122b';
    ctx.strokeStyle = '#ebd083';
    ctx.lineWidth = 6;
    roundRect(ctx, 195, 368, 310, 390, 34); ctx.fill(); ctx.stroke();

    // Chat bubble "老板：在吗，改一下…" fading & crossed by Sakura seal
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    roundRect(ctx, 226, 420, 215, 62, 14); ctx.fill();
    ctx.fillStyle = 'rgba(255, 224, 232, 0.55)';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('老板：在吗？加个班', 242, 452);

    // Big red-gold "已自动撤回 · 失忆封印" stamp
    ctx.save();
    ctx.translate(350, 560);
    ctx.rotate(-0.14);
    ctx.fillStyle = 'rgba(182, 32, 68, 0.92)';
    ctx.strokeStyle = '#ffe296';
    ctx.lineWidth = 5;
    roundRect(ctx, -124, -46, 248, 92, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 34px "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('消息已封印', 0, -4);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = '#ffd0e2';
    ctx.fillText('对方正在原地失忆…', 0, 28);
    ctx.restore();

    // Dissolving sakura petals flying out of phone
    for (let i = 0; i < 16; i++) {
      drawSakuraPetal(ctx, 415 + (i * 19) % 165, 385 + (i * 31) % 175, 11 + (i % 5) * 2, i * 0.7);
    }
    ctx.restore();
  }

  // Scene 3: 奶茶热量清零 (Holy Glowing Pearl Milk Tea + "0 kcal" Magic Ring)
  function drawSceneZeroCalorie(ctx) {
    ctx.save();
    // Holy sunburst behind cup
    const aura = ctx.createRadialGradient(350, 440, 20, 350, 440, 240);
    aura.addColorStop(0, 'rgba(255, 234, 168, 0.65)');
    aura.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(350, 440, 240, 0, Math.PI * 2); ctx.fill();

    // Giant straw
    ctx.save();
    ctx.translate(375, 260);
    ctx.rotate(0.14);
    ctx.fillStyle = '#e0588c';
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3;
    roundRect(ctx, -14, -100, 28, 220, 8); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Boba tea cup body
    const cupGrad = ctx.createLinearGradient(230, 320, 470, 690);
    cupGrad.addColorStop(0, '#fff4df');
    cupGrad.addColorStop(0.28, '#e8b67c');
    cupGrad.addColorStop(0.85, '#b8763e');
    cupGrad.addColorStop(1, '#7a451c');
    ctx.fillStyle = cupGrad;
    ctx.strokeStyle = '#ffdf92';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(232, 340);
    ctx.lineTo(468, 340);
    ctx.lineTo(432, 690);
    ctx.quadraticCurveTo(350, 712, 268, 690);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Creamy cheese foam dome on top
    ctx.fillStyle = '#fff9ec';
    ctx.beginPath();
    ctx.arc(350, 340, 122, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute shiny dark tapioca pearls at bottom
    for (let i = 0; i < 18; i++) {
      const px = 282 + (i % 6) * 27 + (i > 11 ? 10 : 0);
      const py = 656 - Math.floor(i / 6) * 22;
      ctx.fillStyle = '#381b0c';
      ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 232, 188, 0.55)';
      ctx.beginPath(); ctx.arc(px - 4, py - 4, 3.5, 0, Math.PI * 2); ctx.fill();
    }

    // Glowing "0 kcal" golden ribbon seal across cup
    ctx.fillStyle = 'rgba(130, 22, 48, 0.94)';
    ctx.strokeStyle = '#ffe499';
    ctx.lineWidth = 5;
    roundRect(ctx, 200, 456, 300, 96, 48); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff4c4';
    ctx.font = 'bold 50px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('0 kcal', 350, 505);

    // Angel wings on the cup
    drawMiniWings(ctx, 350, 420, 152);
    ctx.restore();
  }

  // Scene 4: 发际线原地反攻 (Luminous Flowing Crown Hair + Golden Sprouts + Zero-Fall Comb)
  function drawSceneHairComeback(ctx) {
    ctx.save();
    // Lush silky wave streams framing a crowned cat/silhouette
    const waveGrad = ctx.createLinearGradient(180, 160, 520, 740);
    waveGrad.addColorStop(0, '#ffe49c');
    waveGrad.addColorStop(0.5, '#d6903e');
    waveGrad.addColorStop(1, '#5a251a');
    ctx.strokeStyle = waveGrad;

    for (let i = -5; i <= 5; i++) {
      ctx.lineWidth = 18 - Math.abs(i) * 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(350 + i * 24, 175 + Math.abs(i) * 10);
      ctx.bezierCurveTo(
        350 + i * 52, 340,
        350 + i * 32 + Math.sin(i) * 45, 520,
        350 + i * 44, 710
      );
      ctx.stroke();
    }

    // Glowing golden crown & sprouting lush leaves at top
    ctx.fillStyle = '#ffe58f';
    ctx.strokeStyle = '#fff8dc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(260, 255);
    ctx.lineTo(275, 165);
    ctx.lineTo(318, 212);
    ctx.lineTo(350, 140);
    ctx.lineTo(382, 212);
    ctx.lineTo(425, 165);
    ctx.lineTo(440, 255);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sparkling "+300% 发量" badge
    ctx.fillStyle = 'rgba(116, 20, 42, 0.94)';
    ctx.strokeStyle = '#ffe499';
    ctx.lineWidth = 4;
    roundRect(ctx, 195, 540, 310, 92, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff5c8';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('发量 × 300%', 350, 586);
    ctx.restore();
  }

  // Scene 5: 睡5小时顶10小时 (Celestial Hourglass + Cloud Pillow + 100% Full Battery)
  function drawSceneSuperSleep(ctx) {
    ctx.save();
    // Large glowing golden crescent moon cradle
    ctx.fillStyle = '#ffe48f';
    ctx.shadowColor = '#ffd066';
    ctx.shadowBlur = 28;
    ctx.beginPath();
    ctx.arc(350, 360, 172, 0.15 * Math.PI, 1.35 * Math.PI);
    ctx.arc(395, 315, 146, 1.25 * Math.PI, 0.25 * Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    // Fluffy clouds beneath moon
    ctx.fillStyle = 'rgba(255, 245, 238, 0.92)';
    [[230, 515, 58], [305, 505, 72], [395, 508, 68], [468, 520, 54]].forEach(([x, y, r]) => {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    });

    // Floating Zzz sparkles
    ctx.fillStyle = '#ffdf96';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('Z', 442, 275);
    ctx.font = 'bold 36px Georgia, serif';
    ctx.fillText('z', 494, 232);
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('z', 528, 200);

    // 100% Super-charged Golden Battery Bar
    ctx.fillStyle = '#18102c';
    ctx.strokeStyle = '#ffdf88';
    ctx.lineWidth = 5;
    roundRect(ctx, 196, 610, 292, 86, 16); ctx.fill(); ctx.stroke();
    roundRect(ctx, 492, 636, 18, 34, 6); ctx.fillStyle = '#ffdf88'; ctx.fill();

    const barGrad = ctx.createLinearGradient(208, 622, 476, 684);
    barGrad.addColorStop(0, '#5ef2a8');
    barGrad.addColorStop(1, '#ffe478');
    ctx.fillStyle = barGrad;
    roundRect(ctx, 208, 622, 268, 62, 10); ctx.fill();

    ctx.fillStyle = '#14261c';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚡ 满血 100%', 342, 654);
    ctx.restore();
  }

  // Scene 6: 出门一路全绿灯 (Infinite Emerald Starry Green Lights along Magic Avenue)
  function drawSceneAllGreenLight(ctx) {
    ctx.save();
    // Perspective starry road lines
    ctx.strokeStyle = 'rgba(130, 255, 206, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(350, 320); ctx.lineTo(70, 820);
    ctx.moveTo(350, 320); ctx.lineTo(630, 820);
    ctx.stroke();

    // Three cascading luminous green traffic lights receding into perspective
    const lights = [
      { x: 350, y: 245, s: 0.42 },
      { x: 350, y: 345, s: 0.68 },
      { x: 350, y: 495, s: 1.08 }
    ];
    lights.forEach(({ x, y, s }) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      // Emerald aura
      const glow = ctx.createRadialGradient(0, 0, 12, 0, 0, 128);
      glow.addColorStop(0, 'rgba(84, 255, 178, 0.85)');
      glow.addColorStop(0.55, 'rgba(42, 214, 138, 0.25)');
      glow.addColorStop(1, 'rgba(42, 214, 138, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 0, 128, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#15242c';
      ctx.strokeStyle = '#ebd083';
      ctx.lineWidth = 5;
      roundRect(ctx, -64, -64, 128, 128, 26); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#4ef59f';
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#eafff5';
      ctx.font = 'bold 42px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GO', 0, 2);
      ctx.restore();
    });

    // Wings of speed
    drawMiniWings(ctx, 350, 495, 145);
    ctx.restore();
  }

  // Scene 7: 抢票永远第一排 (Golden VIP Row 01 Seat 01 Concert Ticket + Lightstick Ocean)
  function drawSceneFrontRowTicket(ctx) {
    ctx.save();
    // Concert spotlight rays from top
    for (let i = -2; i <= 2; i++) {
      const grad = ctx.createLinearGradient(350 + i * 90, 60, 350 + i * 20, 740);
      grad.addColorStop(0, 'rgba(255, 198, 232, 0.28)');
      grad.addColorStop(1, 'rgba(255, 198, 232, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(350 + i * 90, 40);
      ctx.lineTo(350 + i * 160 - 65, 760);
      ctx.lineTo(350 + i * 160 + 65, 760);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing Golden VIP Ticket tilted dramatically
    ctx.save();
    ctx.translate(350, 415);
    ctx.rotate(-0.11);

    const tg = ctx.createLinearGradient(-230, -110, 230, 110);
    tg.addColorStop(0, '#fff4be');
    tg.addColorStop(0.45, '#f2c152');
    tg.addColorStop(1, '#c98824');
    ctx.fillStyle = tg;
    ctx.strokeStyle = '#fff9df';
    ctx.lineWidth = 5;
    roundRect(ctx, -230, -115, 460, 230, 20); ctx.fill(); ctx.stroke();

    // Inner crimson ticket inset
    ctx.fillStyle = '#5e1024';
    roundRect(ctx, -206, -92, 412, 184, 12); ctx.fill();

    ctx.fillStyle = '#ffe9a6';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ VVIP PASS · 魔法通道 ★', 0, -42);
    ctx.font = 'bold 54px "Songti SC", serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('01排 01座', 0, 22);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#ffb8d8';
    ctx.fillText('秒杀成功 · 绝佳视野', 0, 68);
    ctx.restore();

    // Glowing crowd lightstick stars below
    for (let i = 0; i < 24; i++) {
      const lx = 80 + i * 24;
      const ly = 690 + Math.sin(i * 1.4) * 32;
      ctx.fillStyle = i % 2 === 0 ? '#ff98c8' : '#ffe28a';
      ctx.beginPath(); ctx.arc(lx, ly, 7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Scene 8: 刷卡永远免单 (Luxury Black-Gold Card + "¥0.00 免单成功" Ribbon)
  function drawSceneFreeCard(ctx) {
    ctx.save();
    // Luxury gift boxes behind
    drawGiftBox(ctx, 185, 620, 124, 116, '#8e1d36', '#f7d67e');
    drawGiftBox(ctx, 515, 625, 120, 112, '#223663', '#f7d67e');

    // Radiant Black-Gold Infinite Card
    ctx.save();
    ctx.translate(350, 380);
    ctx.rotate(-0.08);
    const cg = ctx.createLinearGradient(-200, -120, 200, 120);
    cg.addColorStop(0, '#2c2f3a');
    cg.addColorStop(0.5, '#111218');
    cg.addColorStop(1, '#3b2e16');
    ctx.fillStyle = cg;
    ctx.strokeStyle = '#ffdf88';
    ctx.lineWidth = 6;
    roundRect(ctx, -205, -125, 410, 250, 22); ctx.fill(); ctx.stroke();

    // Gold EMV chip + Infinite Crown
    ctx.fillStyle = '#f5cb64';
    roundRect(ctx, -162, -40, 64, 48, 8); ctx.fill();
    ctx.fillStyle = '#ffefc0';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('BLACK VIP ∞', 168, -68);

    ctx.fillStyle = '#ffe292';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('¥ 0.00', 22, 44);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#ffb8d6';
    ctx.fillText('宇宙已为你自动免单', 0, 92);
    ctx.restore();

    drawGoldCoinsCluster(ctx, 350, 710, 22);
    ctx.restore();
  }

  // Scene 9: 工资条多打个零 (Bank SMS Notification with Magic Glowing "+0" Multiplication)
  function drawSceneExtraZero(ctx) {
    ctx.save();
    // Radiant golden bank notification scroll
    ctx.fillStyle = '#fff7e4';
    ctx.strokeStyle = '#d49a3a';
    ctx.lineWidth = 6;
    roundRect(ctx, 115, 250, 470, 330, 24); ctx.fill(); ctx.stroke();

    // Crimson header bar
    ctx.fillStyle = '#7c182c';
    roundRect(ctx, 115, 250, 470, 76, 20); ctx.fill();
    ctx.fillStyle = '#ffefc0';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦ 银行工资入账提醒 ✦', 350, 298);

    // Big bold numbers + huge glowing magical golden "0" jumping in!
    ctx.fillStyle = '#3a161c';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('+ ¥ 50,00', 155, 438);

    // Giant glowing magical extra 0!
    ctx.save();
    ctx.translate(505, 422);
    ctx.rotate(0.1);
    const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 88);
    glow.addColorStop(0, 'rgba(255, 212, 92, 0.85)');
    glow.addColorStop(1, 'rgba(255, 190, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d62852';
    ctx.strokeStyle = '#ffe89c';
    ctx.lineWidth = 5;
    ctx.font = 'bold 98px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('0', 0, 0);
    ctx.fillText('0', 0, 0);
    ctx.restore();

    ctx.fillStyle = '#8a4c18';
    ctx.font = 'bold 26px "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('✨ 魔法小数点已向右移动一位 ✨', 350, 526);

    drawGoldCoinsCluster(ctx, 350, 695, 28);
    ctx.restore();
  }

  // Scene 10: 隐藏 SSR 粉金小樱牌 — THE MIRACLE (Star Crystal Orb + Angel Wings + Sakura Shower)
  function drawSceneSakuraMiracle(ctx) {
    ctx.save();
    // Glowing pink-gold star aura
    const aura = ctx.createRadialGradient(350, 410, 24, 350, 410, 260);
    aura.addColorStop(0, 'rgba(255, 250, 232, 0.95)');
    aura.addColorStop(0.4, 'rgba(255, 152, 204, 0.55)');
    aura.addColorStop(1, 'rgba(255, 110, 178, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(350, 410, 260, 0, Math.PI * 2); ctx.fill();

    // Big angelic white-gold wings
    drawMiniWings(ctx, 350, 400, 205);

    // Radiant golden Sakura Star Emblem
    ctx.save();
    ctx.translate(350, 410);
    ctx.strokeStyle = '#ffe99c';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 0, 132, 0, Math.PI * 2); ctx.stroke();

    // 5-point Star of Sakura
    const sg = ctx.createLinearGradient(-110, -110, 110, 110);
    sg.addColorStop(0, '#fff9db');
    sg.addColorStop(0.5, '#ffe07a');
    sg.addColorStop(1, '#f4a438');
    ctx.fillStyle = sg;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const r = i % 2 === 0 ? 116 : 48;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center crystal rose heart
    ctx.fillStyle = '#ff6aa8';
    ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill();
    drawFourPointStar(ctx, 0, 0, 18, '#ffffff');
    ctx.restore();

    // Swirling Sakura petals all around
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * 2 / 24) * i;
      const rad = 185 + (i % 3) * 48;
      drawSakuraPetal(ctx, 350 + Math.cos(a) * rad, 410 + Math.sin(a) * rad, 13 + (i % 4) * 3, a + 0.5);
    }

    // Banner text
    ctx.fillStyle = 'rgba(182, 34, 96, 0.9)';
    ctx.strokeStyle = '#ffea9c';
    ctx.lineWidth = 4;
    roundRect(ctx, 185, 645, 330, 74, 37); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff9de';
    ctx.font = 'bold 30px "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦ 隐藏款 · 小樱牌 ✦', 350, 683);
    ctx.restore();
  }

  // --- Shared Art Helpers ---
  function makeGoldGrad(ctx, x1, y1, x2, y2) {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, '#fff4be');
    g.addColorStop(0.5, '#eab848');
    g.addColorStop(1, '#a8721a');
    return g;
  }

  function drawGoldCoinsCluster(ctx, cx, cy, count) {
    for (let i = 0; i < count; i++) {
      const ang = i * 2.39996;
      const rad = Math.sqrt(i / count) * 112;
      const x = cx + Math.cos(ang) * rad;
      const y = cy + Math.sin(ang) * (rad * 0.34);
      const cg = ctx.createRadialGradient(x - 3, y - 3, 2, x, y, 16);
      cg.addColorStop(0, '#fff7c4');
      cg.addColorStop(0.55, '#f0be43');
      cg.addColorStop(1, '#996412');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.ellipse(x, y, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawYuanbao(ctx, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.fillStyle = makeGoldGrad(ctx, -46, -24, 46, 26);
    ctx.beginPath();
    ctx.moveTo(-48, -10);
    ctx.quadraticCurveTo(0, 12, 48, -10);
    ctx.quadraticCurveTo(38, 28, 0, 28);
    ctx.quadraticCurveTo(-38, 28, -48, -10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -10, 24, 15, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawGiftBox(ctx, cx, cy, w, h, boxColor, ribbonColor) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = boxColor;
    roundRect(ctx, -w / 2, -h / 2, w, h, 8); ctx.fill();
    ctx.fillStyle = ribbonColor;
    ctx.fillRect(-10, -h / 2, 20, h);
    ctx.fillRect(-w / 2, -10, w, 20);
    ctx.restore();
  }

  function drawMiniWings(ctx, cx, cy, span) {
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(side, 1);
      ctx.fillStyle = 'rgba(255, 250, 246, 0.92)';
      ctx.strokeStyle = '#f2c872';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(span * 0.45, 0);
      ctx.bezierCurveTo(span * 0.9, -span * 0.48, span * 1.38, -span * 0.42, span * 1.45, -span * 0.12);
      ctx.bezierCurveTo(span * 1.25, span * 0.05, span * 1.05, span * 0.08, span * 1.2, span * 0.22);
      ctx.bezierCurveTo(span * 0.95, span * 0.34, span * 0.65, span * 0.26, span * 0.45, span * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawSakuraPetal(ctx, x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(255, 186, 218, 0.88)';
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.72, -s * 0.65, s * 0.72, s * 0.48, 0, s);
    ctx.bezierCurveTo(-s * 0.72, s * 0.48, -s * 0.72, -s * 0.65, 0, -s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawFourPointStar(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.15, -size * 0.15, size, 0);
    ctx.quadraticCurveTo(size * 0.15, size * 0.15, 0, size);
    ctx.quadraticCurveTo(-size * 0.15, size * 0.15, -size, 0);
    ctx.quadraticCurveTo(-size * 0.15, -size * 0.15, 0, -size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawEightPointStar(ctx, x, y, size, color) {
    drawFourPointStar(ctx, x, y, size, color);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    drawFourPointStar(ctx, 0, 0, size * 0.72, color);
    ctx.restore();
  }

  // =========================================================================
  // 3. Export Drawn Clow Card as High-Res Printable Poster PNG (900 x 1460)
  // =========================================================================
  function exportCardPosterPNG(card) {
    return new Promise((resolve) => {
      const W = 900;
      const H = 1460;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');

      const bg = ctx.createRadialGradient(W / 2, H * 0.4, 80, W / 2, H / 2, H * 0.72);
      if (card.isSakura) {
        bg.addColorStop(0, '#fff6fa');
        bg.addColorStop(0.55, '#ffd4e8');
        bg.addColorStop(1, '#f09cc4');
      } else {
        bg.addColorStop(0, '#fff8e6');
        bg.addColorStop(0.6, '#f4dfB6');
        bg.addColorStop(1, '#dfc085');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Outer crimson/pink ornate double border
      ctx.strokeStyle = card.isSakura ? '#d94c84' : '#8a1d2d';
      ctx.lineWidth = 10;
      roundRect(ctx, 26, 26, W - 52, H - 52, 24); ctx.stroke();
      ctx.strokeStyle = '#d4a042';
      ctx.lineWidth = 4;
      roundRect(ctx, 44, 44, W - 88, H - 88, 16); ctx.stroke();

      // Top plaque
      ctx.fillStyle = card.isSakura ? '#cf3d7a' : '#6e1524';
      ctx.strokeStyle = '#f2ca70';
      ctx.lineWidth = 5;
      roundRect(ctx, 74, 72, W - 148, 122, 16); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#fff2c4';
      ctx.font = 'bold 46px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(card.enTitle, W / 2, 134);
      ctx.font = 'bold 22px sans-serif';
      ctx.fillStyle = '#ffdca8';
      ctx.fillText(card.subBadge, W / 2, 174);

      const finishPoster = () => {
        // Bottom plaque
        ctx.fillStyle = card.isSakura ? '#cf3d7a' : '#6e1524';
        ctx.strokeStyle = '#f2ca70';
        ctx.lineWidth = 5;
        roundRect(ctx, 74, 1140, W - 148, 228, 16); ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#fff5ce';
        ctx.font = 'bold 64px "Songti SC", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(card.wish, W / 2, 1230);

        ctx.fillStyle = '#ffe2bf';
        ctx.font = '26px "Songti SC", sans-serif';
        ctx.fillText(card.quote || '', W / 2, 1304);

        const url = c.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = url;
        link.download = `库洛奇愿牌-${card.wish}.png`;
        link.click();
        resolve(url);
      };

      const img = new Image();
      img.onload = () => {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(82, 330);
        ctx.arc(W / 2, 330, (W - 164) / 2, Math.PI, 0);
        ctx.lineTo(W - 82, 1106);
        ctx.lineTo(82, 1106);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, 82, 220, W - 164, 892);
        ctx.restore();

        ctx.strokeStyle = card.isSakura ? '#d94c84' : '#8a1d2d';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(82, 330);
        ctx.arc(W / 2, 330, (W - 164) / 2, Math.PI, 0);
        ctx.lineTo(W - 82, 1106);
        ctx.lineTo(82, 1106);
        ctx.closePath();
        ctx.stroke();

        finishPoster();
      };
      img.onerror = finishPoster;
      img.src = card.artUrl;
    });
  }

  async function loadDeckAssets() {
    const manifest = await loadManifest();
    const cardBackUrl = manifest.cardBack || createClowCardBackDataURL();

    const cards = DEFAULT_CARDS_META.map((meta) => {
      const customArt = manifest.cards && manifest.cards[meta.id];
      return {
        ...meta,
        artUrl: customArt || createWishArtDataURL(meta.theme)
      };
    });

    return { cardBackUrl, cards };
  }

  global.WishCardAssets = {
    DEFAULT_CARDS_META,
    loadDeckAssets,
    createCardBackDataURL: createClowCardBackDataURL,
    createWishArtDataURL,
    exportCardPosterPNG
  };
})(window);
