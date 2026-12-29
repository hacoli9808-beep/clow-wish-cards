/* ==========================================================================
   app.js — 封印之杖 × 奇愿库洛牌 主控引擎 (魔法阵洗牌 / 隐藏小樱牌 / 存图 / 自动演示)
   ========================================================================== */

(function () {
  'use strict';

  const els = {
    shell: document.getElementById('viewport-shell'),
    stageFrame: document.getElementById('stage-frame'),
    bgCanvas: document.getElementById('bg-canvas'),
    fxCanvas: document.getElementById('fx-canvas'),
    cardStage: document.getElementById('card-stage'),
    tray: document.getElementById('tray'),
    handPip: document.getElementById('hand-pip'),
    handCanvas: document.getElementById('hand-canvas'),
    gestureBadge: document.getElementById('gesture-badge'),
    webcamVideo: document.getElementById('webcam-video'),
    gestureGuide: document.getElementById('gesture-guide'),
    startOverlay: document.getElementById('start-overlay'),
    toast: document.getElementById('toast'),

    quoteBar: document.getElementById('quote-bar'),
    quoteTag: document.getElementById('quote-tag'),
    quoteText: document.getElementById('quote-text'),
    btnSaveCard: document.getElementById('btn-save-card'),
    btnShareX: document.getElementById('btn-share-x'),

    btnCamera: document.getElementById('btn-camera'),
    camDot: document.getElementById('cam-dot'),
    btnDemo: document.getElementById('btn-demo'),
    btnWand: document.getElementById('btn-wand'),
    btnBgm: document.getElementById('btn-bgm'),
    uploadBgm: document.getElementById('upload-bgm'),
    btnShuffle: document.getElementById('btn-shuffle'),
    btnAspect: document.getElementById('btn-aspect'),
    btnCustomize: document.getElementById('btn-customize'),
    btnClean: document.getElementById('btn-clean'),
    btnPipPreview: document.getElementById('btn-pip-preview'),

    startCameraBtn: document.getElementById('start-camera-btn'),
    startDemoBtn: document.getElementById('start-demo-btn'),
    startMouseBtn: document.getElementById('start-mouse-btn'),

    customizerModal: document.getElementById('customizer-modal'),
    customizerBackdrop: document.getElementById('customizer-backdrop'),
    customizerClose: document.getElementById('customizer-close'),
    customizerList: document.getElementById('customizer-list'),
    uploadCardBack: document.getElementById('upload-card-back'),
    btnResetCards: document.getElementById('btn-reset-cards')
  };

  const WAND_MODES = [
    { key: 'sealing', label: '🪄 封印之杖' },
    { key: 'star', label: '⭐ 星之杖' },
    { key: 'orb', label: '✨ 星尘光团' }
  ];

  const state = {
    cardBackUrl: '',
    masterCards: [],
    deck: [],
    collected: [],
    cardNodes: new Map(),

    mode: 'STACKED', // 'STACKED' | 'SPREAD' | 'STRIKING' | 'REVEALED' | 'COLLECTING'
    revealedCardId: null,
    strikingCardId: null,
    strikeBounce: 0,
    wandIdx: 0,

    spreadProgress: 0,
    targetSpread: 0,
    scrollPos: 0,
    targetScroll: 0,
    focusedIndex: 0,
    shuffleWobble: 0,

    lastActionAt: 0,
    fistHoldStart: 0,
    openHoldStart: 0,
    lastHandX: 0.5,
    handVelocityX: 0,

    demoRunning: false,
    demoTimers: [],
    demoPose: 'BROWSE',

    aspectIdx: 0,
    toastTimer: null
  };

  const fx = new window.StarfieldAndFX(els.bgCanvas, els.fxCanvas);
  const audio = new window.MagicAudio();
  const tracker = new window.HandGestureTracker({
    videoEl: els.webcamVideo,
    canvasEl: els.handCanvas,
    pipEl: els.handPip,
    badgeEl: els.gestureBadge,
    onFrame: handleLiveHandFrame,
    onCircleGesture: () => {
      if (state.demoRunning || state.mode === 'REVEALED') return;
      showToast('🌀 空中画圈魔法阵召唤成功！正在重新洗牌…', 2400);
      triggerShuffleSequence(true, 900);
    },
    onError: (msg) => showToast(msg, 6000)
  });

  // =========================================================================
  // Initialization
  // =========================================================================
  async function init() {
    const assets = await window.WishCardAssets.loadDeckAssets();
    await audio.initTracks();
    // Keep BGM muted by default as requested (crisp magic SFX always on; user can toggle Catch You Catch Me anytime)
    updateBgmButtonUI(false);
    state.cardBackUrl = assets.cardBackUrl;
    state.masterCards = assets.cards;

    applyWandMode(0);
    resetDeck(false);
    bindUIEvents();
    window.addEventListener('resize', () => fx.resize());

    requestAnimationFrame(tick);

    setTimeout(() => {
      state.mode = 'SPREAD';
      state.targetSpread = 1;
    }, 350);
  }

  function applyWandMode(idx) {
    state.wandIdx = idx % WAND_MODES.length;
    const item = WAND_MODES[state.wandIdx];
    fx.setWandMode(item.key);
    els.btnWand.textContent = item.label;
    els.btnWand.classList.toggle('active', item.key !== 'orb');
    els.stageFrame.classList.toggle('wand-cursor-active', item.key !== 'orb');
  }

  function showToast(msg, duration = 2200) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.toast.classList.remove('show');
    }, duration);
  }

  function setQuoteBar(card) {
    if (!card) {
      els.quoteBar.classList.remove('visible', 'sakura-style');
      return;
    }
    els.gestureGuide.classList.remove('visible');
    els.quoteTag.textContent = card.isSakura ? '🌸 隐藏小樱牌' : '✦ 封印解除';
    els.quoteText.textContent = card.quote || '';
    els.quoteBar.classList.toggle('sakura-style', Boolean(card.isSakura));
    els.quoteBar.classList.add('visible');
  }

  // =========================================================================
  // Deck Construction & DOM Synchronization
  // =========================================================================
  function resetDeck(playFx = true) {
    stopDemo();
    state.deck = state.masterCards.map((c) => ({ ...c }));
    state.collected = [];
    state.revealedCardId = null;
    els.tray.innerHTML = '';
    setQuoteBar(null);

    rebuildCardDOM();
    state.focusedIndex = Math.floor(state.deck.length / 2);
    state.scrollPos = state.focusedIndex;
    state.targetScroll = state.focusedIndex;

    if (playFx) {
      triggerShuffleSequence(true);
    } else {
      state.mode = 'STACKED';
      state.spreadProgress = 0;
      state.targetSpread = 0;
    }
  }

  function rebuildCardDOM() {
    els.cardStage.innerHTML = '';
    state.cardNodes.clear();

    state.deck.forEach((card) => {
      const el = createCardElement(card);
      els.cardStage.appendChild(el);
      state.cardNodes.set(card.id, {
        el,
        inner: el.querySelector('.wish-card-inner'),
        x: 0,
        y: 0,
        z: 0,
        scale: 1,
        rotY: 0,
        rotZ: 0,
        opacity: 1
      });
    });
  }

  function createCardElement(card) {
    const el = document.createElement('div');
    el.className = `wish-card${card.isSakura ? ' is-sakura' : ''}`;
    el.dataset.id = card.id;
    el.innerHTML = `
      <div class="wish-card-inner">
        <div class="card-face card-back">
          <img src="${state.cardBackUrl}" alt="库洛牌背" draggable="false" />
          <div class="card-dim"></div>
        </div>
        <div class="card-face card-front">
          <span class="front-corner tl"></span>
          <span class="front-corner tr"></span>
          <span class="front-corner bl"></span>
          <span class="front-corner br"></span>
          <div class="front-sheen"></div>
          <div class="front-header">
            <div class="front-en">${escapeHTML(card.enTitle)}</div>
            <div class="front-sub-badge">${escapeHTML(card.subBadge)}</div>
          </div>
          <div class="front-art-wrap">
            <img src="${card.artUrl}" alt="${escapeHTML(card.wish)}" draggable="false" />
          </div>
          <div class="front-footer">
            <div class="front-wish">${escapeHTML(card.wish)}</div>
            <div class="front-footnote">${card.isSakura ? 'SAKURA CARD · SSR' : 'CLOW WISH CARD · 2027'}</div>
          </div>
        </div>
      </div>
    `;

    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (state.demoRunning) return;
      const idx = state.deck.findIndex((c) => c.id === card.id);
      if (idx === -1) return;

      if (state.mode === 'REVEALED') {
        if (state.revealedCardId === card.id) {
          collectRevealedCard();
        }
        return;
      }

      if (state.mode === 'STACKED') {
        state.mode = 'SPREAD';
        state.targetSpread = 1;
        return;
      }

      if (state.mode === 'SPREAD') {
        // Clicking any fanned card immediately centers it AND swings Sealing Wand down to strike it!
        state.targetScroll = idx;
        state.focusedIndex = idx;
        revealFocusedCard(card.id);
      }
    });

    return el;
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // =========================================================================
  // Core Card Transitions (Magic Circle Shuffle / Reveal / Collect)
  // =========================================================================
  function triggerShuffleSequence(randomizeOrder = true, autoSpreadDelay = 880, isSakura = false) {
    if (state.deck.length === 0) {
      resetDeck(true);
      return;
    }

    setQuoteBar(null);
    state.mode = 'STACKED';
    state.targetSpread = 0;
    state.shuffleWobble = 1.0;
    state.lastActionAt = performance.now();

    fx.triggerShockwave(fx.width * 0.5, fx.height * 0.46, isSakura);
    audio.playShuffle();

    if (randomizeOrder && state.deck.length > 1) {
      for (let i = state.deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [state.deck[i], state.deck[j]] = [state.deck[j], state.deck[i]];
      }
    }

    state.focusedIndex = Math.floor(state.deck.length / 2);
    state.targetScroll = state.focusedIndex;

    if (autoSpreadDelay > 0) {
      setTimeout(() => {
        if (state.mode === 'STACKED') {
          state.mode = 'SPREAD';
          state.targetSpread = 1;
        }
      }, autoSpreadDelay);
    }
  }

  function revealFocusedCard(forcedCardId = null) {
    if (state.mode !== 'SPREAD' || state.deck.length === 0) return;

    let idx = Math.round(state.targetScroll);
    idx = Math.max(0, Math.min(state.deck.length - 1, idx));

    if (forcedCardId) {
      const fIdx = state.deck.findIndex((c) => c.id === forcedCardId);
      if (fIdx !== -1) idx = fIdx;
    }

    const card = state.deck[idx];
    if (!card) return;

    state.focusedIndex = idx;
    state.targetScroll = idx;
    state.strikingCardId = card.id;
    state.mode = 'STRIKING';
    state.lastActionAt = performance.now();

    // Compute exact screen center of the targeted card (or stage center)
    const stageRect = els.stageFrame.getBoundingClientRect();
    const node = state.cardNodes.get(card.id);
    let targetX = fx.width * 0.5;
    let targetY = fx.height * 0.45;
    if (node) {
      const r = node.el.getBoundingClientRect();
      if (r.width > 0) {
        // Blend slightly toward center since card is springing to center
        targetX = (r.left - stageRect.left + r.width * 0.5) * 0.45 + (fx.width * 0.5) * 0.55;
        targetY = (r.top - stageRect.top + r.height * 0.48);
      }
    }

    fx.setPointerActive(false);
    // Immediate tactile click sound as the Sealing Wand raises to strike!
    audio.playWandRaise();

    // Choreographed Cardcaptor Sakura strike: Wand raises -> strikes down on card -> Anime FX -> Flip!
    fx.triggerWandStrike(targetX, targetY, card.isSakura, () => {
      if (state.mode !== 'STRIKING' || state.strikingCardId !== card.id) return;

      audio.playWandStrike();
      state.strikeBounce = 1.0;
      state.revealedCardId = card.id;
      state.strikingCardId = null;
      state.mode = 'REVEALED';
      state.lastActionAt = performance.now();

      setTimeout(() => audio.playReveal(card.isSakura), 90);
      setQuoteBar(card);

      if (card.isSakura) {
        showToast('🌸 封印解除！！抽中粉金隐藏 SSR【小樱牌 · 万愿直接显化】！！', 3800);
      }

      const activeNode = state.cardNodes.get(card.id);
      if (activeNode) activeNode.el.classList.add('is-revealed');
    });
  }

  function collectRevealedCard(keepStackedAfter = false) {
    if (state.mode !== 'REVEALED' || !state.revealedCardId) return;

    const cardId = state.revealedCardId;
    const idx = state.deck.findIndex((c) => c.id === cardId);
    if (idx === -1) return;

    const card = state.deck[idx];
    const node = state.cardNodes.get(cardId);
    state.mode = 'COLLECTING';
    state.lastActionAt = performance.now();
    setQuoteBar(null);
    fx.setMagicCircleState({ alpha: 0.16, scale: 0.9, pink: false });

    audio.playCollect();

    if (node) {
      const stageRect = els.stageFrame.getBoundingClientRect();
      const cardRect = node.el.getBoundingClientRect();

      const ghost = node.el.querySelector('.card-front').cloneNode(true);
      ghost.classList.add('flying-card');
      ghost.style.transform = 'none';
      ghost.style.left = `${cardRect.left - stageRect.left}px`;
      ghost.style.top = `${cardRect.top - stageRect.top}px`;
      ghost.style.width = `${cardRect.width}px`;
      ghost.style.height = `${cardRect.height}px`;
      els.stageFrame.appendChild(ghost);

      const trayRect = els.tray.getBoundingClientRect();
      const slotW = Math.max(46, Math.min(66, stageRect.width * 0.042));
      const slotH = slotW * 1.62;
      const targetX = (trayRect.left - stageRect.left) + state.collected.length * (slotW + 8);
      const targetY = (trayRect.bottom - stageRect.top) - slotH;

      const dx = targetX - (cardRect.left - stageRect.left);
      const dy = targetY - (cardRect.top - stageRect.top);
      const scaleX = slotW / cardRect.width;
      const scaleY = slotH / cardRect.height;

      ghost.style.transformOrigin = 'top left';
      ghost.animate(
        [
          { transform: 'translate(0, 0) scale(1)', opacity: 1 },
          { transform: `translate(${dx * 0.45}px, ${dy * 0.25 - 42}px) scale(${(1 + scaleX) * 0.42})`, opacity: 0.95, offset: 0.48 },
          { transform: `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY})`, opacity: 0.9 }
        ],
        { duration: 480, easing: 'cubic-bezier(0.22, 0.85, 0.3, 1)' }
      ).onfinish = () => {
        ghost.remove();
        appendCardToTray(card);
      };

      node.el.remove();
      state.cardNodes.delete(cardId);
    } else {
      appendCardToTray(card);
    }

    state.deck.splice(idx, 1);
    state.collected.push(card);
    state.revealedCardId = null;

    if (state.deck.length === 0) {
      fx.triggerShockwave(fx.width * 0.5, fx.height * 0.46, true);
      showToast('🌸 10 张奇愿库洛牌全部封印完毕！正在重新洗牌…', 2600);
      setTimeout(() => resetDeck(true), 2200);
    } else {
      triggerShuffleSequence(true, keepStackedAfter ? 0 : 920, card.isSakura);
    }
  }

  function appendCardToTray(card) {
    const mini = document.createElement('div');
    mini.className = `tray-card${card.isSakura ? ' is-sakura' : ''}`;
    mini.title = `${card.enTitle} · ${card.wish}（点击可保存高清图）`;
    mini.innerHTML = `
      <div class="tray-card-img">
        <img src="${card.artUrl}" alt="${escapeHTML(card.wish)}" draggable="false" />
      </div>
      <div class="tray-card-title">${escapeHTML(card.wish)}</div>
    `;
    mini.addEventListener('click', () => {
      showToast(`✦ ${card.enTitle} · ${card.wish}：${card.quote}`, 3400);
    });
    els.tray.appendChild(mini);
  }

  // =========================================================================
  // Live MediaPipe Hand Gesture Control
  // =========================================================================
  function handleLiveHandFrame({ x, y, gesture }) {
    if (state.demoRunning) return;

    const now = performance.now();
    const dx = x - state.lastHandX;
    state.handVelocityX = state.handVelocityX * 0.65 + dx * 0.35;
    state.lastHandX = x;

    if (state.mode === 'REVEALED') {
      fx.setPointerActive(false);
    } else {
      fx.setPointerNormalized(x, y, true);
    }

    const cooldownOk = now - state.lastActionAt > 680;

    if (state.mode === 'REVEALED') {
      if (gesture === 'FIST') {
        if (!state.fistHoldStart) state.fistHoldStart = now;
        if (cooldownOk && now - state.fistHoldStart > 160) {
          state.fistHoldStart = 0;
          collectRevealedCard();
        }
      } else {
        state.fistHoldStart = 0;
      }
      return;
    }

    if (state.mode === 'STACKED') {
      if (cooldownOk && (Math.abs(state.handVelocityX) > 0.014 || gesture !== 'FIST')) {
        state.mode = 'SPREAD';
        state.targetSpread = 1;
      }
      return;
    }

    if (state.mode === 'SPREAD') {
      if (state.deck.length > 1 && gesture !== 'OPEN') {
        const norm = Math.max(0, Math.min(1, (x - 0.14) / 0.72));
        const nextTarget = norm * (state.deck.length - 1);
        const prevIdx = Math.round(state.targetScroll);
        state.targetScroll = nextTarget;
        const newIdx = Math.round(nextTarget);
        if (newIdx !== prevIdx) {
          state.focusedIndex = newIdx;
          audio.playHover();
        }
      }

      if (gesture === 'OPEN') {
        state.fistHoldStart = 0;
        if (!state.openHoldStart) state.openHoldStart = now;
        if (cooldownOk && now - state.openHoldStart > 210) {
          state.openHoldStart = 0;
          revealFocusedCard();
        }
      } else {
        state.openHoldStart = 0;
      }

      if (gesture === 'FIST' && Math.abs(state.handVelocityX) < 0.01) {
        if (!state.fistHoldStart) state.fistHoldStart = now;
        if (cooldownOk && now - state.fistHoldStart > 480) {
          state.fistHoldStart = 0;
          triggerShuffleSequence(true, 880);
        }
      } else {
        state.fistHoldStart = 0;
      }
    }
  }

  // =========================================================================
  // 60fps Layout & Render Tick
  // =========================================================================
  function tick(now) {
    fx.updateAndRender(now);

    if (tracker.cameraActive) {
      tracker.renderSkeleton(now);
    } else {
      tracker.renderSkeleton(now, null, state.demoRunning ? state.demoPose : null);
    }

    state.spreadProgress += (state.targetSpread - state.spreadProgress) * 0.11;
    state.scrollPos += (state.targetScroll - state.scrollPos) * 0.14;
    state.shuffleWobble *= 0.91;
    state.strikeBounce *= 0.84;

    updateCardTransforms(now);
    requestAnimationFrame(tick);
  }

  function updateCardTransforms(now) {
    const stageW = fx.width || window.innerWidth;
    const stageH = fx.height || window.innerHeight;
    const sampleEl = els.cardStage.firstElementChild;
    const cardW = sampleEl ? sampleEl.offsetWidth : 200;
    const cardH = sampleEl ? sampleEl.offsetHeight : 324;

    const isVertical = els.shell.classList.contains('aspect-9-16');
    const baseStep = isVertical ? cardW * 0.86 : cardW * 0.96;
    const spread = state.spreadProgress;
    const total = state.deck.length;
    const centerFloat = state.scrollPos;

    state.deck.forEach((card, i) => {
      const node = state.cardNodes.get(card.id);
      if (!node) return;

      const isRevealed = state.mode === 'REVEALED' && state.revealedCardId === card.id;
      const offset = i - centerFloat;
      const absOff = Math.abs(offset);

      const spreadX = offset * baseStep + Math.sign(offset) * (absOff > 0.1 ? cardW * 0.07 : 0);
      const stackOffset = i - (total - 1) / 2;
      const wobble = Math.sin(now * 0.022 + i * 1.4) * 18 * state.shuffleWobble;
      const stackX = stackOffset * (isVertical ? 11 : 17) + wobble;

      let tx = stackX + (spreadX - stackX) * spread;
      let ty = absOff * 6.5 * spread + Math.abs(stackOffset) * 1.8 * (1 - spread);
      let tz = -absOff * 46 * spread - Math.abs(stackOffset) * 5 * (1 - spread);
      let rotY = -offset * 5.0 * spread;
      let rotZ = stackOffset * 1.2 * (1 - spread) + Math.sin(now * 0.015 + i) * 2.5 * state.shuffleWobble;
      let scale =
        (1 - spread) * (1.02 - Math.abs(stackOffset) * 0.025) +
        spread * Math.max(0.7, 1.15 - absOff * 0.165);
      let opacity = absOff > 4.2 && spread > 0.5 ? Math.max(0, 1 - (absOff - 4.2)) : 1;
      let zIndex = Math.round(45 - absOff * 6);

      const isFocused = (state.mode === 'SPREAD' || state.mode === 'STRIKING') && Math.round(centerFloat) === i;
      if (isFocused) {
        ty -= 8 + Math.sin(now * 0.0032) * 4;
        zIndex = 58;
      }

      if (isRevealed) {
        tx = 0;
        ty = stageH * 0.012;
        tz = 140;
        rotY = 180;
        rotZ = 0;
        const maxSafeH = stageH * 0.66;
        const maxSafeW = stageW * 0.5;
        const scaleByH = maxSafeH / Math.max(1, cardH);
        const scaleByW = maxSafeW / Math.max(1, cardW);
        // Subtle tactile strike-recoil pop right when wand hits card!
        const recoil = Math.sin(state.strikeBounce * Math.PI) * 0.1;
        scale = Math.max(1.06, Math.min(1.78, scaleByH, scaleByW)) - recoil;
        zIndex = 90;
      } else if (state.mode === 'REVEALED') {
        const pushDir = offset === 0 ? 1 : Math.sign(offset);
        tx += pushDir * cardW * 0.44;
        scale *= 0.86;
        opacity *= 0.55;
        zIndex = 12 - Math.round(absOff);
      }

      const lerp = isRevealed ? 0.14 : 0.18;
      node.x += (tx - node.x) * lerp;
      node.y += (ty - node.y) * lerp;
      node.z += (tz - node.z) * lerp;
      node.scale += (scale - node.scale) * lerp;
      node.rotY += (rotY - node.rotY) * (isRevealed ? 0.12 : 0.16);
      node.rotZ += (rotZ - node.rotZ) * lerp;
      node.opacity += (opacity - node.opacity) * 0.14;

      node.el.style.zIndex = String(zIndex);
      node.el.style.opacity = node.opacity.toFixed(3);
      node.el.style.transform =
        `translate3d(${node.x.toFixed(2)}px, ${node.y.toFixed(2)}px, ${node.z.toFixed(2)}px) ` +
        `rotateZ(${node.rotZ.toFixed(2)}deg) scale(${node.scale.toFixed(4)})`;

      node.inner.style.transform = `rotateY(${node.rotY.toFixed(2)}deg)`;
      node.el.classList.toggle('is-focused', isFocused);
      node.el.classList.toggle('is-revealed', isRevealed);
    });
  }

  // =========================================================================
  // 37-Second Viral Showreel Demo (4 Concrete Wishes + Hidden Sakura Finale!)
  // =========================================================================
  function startDemo() {
    stopDemo();
    if (tracker.cameraActive) {
      tracker.stopCamera();
      updateCameraButtonUI(false);
    }

    resetDeck(false);
    state.demoRunning = true;
    els.btnDemo.classList.add('active');
    els.gestureGuide.classList.remove('visible');

    audio.ensureContext();
    audio.setBgm(true).then((ok) => updateBgmButtonUI(ok));
    showToast('🪄 封印之杖自动演示已开启 · 按 M 可开关《Catch You Catch Me》', 2800);

    const schedule = (ms, fn) => {
      const id = setTimeout(() => {
        if (state.demoRunning) fn();
      }, ms);
      state.demoTimers.push(id);
    };

    const smoothSwipe = (startMs, durationMs, xFrom, yFrom, xTo, yTo, pose = 'BROWSE', scrollDeck = true) => {
      const steps = Math.max(12, Math.floor(durationMs / 32));
      for (let s = 0; s <= steps; s++) {
        const frac = s / steps;
        const ease = 0.5 - Math.cos(frac * Math.PI) / 2;
        const x = xFrom + (xTo - xFrom) * ease;
        const y = yFrom + (yTo - yFrom) * ease + Math.sin(frac * Math.PI) * -0.05;
        schedule(startMs + frac * durationMs, () => {
          state.demoPose = pose;
          fx.setPointerNormalized(x, y, true);
          tracker.virtualRig.setPose(x, y, pose);
          if (scrollDeck && state.mode === 'SPREAD' && state.deck.length > 1) {
            const norm = Math.max(0, Math.min(1, (x - 0.16) / 0.68));
            const nextT = norm * (state.deck.length - 1);
            if (Math.round(nextT) !== Math.round(state.targetScroll)) {
              audio.playHover();
            }
            state.targetScroll = nextT;
            state.focusedIndex = Math.round(nextT);
          }
        });
      }
    };

    // Viral 5-card crescendo ending with the pink-gold Hidden Sakura Card!
    const featuredIds = ['weight', 'mute_boss', 'zero_cal', 'front_row', 'sakura_miracle'];

    // Intro: Sealing Wand sweeps across stacked Clow Deck -> Magic Circle summon & fan out
    smoothSwipe(0, 1400, 0.86, 0.42, 0.24, 0.46, 'FIST', false);
    schedule(1450, () => {
      fx.triggerShockwave(fx.width * 0.5, fx.height * 0.46, false);
      state.mode = 'SPREAD';
      state.targetSpread = 1;
      audio.playShuffle();
    });

    let cursor = 1700;
    featuredIds.forEach((cardId, idx) => {
      const isLast = idx === featuredIds.length - 1;
      if (idx % 2 === 0) {
        smoothSwipe(cursor, 2300, 0.24, 0.54, 0.58, 0.46, 'BROWSE', true);
      } else {
        smoothSwipe(cursor, 2250, 0.78, 0.48, 0.45, 0.52, 'BROWSE', true);
      }

      const revealAt = cursor + 2450;
      schedule(revealAt, () => {
        state.demoPose = 'OPEN';
        tracker.virtualRig.setPose(0.5, 0.44, 'OPEN');
        fx.setPointerActive(false);
        revealFocusedCard(cardId);
      });

      const holdMs = isLast ? 3600 : 2850;
      const collectAt = revealAt + holdMs;
      schedule(collectAt, () => {
        state.demoPose = 'FIST';
        tracker.virtualRig.setPose(0.52, 0.54, 'FIST');
        fx.setPointerNormalized(0.52, 0.54, true);
        collectRevealedCard(isLast);
      });

      cursor = collectAt + 1180;
    });

    schedule(cursor + 1200, () => {
      state.demoRunning = false;
      els.btnDemo.classList.remove('active');
      showToast('🌸 5 连抽演出完成！可重播演示，或点「摄像头手势」亲手挥动封印之杖', 4000);
    });
  }

  function stopDemo() {
    state.demoRunning = false;
    state.demoTimers.forEach((id) => clearTimeout(id));
    state.demoTimers = [];
    els.btnDemo.classList.remove('active');
  }

  // =========================================================================
  // UI, Mouse, Keyboard & Customizer Controls
  // =========================================================================
  function bindUIEvents() {
    els.startCameraBtn.addEventListener('click', async () => {
      dismissStartOverlay();
      audio.ensureContext();
      audio.setBgm(true).then((ok) => updateBgmButtonUI(ok));
      await toggleCamera(true);
    });

    els.startDemoBtn.addEventListener('click', () => {
      dismissStartOverlay();
      audio.ensureContext();
      startDemo();
    });

    els.startMouseBtn.addEventListener('click', () => {
      dismissStartOverlay();
      audio.ensureContext();
      audio.setBgm(true).then((ok) => updateBgmButtonUI(ok));
      triggerShuffleSequence(true, 820);
      showToast('🪄 挥动封印之杖点击库洛牌触发敲击音效与解封特效 · 按 M 可开关主题曲', 3400);
    });

    els.btnCamera.addEventListener('click', () => toggleCamera(!tracker.cameraActive));
    els.btnDemo.addEventListener('click', () => {
      if (state.demoRunning) {
        stopDemo();
        showToast('已停止自动演示');
      } else {
        startDemo();
      }
    });

    els.btnWand.addEventListener('click', () => {
      applyWandMode(state.wandIdx + 1);
      showToast(`已切换光标：${WAND_MODES[state.wandIdx].label}`);
    });

    els.btnBgm.addEventListener('click', async () => {
      if (!audio.getCurrentTrack().url) {
        showToast('💿 公开网页版默认无版权 BGM，点旁边「💿 换音乐」可导入你本地喜欢的歌曲！', 3800);
        return;
      }
      const res = await audio.toggleBgm();
      updateBgmButtonUI(res.playing);
      if (!res.playing) {
        showToast('🔇 背景音乐已关闭（仅保留魔法音效）');
      } else {
        showToast(`🎵 已开启主题曲：${res.track.label}`);
      }
    });

    if (els.uploadBgm) {
      els.uploadBgm.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const track = await audio.importCustomAudioFile(file);
        updateBgmButtonUI(audio.bgmEnabled);
        showToast(`💿 已导入并记住《${track.label}》，现在已设为默认 BGM！`, 3600);
      });
    }

    els.btnShuffle.addEventListener('click', () => {
      stopDemo();
      if (state.mode === 'REVEALED') {
        collectRevealedCard();
      } else if (state.deck.length <= 2) {
        resetDeck(true);
      } else {
        triggerShuffleSequence(true, 880);
      }
    });

    const aspects = [
      { cls: 'aspect-full', label: '📐 全屏' },
      { cls: 'aspect-3-2', label: '📐 3:2' },
      { cls: 'aspect-9-16', label: '📐 9:16' }
    ];
    els.btnAspect.addEventListener('click', () => {
      state.aspectIdx = (state.aspectIdx + 1) % aspects.length;
      els.shell.className = aspects[state.aspectIdx].cls;
      els.btnAspect.textContent = aspects[state.aspectIdx].label;
      setTimeout(() => fx.resize(), 380);
    });

    els.btnClean.addEventListener('click', () => {
      document.body.classList.add('clean-mode');
      showToast('纯净录屏模式已开启 · 按 H 键恢复按钮', 2200);
    });

    if (els.btnPipPreview) {
      els.btnPipPreview.addEventListener('click', (e) => {
        e.stopPropagation();
        const on = tracker.setVideoPreview(!tracker.showVideoPreview);
        els.btnPipPreview.classList.toggle('on', on);
        showToast(on ? '👁 已开启半透明镜头底图（方便对准手掌）' : '已切换回纯黑底手部骨骼', 2200);
      });
    }

    if (els.btnSaveCard) {
      els.btnSaveCard.addEventListener('click', async (e) => {
        e.stopPropagation();
        const card = state.deck.find((c) => c.id === state.revealedCardId);
        if (!card) return;
        showToast('正在生成高清库洛牌海报…', 1500);
        await window.WishCardAssets.exportCardPosterPNG(card);
        showToast(`✨ 已保存《${card.wish}》高清库洛牌！`);
      });
    }

    if (els.btnShareX) {
      els.btnShareX.addEventListener('click', (e) => {
        e.stopPropagation();
        const card = state.deck.find((c) => c.id === state.revealedCardId);
        if (!card) return;
        const pageUrl = /^https?:\/\/(?!127\.0\.0\.1|localhost)/.test(window.location.href)
          ? window.location.href
          : '';
        const text = card.isSakura
          ? `🌸 我用封印之杖抽中了隐藏款粉金小樱牌【${card.wish}】！“${card.quote}” ✨ 快来试试你能敲出哪张2027奇愿库洛牌👇`
          : `🪄 我用封印之杖敲开了一张2027奇愿库洛牌【${card.enTitle} · ${card.wish}】——“${card.quote}” ✨ 快来测测你的2027奇愿👇`;
        const intentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}${pageUrl ? `&url=${encodeURIComponent(pageUrl)}` : ''}`;
        window.open(intentUrl, '_blank', 'noopener,noreferrer');
      });
    }

    els.btnCustomize.addEventListener('click', openCustomizer);
    els.customizerClose.addEventListener('click', closeCustomizer);
    els.customizerBackdrop.addEventListener('click', closeCustomizer);

    els.uploadCardBack.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      readFileAsDataURL(file, (url) => {
        state.cardBackUrl = url;
        rebuildCardDOM();
        showToast('🃏 库洛牌背已更新！');
      });
    });

    els.btnResetCards.addEventListener('click', async () => {
      const fresh = await window.WishCardAssets.loadDeckAssets();
      state.cardBackUrl = fresh.cardBackUrl;
      state.masterCards = fresh.cards;
      resetDeck(true);
      renderCustomizerRows();
      showToast('已恢复默认 10 张奇愿库洛牌');
    });

    // Mouse / Touch wand tracking (supports smooth mobile touch swipe browsing!)
    let touchDragging = false;
    let touchStartX = 0;
    let touchStartScroll = 0;

    els.stageFrame.addEventListener('touchstart', (e) => {
      if (tracker.cameraActive || state.demoRunning || state.mode !== 'SPREAD') return;
      if (e.target.closest('#hud-zone, #customizer-modal, #start-overlay, #quote-bar')) return;
      const t = e.touches[0];
      touchDragging = true;
      touchStartX = t.clientX;
      touchStartScroll = state.targetScroll;
    }, { passive: true });

    els.stageFrame.addEventListener('touchmove', (e) => {
      if (!touchDragging || state.mode !== 'SPREAD' || state.deck.length <= 1) return;
      const t = e.touches[0];
      const rect = els.stageFrame.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (t.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (t.clientY - rect.top) / rect.height));
      fx.setPointerNormalized(nx, ny, true);

      const deltaCards = (touchStartX - t.clientX) / Math.max(90, rect.width * 0.28);
      const nextT = Math.max(0, Math.min(state.deck.length - 1, touchStartScroll + deltaCards));
      if (Math.round(nextT) !== Math.round(state.targetScroll)) {
        audio.playHover();
      }
      state.targetScroll = nextT;
      state.focusedIndex = Math.round(nextT);
    }, { passive: true });

    els.stageFrame.addEventListener('touchend', () => {
      touchDragging = false;
    }, { passive: true });

    els.stageFrame.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      if (tracker.cameraActive || state.demoRunning || state.mode === 'STRIKING') return;
      const rect = els.stageFrame.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      if (state.mode === 'REVEALED') {
        fx.setPointerActive(false);
      } else {
        fx.setPointerNormalized(nx, ny, true);
      }
      tracker.virtualRig.setPose(nx, ny, state.mode === 'REVEALED' ? 'OPEN' : 'BROWSE');

      if (state.mode === 'SPREAD' && state.deck.length > 1) {
        const norm = Math.max(0, Math.min(1, (nx - 0.08) / 0.84));
        const nextT = norm * (state.deck.length - 1);
        if (Math.round(nextT) !== Math.round(state.targetScroll)) {
          audio.playHover();
        }
        state.targetScroll = nextT;
        state.focusedIndex = Math.round(nextT);
      }
    });

    els.stageFrame.addEventListener('click', (e) => {
      if (state.demoRunning) return;
      if (e.target.closest('#hud-zone, #customizer-modal, #start-overlay, #tray, #quote-bar, .wish-card')) return;
      if (state.mode === 'REVEALED') {
        tracker.virtualRig.setPose(0.5, 0.55, 'FIST');
        collectRevealedCard();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      const key = e.key.toLowerCase();
      if (key === 'h') {
        document.body.classList.toggle('clean-mode');
      } else if (key === 'w') {
        applyWandMode(state.wandIdx + 1);
        showToast(`已切换光标：${WAND_MODES[state.wandIdx].label}`);
      } else if (key === ' ') {
        e.preventDefault();
        stopDemo();
        if (state.mode === 'REVEALED') {
          tracker.virtualRig.setPose(0.5, 0.55, 'FIST');
          collectRevealedCard();
        } else {
          tracker.virtualRig.setPose(0.5, 0.55, 'FIST');
          triggerShuffleSequence(true, 880);
        }
      } else if (key === 'enter') {
        if (state.mode === 'SPREAD') {
          tracker.virtualRig.setPose(0.5, 0.45, 'OPEN');
          revealFocusedCard();
        }
      } else if (key === 'd') {
        if (state.demoRunning) stopDemo();
        else startDemo();
      } else if (key === 'm') {
        audio.toggleBgm().then((res) => updateBgmButtonUI(res.playing));
      }
    });
  }

  function dismissStartOverlay() {
    els.startOverlay.classList.add('hidden');
    els.gestureGuide.classList.add('visible');
    setTimeout(() => {
      els.gestureGuide.classList.remove('visible');
    }, 6800);
  }

  async function toggleCamera(enable) {
    if (enable) {
      stopDemo();
      fx.setPointerActive(false);
      try {
        showToast('正在加载本地手势模型并开启摄像头…', 2400);
        const info = await tracker.startCamera();
        updateCameraButtonUI(true);
        state.mode = 'SPREAD';
        state.targetSpread = 1;
        if (info && !info.isFakeCam) {
          showToast('🪄 封印之杖手势就绪！挥手选牌 · 五指张开解封 · 握拳/画圈洗牌', 4400);
        }
      } catch (err) {
        updateCameraButtonUI(false);
        showToast(`摄像头未能开启：${err.message || '请允许摄像头权限'}`, 5200);
      }
    } else {
      tracker.stopCamera();
      updateCameraButtonUI(false);
      showToast('已切换回鼠标/演示控制');
    }
  }

  function updateCameraButtonUI(on) {
    els.camDot.classList.toggle('on', on);
    els.btnCamera.classList.toggle('active', on);
    els.handPip.classList.toggle('camera-live', on);
  }

  function updateBgmButtonUI(on) {
    els.btnBgm.classList.toggle('active', on);
    els.btnBgm.textContent = audio.getButtonLabel();
  }

  // Customizer modal
  function openCustomizer() {
    renderCustomizerRows();
    els.customizerModal.classList.remove('hidden');
  }

  function closeCustomizer() {
    els.customizerModal.classList.add('hidden');
  }

  function renderCustomizerRows() {
    els.customizerList.innerHTML = '';
    state.masterCards.forEach((card, idx) => {
      const row = document.createElement('div');
      row.className = 'custom-row';
      row.innerHTML = `
        <img class="custom-thumb" src="${card.artUrl}" alt="" />
        <input class="custom-input" data-field="en" value="${escapeHTML(card.enTitle)}" placeholder="英文牌名" />
        <input class="custom-input" data-field="wish" value="${escapeHTML(card.wish)}" placeholder="具象中文愿望" />
        <input class="custom-input" data-field="quote" value="${escapeHTML(card.quote || '')}" placeholder="契约签语" />
        <label class="upload-pill">
          换图
          <input type="file" accept="image/*" hidden />
        </label>
      `;

      const [enInput, wishInput, quoteInput] = row.querySelectorAll('.custom-input');
      const fileInput = row.querySelector('input[type="file"]');
      const thumb = row.querySelector('.custom-thumb');

      const syncText = () => {
        card.enTitle = enInput.value.trim() || 'THE WISH';
        card.wish = wishInput.value.trim() || '心想事成';
        card.quote = quoteInput.value.trim();
        const activeCard = state.deck.find((c) => c.id === card.id);
        if (activeCard) {
          activeCard.enTitle = card.enTitle;
          activeCard.wish = card.wish;
          activeCard.quote = card.quote;
        }
        rebuildCardDOM();
      };

      enInput.addEventListener('change', syncText);
      wishInput.addEventListener('change', syncText);
      quoteInput.addEventListener('change', syncText);
      fileInput.addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        readFileAsDataURL(f, (url) => {
          card.artUrl = url;
          thumb.src = url;
          const activeCard = state.deck.find((c) => c.id === card.id);
          if (activeCard) activeCard.artUrl = url;
          rebuildCardDOM();
          showToast(`已更新第 ${idx + 1} 张库洛牌插画`);
        });
      });

      els.customizerList.appendChild(row);
    });
  }

  function readFileAsDataURL(file, cb) {
    const reader = new FileReader();
    reader.onload = () => cb(reader.result);
    reader.readAsDataURL(file);
  }

  init();
})();
