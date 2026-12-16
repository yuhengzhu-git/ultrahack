(() => {
  const UH = (window.UH = window.UH || {});
  const {
    CANVAS_W,
    CANVAS_H,
    PLAYER_CFG,
    sound,
    ParticleSystem,
    Player,
    Enemy,
    Projectile,
    BreakableBarrier,
    resolveVerticalPlatforms,
    resolveHorizontalBarriers,
    rectsOverlap,
    LEVELS,
    SceneRenderer,
  } = UH;

  class UltrahackGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.renderer = new SceneRenderer();
    this.particles = new ParticleSystem();

    // DOM elements
    this.dom = {
      hud: document.getElementById('hud'),
      hpText: document.getElementById('hp-text'),
      hpFill: document.getElementById('hp-fill'),
      shieldBadge: document.getElementById('gear-shield'),
      shieldLabel: document.getElementById('shield-label'),
      shieldKey: document.getElementById('shield-key'),
      shieldBarGroup: document.getElementById('shield-bar-group'),
      shieldFill: document.getElementById('shield-fill'),
      shieldText: document.getElementById('shield-text'),
      dashBadge: document.getElementById('gear-dash'),
      hintShield: document.getElementById('hint-shield'),
      eraYear: document.getElementById('era-year'),
      eraName: document.getElementById('era-name'),
      roomTitle: document.getElementById('room-title'),
      objectiveText: document.getElementById('objective-text'),
      piecesStat: document.getElementById('pieces-stat'),
      piecesCounter: document.getElementById('pieces-counter'),
      livesCounter: document.getElementById('lives-counter'),
      roomCounter: document.getElementById('room-counter'),
      timerVal: document.getElementById('timer-val'),
      enemyCounter: document.getElementById('enemy-counter'),
      bossHud: document.getElementById('boss-hud'),
      bossFill: document.getElementById('boss-fill'),
      storyBanner: document.getElementById('story-banner'),
      storyTag: document.getElementById('story-tag'),
      storyMsg: document.getElementById('story-msg'),
      screenTitle: document.getElementById('screen-title'),
      screenPause: document.getElementById('screen-pause'),
      pauseLocation: document.getElementById('pause-location'),
      screenDead: document.getElementById('screen-dead'),
      deathTitle: document.getElementById('death-title'),
      deathReason: document.getElementById('death-reason'),
      btnRespawn: document.getElementById('btn-respawn'),
      btnDeadRestart: document.getElementById('btn-dead-restart'),
      screenVictory: document.getElementById('screen-victory'),
      vicTime: document.getElementById('vic-time'),
      vicKills: document.getElementById('vic-kills'),
      vicParries: document.getElementById('vic-parries'),
      vicRank: document.getElementById('vic-rank'),
      btnPlaytestHud: document.getElementById('btn-playtest-hud'),
      btnPausePlaytest: document.getElementById('btn-pause-playtest'),
      btnMute: document.getElementById('btn-mute'),
      btnPause: document.getElementById('btn-pause'),
    };

    // Game mode: title, playing, paused, dead, victory
    this.mode = 'title';
    this.levelIndex = 0;
    this.level = LEVELS[0];

    // Persistent progression across rooms
    this.playtestMode = false;
    this.shieldUnlocked = false;
    this.collectedPieces = new Set();
    this.collectedLives = new Set();
    this.lives = PLAYER_CFG.maxLives;
    this.stats = {
      runTime: 0,
      kills: 0,
      parries: 0,
      deaths: 0,
    };

    // Active room state
    this.player = new Player(110, 610, false);
    this.enemies = [];
    this.barriers = [];
    this.projectiles = [];
    this.pickups = [];

    this.camera = { x: 0, shakeTime: 0, shakeMag: 0, shakeX: 0, shakeY: 0 };
    this.hitstopTimer = 0;
    this.fadeAlpha = 0;
    this.transitionTimer = 0;
    this.pendingNextRoom = false;

    this.storyTimer = 0;

    this.warpState = {
      active: false,
      reverse: false,
      elapsed: 0,
      duration: 2.35,
      onComplete: null,
    };

    // Input state
    this.keys = new Set();
    this.justPressed = new Set();
    this.mouse = { leftDown: false, rightDown: false, leftJust: false, rightJust: false };

    this.time = 0;
    this.dt = 1 / 60;
    this.lastFrame = performance.now();

    this._bindEvents();
    this._loadLevel(0, false);

    // Expose hook for debugging/testing if needed
    window.__ultrahack = this;

    requestAnimationFrame((t) => this._loop(t));
  }

  get aliveEnemyCount() {
    let count = 0;
    for (const e of this.enemies) {
      if (e.aiState !== 'dead') count++;
    }
    return count;
  }

  get hasUnclaimedShield() {
    return this.pickups.some((p) => p.kind === 'shield' && !p.collected);
  }

  get hasUnclaimedPiece() {
    return this.pickups.some((p) => p.kind === 'piece' && !p.collected);
  }

  get roomExitLocked() {
    return this.aliveEnemyCount > 0 || this.hasUnclaimedShield || this.hasUnclaimedPiece;
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      sound.unlock();
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        this.justPressed.add(code);
      }
      this.keys.add(code);

      if (code === 'KeyM') {
        const muted = sound.toggleMute();
        this.dom.btnMute.textContent = muted ? '🔇' : '🔊';
      }

      if (code === 'Escape' || code === 'KeyP') {
        if (this.mode === 'playing' && !this.warpState.active) {
          this.pause();
        } else if (this.mode === 'paused') {
          this.resume();
        }
      }

      if (code === 'KeyR' && this.mode === 'dead') {
        if (this.lives > 0) this.retryRoom();
        else this.startNewRun();
      }

      if ((code === 'Enter' || code === 'Space') && this.mode === 'title') {
        this.startNewRun();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.leftDown = false;
      this.mouse.rightDown = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('mousedown', (e) => {
      sound.unlock();
      if (this.mode !== 'playing') return;
      if (e.button === 0) {
        this.mouse.leftDown = true;
        this.mouse.leftJust = true;
      } else if (e.button === 2) {
        this.mouse.rightDown = true;
        this.mouse.rightJust = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.leftDown = false;
      if (e.button === 2) this.mouse.rightDown = false;
    });

    // Buttons
    document.getElementById('btn-start').addEventListener('click', () => {
      sound.unlock();
      this.startNewRun(false);
    });
    document.getElementById('btn-start-playtest').addEventListener('click', () => {
      sound.unlock();
      this.startNewRun(true);
    });
    document.getElementById('btn-resume').addEventListener('click', () => this.resume());
    this.dom.btnPausePlaytest.addEventListener('click', () => this.togglePlaytestMode());
    this.dom.btnPlaytestHud.addEventListener('click', () => {
      sound.unlock();
      this.togglePlaytestMode();
    });
    document.getElementById('btn-retry-room').addEventListener('click', () => {
      this.resume();
      this._loadLevel(this.levelIndex, true);
    });
    document.getElementById('btn-restart-all').addEventListener('click', () => this.startNewRun());
    document.getElementById('btn-respawn').addEventListener('click', () => this.retryRoom());
    document.getElementById('btn-dead-restart').addEventListener('click', () => this.startNewRun());
    document.getElementById('btn-play-again').addEventListener('click', () => this.startNewRun());
    this.dom.btnMute.addEventListener('click', () => {
      sound.unlock();
      const muted = sound.toggleMute();
      this.dom.btnMute.textContent = muted ? '🔇' : '🔊';
    });
    this.dom.btnPause.addEventListener('click', () => {
      if (this.mode === 'playing') this.pause();
      else if (this.mode === 'paused') this.resume();
    });
  }

  startNewRun(playtest = this.playtestMode) {
    this.playtestMode = Boolean(playtest);
    this.shieldUnlocked = false;
    this.collectedPieces = new Set();
    this.collectedLives = new Set();
    this.lives = PLAYER_CFG.maxLives;
    this.stats = { runTime: 0, kills: 0, parries: 0, deaths: 0 };
    this.mode = 'playing';
    this._hideAllOverlays();
    this.dom.hud.classList.remove('hidden');
    this._loadLevel(0, false);
  }

  togglePlaytestMode() {
    this.playtestMode = !this.playtestMode;
    if (this.playtestMode && this.player && !this.player.dead) {
      this.player.hp = this.player.maxHp;
    }
    this._showBanner(
      this.playtestMode ? 'PLAYTEST MODE ENABLED' : 'PLAYTEST MODE DISABLED',
      this.playtestMode
        ? 'Infinite health active! Take hits freely to explore and test every sector.'
        : 'Normal health restored. Watch your integrity and lives!',
      3.2
    );
    this._syncHud();
  }

  retryRoom() {
    if (this.lives <= 0) {
      this.startNewRun();
      return;
    }
    this.mode = 'playing';
    this._hideAllOverlays();
    this.dom.hud.classList.remove('hidden');
    // Respawn in the same sector with full HP (using one of your 3 lives)
    this._loadLevel(this.levelIndex, false);
  }

  pause() {
    this.mode = 'paused';
    this.dom.pauseLocation.textContent = this.level.title;
    this.dom.screenPause.classList.add('active');
  }

  resume() {
    this.mode = 'playing';
    this.dom.screenPause.classList.remove('active');
  }

  _hideAllOverlays() {
    this.dom.screenTitle.classList.remove('active');
    this.dom.screenPause.classList.remove('active');
    this.dom.screenDead.classList.remove('active');
    this.dom.screenVictory.classList.remove('active');
  }

  _loadLevel(index, keepHp = true) {
    this.levelIndex = index;
    this.level = LEVELS[index];
    this.particles.clear();
    this.projectiles = [];
    this.pendingNextRoom = false;
    this.transitionTimer = 0;

    // Ensure players starting in room 4+ (e.g. if retrying future) definitely have shield
    if (index >= 3) this.shieldUnlocked = true;

    const prevHp = this.player ? this.player.hp : PLAYER_CFG.maxHp;
    this.player = new Player(this.level.spawn.x, this.level.spawn.y, this.shieldUnlocked);
    if (keepHp) {
      // Carry over exact HP with no regeneration between sectors
      this.player.hp = prevHp;
    }

    // Ensure players starting in room 9 directly (e.g. testing) have all 3 pieces
    if (index >= 8) {
      this.collectedPieces.add('coil');
      this.collectedPieces.add('core');
      this.collectedPieces.add('prism');
    }

    this.barriers = (this.level.barriers || []).map((b) => new BreakableBarrier(b));
    this.enemies = (this.level.enemies || []).map((e) => new Enemy(e.type, e.x, e.y));
    this.pickups = (this.level.pickups || []).map((p) => ({
      ...p,
      collected:
        (p.kind === 'shield' && this.shieldUnlocked) ||
        (p.kind === 'piece' && this.collectedPieces.has(p.pieceId)) ||
        (p.kind === 'life' && this.collectedLives.has(p.lifeId)),
    }));

    // Era theme & audio
    document.body.dataset.era = this.level.era;
    const hasBoss = this.enemies.some((e) => e.isBoss);
    sound.setEra(this.level.era, hasBoss);

    // Camera snap
    this.camera.x = Math.max(0, Math.min(this.level.width - CANVAS_W, this.player.x - CANVAS_W * 0.32));
    this.fadeAlpha = 0.65;

    // Story banner
    if (this.level.storyMsg) {
      this._showBanner(this.level.storyTag, this.level.storyMsg, 5.4);
    }

    this._syncHud();
  }

  _showBanner(tag, msg, duration = 4.5) {
    this.dom.storyTag.textContent = tag;
    this.dom.storyMsg.textContent = msg;
    this.dom.storyBanner.classList.remove('hidden');
    this.storyTimer = duration;
  }

  _addShake(mag = 8, time = 0.18) {
    this.camera.shakeMag = Math.max(this.camera.shakeMag, mag);
    this.camera.shakeTime = Math.max(this.camera.shakeTime, time);
  }

  _triggerWarp(reverse, onComplete) {
    this.warpState.active = true;
    this.warpState.reverse = reverse;
    this.warpState.elapsed = 0;
    this.warpState.duration = 2.45;
    this.warpState.onComplete = onComplete;
    sound.playWarp(reverse);
    this._addShake(14, 0.9);
  }

  _loop(now) {
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.dt = rawDt;

    if (this.mode === 'playing') {
      this._update(rawDt);
    } else if (this.mode === 'title') {
      this.time += rawDt;
      this.player.animTime += rawDt;
    }

    this.renderer.draw(this.ctx, this);

    // Clear per-frame input triggers
    this.justPressed.clear();
    this.mouse.leftJust = false;
    this.mouse.rightJust = false;

    requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    this.time += dt;
    sound.updateMusic(dt, !this.warpState.active);

    // Fade in
    if (this.fadeAlpha > 0 && !this.pendingNextRoom) {
      this.fadeAlpha = Math.max(0, this.fadeAlpha - dt * 2.2);
    }

    // Story banner timer
    if (this.storyTimer > 0) {
      this.storyTimer -= dt;
      if (this.storyTimer <= 0) {
        this.dom.storyBanner.classList.add('hidden');
      }
    }

    // Time-warp cutscene override
    if (this.warpState.active) {
      this.warpState.elapsed += dt;
      this._updateCamera(dt);
      if (this.warpState.elapsed >= this.warpState.duration) {
        const cb = this.warpState.onComplete;
        this.warpState.active = false;
        this.warpState.onComplete = null;
        if (cb) cb();
      }
      return;
    }

    // Room exit transition fade-out
    if (this.pendingNextRoom) {
      this.fadeAlpha = Math.min(1, this.fadeAlpha + dt * 3.4);
      if (this.fadeAlpha >= 0.98) {
        this._loadLevel(this.levelIndex + 1, true);
      }
      return;
    }

    // Hitstop freeze frame for juicy impacts
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this._updateCamera(dt);
      this.particles.update(dt * 0.25);
      return;
    }

    this.stats.runTime += dt;

    this._updatePlayer(dt);
    this._updateEnemies(dt);
    this._updateProjectiles(dt);
    this._updatePickups();
    this._updateMachineInteraction();
    this._updateBarriers(dt);
    this.particles.update(dt);
    this._updateCamera(dt);
    this._syncHud();
  }

  _updatePlayer(dt) {
    const p = this.player;
    if (p.dead) return;

    p.animTime += dt;
    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.hurtTimer > 0) p.hurtTimer -= dt;
    if (p.flashTimer > 0) p.flashTimer -= dt;
    if (p.attackCooldown > 0) p.attackCooldown -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.parryGlowTimer > 0) p.parryGlowTimer -= dt;
    if (p.blockStartTimer > 0) p.blockStartTimer -= dt;
    if (p.shieldBrokenTimer > 0) p.shieldBrokenTimer -= dt;
    if (p.dropThroughTimer > 0) p.dropThroughTimer -= dt;
    if (p.comboResetTimer > 0) {
      p.comboResetTimer -= dt;
      if (p.comboResetTimer <= 0) p.combo = 0;
    }

    const moveLeft = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const moveRight = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    const moveDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

    const jumpPressed =
      this.justPressed.has('KeyW') || this.justPressed.has('ArrowUp') || this.justPressed.has('Space');
    const downHeld = this.keys.has('KeyS') || this.keys.has('ArrowDown');

    const attackPressed = this.justPressed.has('KeyJ') || this.justPressed.has('KeyZ') || this.mouse.leftJust;
    const dashPressed =
      this.justPressed.has('ShiftLeft') ||
      this.justPressed.has('ShiftRight') ||
      this.justPressed.has('KeyK') ||
      this.justPressed.has('KeyC');
    const blockHeld = this.keys.has('KeyL') || this.keys.has('KeyX') || this.mouse.rightDown;
    const blockJust = this.justPressed.has('KeyL') || this.justPressed.has('KeyX') || this.mouse.rightJust;

    // Coyote time & jump buffer
    if (p.grounded) p.coyoteTimer = PLAYER_CFG.coyoteTime;
    else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

    if (jumpPressed) p.jumpBufferTimer = PLAYER_CFG.jumpBuffer;
    else p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);

    // Drop through one-way platforms with S / Down + Jump or tapping S
    if (downHeld && this.justPressed.has('Space')) {
      p.dropThroughTimer = 0.2;
      p.jumpBufferTimer = 0;
    } else if (this.justPressed.has('KeyS') || this.justPressed.has('ArrowDown')) {
      p.dropThroughTimer = 0.16;
    }

    // Shield Blocking & Parry initiation
    const canBlock = p.hasShield && p.shieldBrokenTimer <= 0 && p.dashTimer <= 0 && p.attackTimer <= 0 && p.hurtTimer <= 0;
    if (canBlock && blockHeld) {
      if (!p.blocking || blockJust) {
        p.blockStartTimer = PLAYER_CFG.parryWindow;
      }
      p.blocking = true;
    } else {
      p.blocking = false;
      p.blockStartTimer = 0;
      if (p.hasShield && p.shieldBrokenTimer <= 0) {
        p.shieldEnergy = Math.min(PLAYER_CFG.maxShieldEnergy, p.shieldEnergy + PLAYER_CFG.shieldRegenRate * dt);
      } else if (p.shieldBrokenTimer <= 0 && p.shieldEnergy < 20) {
        p.shieldEnergy = 45;
      }
    }

    // Dash
    if (dashPressed && p.dashCooldown <= 0 && p.hurtTimer <= 0) {
      if (moveDir !== 0) p.facing = moveDir;
      p.dashTimer = PLAYER_CFG.dashDuration;
      p.dashCooldown = PLAYER_CFG.dashCooldown;
      p.invulnTimer = Math.max(p.invulnTimer, PLAYER_CFG.dashDuration + 0.06);
      p.attackTimer = 0;
      p.blocking = false;
      p.vx = p.facing * PLAYER_CFG.dashSpeed;
      p.vy = 0;
      sound.playDash();
      this.particles.spawnDust(p.x, p.y, 7, 'rgba(56, 189, 248, 0.55)');
    }

    // Sword Attack (3-hit combo!)
    if (attackPressed && p.attackCooldown <= 0 && p.dashTimer <= 0 && p.hurtTimer <= 0) {
      if (moveDir !== 0) p.facing = moveDir;
      p.blocking = false;
      p.attackDuration = p.combo === 2 ? 0.28 : 0.21;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = p.combo === 2 ? 0.34 : 0.22;
      p.attackHitApplied = false;
      p.comboResetTimer = PLAYER_CFG.comboResetTime;
      // Forward attack lunge
      p.vx = p.facing * (p.combo === 2 ? 270 : 175);
      sound.playSlash(p.combo);
      const slashColor = this.level.era === 'future' ? '#67e8f9' : '#fef3c7';
      this.particles.spawnSlash(
        p.x + p.facing * 26,
        p.y - 42,
        p.facing,
        p.combo,
        slashColor,
        p.combo === 2 ? 78 : 64
      );
    }

    // Movement & Physics
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.afterimageTimer -= dt;
      if (p.afterimageTimer <= 0) {
        p.afterimageTimer = 0.032;
        this.particles.spawnAfterimage(
          p.x,
          p.y,
          p.facing,
          this.level.era === 'future' ? '#00f0ff' : '#f59e0b'
        );
      }
      p.x += p.vx * dt;
      p.vy = 0;
    } else {
      // Horizontal movement
      if (p.hurtTimer > 0) {
        p.vx *= Math.pow(0.08, dt);
      } else if (p.attackTimer > 0) {
        p.vx *= Math.pow(0.04, dt);
      } else if (p.blocking) {
        // Slow tactical step while blocking
        if (moveDir !== 0) p.facing = moveDir;
        p.vx = moveDir * PLAYER_CFG.speed * 0.32;
      } else {
        if (moveDir !== 0) {
          p.facing = moveDir;
          const acc = p.grounded ? PLAYER_CFG.accel : PLAYER_CFG.airAccel;
          p.vx += moveDir * acc * dt;
          if (Math.abs(p.vx) > PLAYER_CFG.speed) {
            p.vx = Math.sign(p.vx) * PLAYER_CFG.speed;
          }
        } else {
          const decel = (p.grounded ? PLAYER_CFG.friction : PLAYER_CFG.airAccel * 0.45) * dt;
          if (Math.abs(p.vx) <= decel) p.vx = 0;
          else p.vx -= Math.sign(p.vx) * decel;
        }
      }

      // Jump
      if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0 && p.hurtTimer <= 0) {
        p.vy = PLAYER_CFG.jumpVel;
        p.grounded = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        sound.playJump();
        this.particles.spawnDust(p.x, p.y, 5);
      }

      // Variable jump height when releasing jump early
      const jumpHeld = this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.keys.has('Space');
      if (!jumpHeld && p.vy < -260) {
        p.vy *= 0.86;
      }

      p.x += p.vx * dt;
      resolveVerticalPlatforms(p, this.level.platforms, dt, p.dropThroughTimer > 0, this.barriers);
    }

    resolveHorizontalBarriers(p, this.barriers, this.level.width);

    // Active Sword Hitbox check
    if (p.attackTimer > 0) {
      p.attackTimer -= dt;
      const progress = p.attackProgress;
      if (!p.attackHitApplied && progress >= 0.2 && progress <= 0.72) {
        this._resolvePlayerSwordHit();
        p.attackHitApplied = true;
      }
      if (p.attackTimer <= 0) {
        p.combo = (p.combo + 1) % 3;
      }
    }

    // Check if player walked through the broken exit doorway
    const exitBarrier = this.barriers.find((b) => b.isExit);
    if (exitBarrier && exitBarrier.broken && p.x > exitBarrier.x + 28) {
      this.pendingNextRoom = true;
    }
  }

  _resolvePlayerSwordHit() {
    const p = this.player;
    const hitBox = p.getSwordHitbox();
    const isHeavy = p.combo === 2;
    const baseDamage = isHeavy ? 32 : 20;

    let hitSomething = false;

    // 1. Hit Breakable Barriers (Glass walls, roof skylight windows, partitions, unlocked exit doors!)
    for (const b of this.barriers) {
      if (b.broken) continue;
      const checkBox = b.horizontal
        ? { x: hitBox.x - 16, y: hitBox.y, w: hitBox.w + 32, h: hitBox.h + 30 }
        : hitBox;
      if (!rectsOverlap(checkBox, b)) continue;

      if (b.indestructible) {
        sound.playBlock();
        this.particles.spawnSparks(b.x, p.y - 44, '#94a3b8', 6, 180);
        continue;
      }

      if (b.isExit && this.roomExitLocked) {
        sound.playBlock();
        this.particles.spawnSparks(b.x, p.y - 44, '#ef4444', 8, 220);
        const lockMsg = this.hasUnclaimedShield
          ? 'CLAIM SHIELD FIRST'
          : this.hasUnclaimedPiece
            ? 'FIND MACHINE PIECE FIRST'
            : 'CLEAR HOSTILES FIRST';
        this.particles.spawnText(b.x, b.y - 26, lockMsg, '#f87171', 13);
        continue;
      }

      b.hp -= baseDamage;
      b.flashTimer = 0.1;
      hitSomething = true;
      if (b.hp <= 0) {
        b.broken = true;
        const isGlass = b.material === 'glass' || b.material === 'roof_window';
        sound.playBreak(isGlass ? 'glass' : 'wood');
        const shardColor = isGlass ? '#bae6fd' : b.material === 'energy' ? '#ff2a85' : '#94a3b8';
        this.particles.spawnShards(b.x + b.w * 0.5, b.y + b.h * 0.5, shardColor, 26);
        const msg = b.material === 'roof_window'
          ? 'WINDOW SHATTERED — JUMP DOWN!'
          : b.isExit
            ? 'DOOR BREACHED!'
            : 'SHATTER!';
        this.particles.spawnText(b.x + b.w * 0.5, b.y + (b.horizontal ? -18 : 30), msg, '#fde047', 16);
        this._addShake(10, 0.22);
        this.hitstopTimer = 0.045;
      } else {
        sound.playHit(false);
        this.particles.spawnSparks(b.horizontal ? p.x : b.x, b.horizontal ? b.y : p.y - 44, '#e0f2fe', 9, 240);
      }
    }

    // 2. Hit Enemies
    for (const e of this.enemies) {
      if (e.aiState === 'dead') continue;
      if (!rectsOverlap(hitBox, e.getHurtbox())) continue;

      // Check if shielded enemy is guarding frontally
      const hittingFromFront = Math.sign(p.x - e.x) === e.facing;
      if (e.hasShield && hittingFromFront && e.aiState === 'chase' && !isHeavy) {
        sound.playBlock();
        e.vx = p.facing * 140;
        this.particles.spawnSparks(e.x + e.facing * 18, e.y - 42, '#38bdf8', 10, 240);
        this.particles.spawnText(e.x, e.y - e.h - 10, 'GUARDED (HEAVY / PARRY)', '#93c5fd', 12);
        continue;
      }

      let dmg = baseDamage;
      if (e.aiState === 'stunned') {
        dmg = Math.round(dmg * 1.45);
      }
      this._damageEnemy(e, dmg, p.facing, isHeavy);
      hitSomething = true;
    }

    // 3. Deflect enemy projectiles with well-timed sword slash? (Small bonus skill!)
    for (const proj of this.projectiles) {
      if (proj.fromPlayer || proj.dead) continue;
      const pRect = { x: proj.x - proj.radius, y: proj.y - proj.radius, w: proj.radius * 2, h: proj.radius * 2 };
      if (rectsOverlap(hitBox, pRect)) {
        proj.fromPlayer = true;
        proj.vx = -proj.vx * 1.25;
        proj.vy = -proj.vy * 0.6;
        proj.color = '#38bdf8';
        proj.damage = Math.round(proj.damage * 1.6);
        sound.playParry();
        this.particles.spawnSparks(proj.x, proj.y, '#38bdf8', 12, 300);
        this.particles.spawnText(proj.x, proj.y - 16, 'SLASH DEFLECT!', '#38bdf8', 14);
        this.hitstopTimer = 0.04;
      }
    }

    if (hitSomething && isHeavy) {
      this._addShake(7, 0.14);
    }
  }

  _damageEnemy(e, dmg, dir, heavy = false) {
    e.hp -= dmg;
    e.flashTimer = 0.14;
    e.vx = dir * (e.isBoss ? (heavy ? 180 : 90) : heavy ? 320 : 210);
    if (!e.isBoss && e.aiState !== 'attack') {
      e.vy = -120;
    }

    sound.playHit(heavy);
    const sparkColor = this.level.era === 'future' ? '#00f0ff' : '#fbbf24';
    this.particles.spawnSparks(e.x, e.y - e.h * 0.55, sparkColor, heavy ? 16 : 10, heavy ? 340 : 240);
    this.particles.spawnText(e.x, e.y - e.h - 14, `-${dmg}`, heavy ? '#fde047' : '#ffffff', heavy ? 18 : 14);
    this.hitstopTimer = heavy ? 0.055 : 0.03;
    this._addShake(heavy ? 8 : 4, heavy ? 0.16 : 0.1);

    if (e.hp <= 0) {
      e.hp = 0;
      e.aiState = 'dead';
      e.deadTimer = e.isBoss ? 1.8 : 0.9;
      e.vx = dir * 260;
      e.vy = -220;
      this.stats.kills++;
      this.particles.spawnSparks(e.x, e.y - 40, e.accent, 22, 360);
      if (this.level.era === 'future') {
        this.particles.spawnGlitch(e.x, e.y - 40, e.accent, 18);
      }
      this.particles.spawnText(e.x, e.y - e.h - 16, e.isBoss ? 'WARDEN DEFEATED!' : 'K.O.', '#4ade80', e.isBoss ? 22 : 16);

      if (e.isBoss) {
        this._addShake(16, 0.45);
        this.hitstopTimer = 0.12;
        this._showBanner(
          'RETURN PORTAL UNLOCKED',
          'The Chrono-Warden has fallen! Step into the Return Machine on the right to jump back to 2026!',
          7
        );
      } else if (this.level.machine && this.aliveEnemyCount === 0) {
        this._showBanner(
          'WEIRD MACHINE UNLOCKED',
          'Guards cleared. Walk up to the weird machine and press E to inspect it.',
          6
        );
      }
    }
  }

  _updateEnemies(dt) {
    const p = this.player;

    for (const e of this.enemies) {
      e.animTime += dt;
      if (e.flashTimer > 0) e.flashTimer -= dt;
      if (e.cooldownTimer > 0) e.cooldownTimer -= dt;
      if (e.teleportCooldown > 0) e.teleportCooldown -= dt;

      if (e.aiState === 'dead') {
        e.deadTimer -= dt;
        e.vx *= Math.pow(0.05, dt);
        e.x += e.vx * dt;
        resolveVerticalPlatforms(e, this.level.platforms, dt, false, this.barriers);
        resolveHorizontalBarriers(e, this.barriers, this.level.width);
        continue;
      }

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const absDx = Math.abs(dx);
      const dist = Math.hypot(dx, dy);

      // Check if an unbroken vertical barrier sits between enemy and player (or roof separates them)
      let blockedByBarrier = false;
      let roofDropChase = false;
      for (const b of this.barriers) {
        if (b.broken || b.horizontal) continue;
        const overlapsY = e.y > b.y && e.y - e.h < b.y + b.h;
        if (overlapsY && ((e.x < b.x && p.x > b.x + b.w) || (e.x > b.x + b.w && p.x < b.x))) {
          blockedByBarrier = true;
          break;
        }
      }
      if (this.level.roofFloorY) {
        const pOnRoof = p.y <= this.level.roofFloorY + 24;
        const eOnRoof = e.y <= this.level.roofFloorY + 24;
        if (pOnRoof !== eOnRoof) {
          if (eOnRoof && !pOnRoof) {
            // Player jumped down through the broken roof window: roof guard runs to shaft and drops down!
            roofDropChase = true;
          } else {
            // Interior enemies wait below until the player drops inside
            blockedByBarrier = true;
          }
        }
      }

      if (e.aiState === 'stunned') {
        e.stateTimer -= dt;
        e.vx *= Math.pow(0.04, dt);
        if (e.stateTimer <= 0) {
          e.aiState = 'chase';
          e.cooldownTimer = 0.4;
        }
      } else if (e.aiState === 'windup') {
        e.stateTimer -= dt;
        e.vx *= Math.pow(0.05, dt);
        if (e.stateTimer <= 0) {
          e.aiState = 'attack';
          e.stateTimer = e.attackDur;
          e.hitApplied = false;

          if (e.isBoss) {
            if (e.bossAttackKind === 'cleave') {
              e.vx = e.facing * 520;
              sound.playSlash(2);
              this.particles.spawnSlash(e.x + e.facing * 40, e.y - 52, e.facing, 2, '#ff2a85', 96);
            } else if (e.bossAttackKind === 'orbs') {
              sound.playShot(true);
              for (let k = -1; k <= 1; k++) {
                this.projectiles.push(
                  new Projectile({
                    x: e.x + e.facing * 36,
                    y: e.y - 62 + k * 24,
                    vx: e.facing * (410 + Math.abs(k) * 40),
                    vy: k * 55,
                    damage: 16,
                    color: '#ff2a85',
                    radius: 10,
                    fromPlayer: false,
                    orb: true,
                  })
                );
              }
            } else if (e.bossAttackKind === 'slam') {
              e.vx = e.facing * 320;
              e.vy = -520;
              e.stateTimer = 0.85;
              sound.playJump();
            }
          } else if (e.ranged) {
            sound.playShot(e.laser);
            const aimY = (p.y - 42) - (e.y - 44);
            const aimX = p.x - e.x;
            const len = Math.max(1, Math.hypot(aimX, aimY));
            this.projectiles.push(
              new Projectile({
                x: e.x + e.facing * 26,
                y: e.y - 44,
                vx: (aimX / len) * e.projectileSpeed,
                vy: Math.max(-160, Math.min(160, (aimY / len) * e.projectileSpeed)),
                damage: e.damage,
                color: e.laser ? '#ff2a85' : '#fbbf24',
                radius: e.laser ? 7 : 5,
                fromPlayer: false,
                laser: e.laser,
              })
            );
          } else {
            e.vx = e.facing * (e.type === 'rusher' ? 280 : 190);
            sound.playSlash(0);
            this.particles.spawnSlash(e.x + e.facing * 22, e.y - 42, e.facing, 0, e.accent, 54);
          }
        }
      } else if (e.aiState === 'attack') {
        e.stateTimer -= dt;

        // Melee hit window
        if (!e.ranged && !e.hitApplied && (!e.isBoss || e.bossAttackKind !== 'orbs')) {
          if (e.isBoss && e.bossAttackKind === 'slam') {
            // Slam triggers shockwave on landing
            if (e.grounded && e.vy >= 0 && e.stateTimer < 0.72) {
              e.hitApplied = true;
              e.stateTimer = Math.min(e.stateTimer, 0.16);
              e.vx *= 0.25;
              this._addShake(12, 0.25);
              this.particles.spawnRing(e.x, e.y - 8, '#ff2a85', 165, 0.35);
              sound.playHit(true);
              if (Math.abs(p.x - e.x) < 155 && Math.abs(p.y - e.y) < 42) {
                this._hitPlayer(e.damage, Math.sign(p.x - e.x) || 1, e, false);
              }
            }
          } else if (e.attackProgress >= 0.2 && e.attackProgress <= 0.75) {
            if (rectsOverlap(e.getMeleeHitbox(), p.getHurtbox())) {
              e.hitApplied = true;
              this._hitPlayer(e.damage, e.facing, e, true);
            }
          }
        }

        if (e.stateTimer <= 0) {
          e.aiState = 'chase';
          e.cooldownTimer = e.cooldownDur;
        }
      } else {
        // Idle / Chase
        if (roofDropChase) {
          const win = this.barriers.find((b) => b.material === 'roof_window' && b.broken);
          if (win) {
            const targetX = win.x + win.w * 0.5;
            e.aiState = 'chase';
            e.facing = targetX >= e.x ? 1 : -1;
            e.vx = e.facing * e.speed;
          } else {
            e.aiState = 'idle';
            e.vx *= Math.pow(0.05, dt);
          }
        } else if (blockedByBarrier || dist > 680) {
          e.aiState = 'idle';
          e.vx *= Math.pow(0.05, dt);
        } else {
          e.aiState = 'chase';
          e.facing = dx >= 0 ? 1 : -1;

          // Glitch Assassin teleport behind player
          if (e.canTeleport && e.teleportCooldown <= 0 && absDx > 130 && absDx < 420) {
            this.particles.spawnGlitch(e.x, e.y - 40, '#a855f7', 14);
            const targetX = Math.max(60, Math.min(this.level.width - 60, p.x - p.facing * 72));
            e.x = targetX;
            e.y = p.y;
            e.facing = p.x >= e.x ? 1 : -1;
            e.teleportCooldown = 3.8;
            e.aiState = 'windup';
            e.stateTimer = e.windupDur + 0.08;
            this.particles.spawnGlitch(e.x, e.y - 40, '#00f0ff', 14);
            sound.playDash();
          } else if (e.isBoss) {
            // Boss AI
            if (e.cooldownTimer <= 0 && absDx < 520) {
              const kind = e.bossPattern % 3;
              e.bossPattern++;
              e.bossAttackKind = kind === 0 ? 'cleave' : kind === 1 ? 'orbs' : 'slam';
              e.aiState = 'windup';
              e.stateTimer = e.bossAttackKind === 'orbs' ? 0.48 : e.windupDur;
              e.vx = 0;
            } else if (absDx > 90) {
              e.vx = e.facing * e.speed;
            } else {
              e.vx *= 0.85;
            }
          } else if (e.ranged) {
            if (absDx < e.preferredDist - 70) {
              e.vx = -e.facing * e.speed * 0.75;
            } else if (absDx > e.range - 40) {
              e.vx = e.facing * e.speed;
            } else {
              e.vx *= 0.8;
            }
            if (absDx <= e.range && Math.abs(dy) < 220 && e.cooldownTimer <= 0) {
              e.aiState = 'windup';
              e.stateTimer = e.windupDur;
              e.vx = 0;
            }
          } else {
            // Melee chase
            if (absDx > e.range - 12) {
              e.vx = e.facing * e.speed;
            } else {
              e.vx *= 0.75;
            }
            if (absDx <= e.range && Math.abs(dy) < 64 && e.cooldownTimer <= 0) {
              e.aiState = 'windup';
              e.stateTimer = e.windupDur;
              e.vx = 0;
            }
          }
        }
      }

      e.x += e.vx * dt;
      resolveVerticalPlatforms(e, this.level.platforms, dt, false, this.barriers);
      resolveHorizontalBarriers(e, this.barriers, this.level.width);
    }
  }

  _applyPlayerDamage(amount) {
    if (this.playtestMode) {
      this.player.hp = this.player.maxHp;
      return 0;
    }
    this.player.hp = Math.max(0, this.player.hp - amount);
    return amount;
  }

  _checkPlayerDeath() {
    const p = this.player;
    if (this.playtestMode) {
      p.hp = p.maxHp;
      return;
    }
    if (p.hp <= 0 && !p.dead) {
      p.hp = 0;
      p.dead = true;
      this.stats.deaths++;
      this.lives = Math.max(0, this.lives - 1);
      this.mode = 'dead';
      this._syncHud();

      if (this.lives > 0) {
        const lifeWord = this.lives === 1 ? 'life' : 'lives';
        this.dom.deathTitle.textContent = 'SIGNAL LOST';
        this.dom.deathReason.textContent = `${this.lives} ${lifeWord} remaining. Continue from this sector.`;
        this.dom.btnRespawn.classList.remove('hidden');
        this.dom.btnDeadRestart.className = 'secondary-btn';
        this.dom.btnDeadRestart.textContent = 'RESTART WHOLE GAME';
      } else {
        this.dom.deathTitle.textContent = 'GAME OVER';
        this.dom.deathReason.textContent = 'All 3 lives lost. Restarting from Floor 01.';
        this.dom.btnRespawn.classList.add('hidden');
        this.dom.btnDeadRestart.className = 'primary-btn';
        this.dom.btnDeadRestart.textContent = 'RESTART GAME [R]';
      }
      this.dom.screenDead.classList.add('active');
    }
  }

  _hitPlayer(dmg, knockDir, attacker = null, canParryMelee = true) {
    const p = this.player;
    if (p.dead || p.invulnTimer > 0) return;

    // Facing the attack?
    const facingAttack = knockDir !== p.facing;

    // 1. Perfect Parry! (Stops 3 damage and stuns attacker)
    if (p.isParrying() && facingAttack && canParryMelee) {
      const reducedDmg = this._applyPlayerDamage(Math.max(0, dmg - PLAYER_CFG.shieldDamageReduction));
      p.invulnTimer = 0.28;
      this.stats.parries++;
      p.parryGlowTimer = 0.35;
      p.shieldEnergy = Math.min(PLAYER_CFG.maxShieldEnergy, p.shieldEnergy + 28);
      sound.playParry();
      this.hitstopTimer = 0.085;
      this._addShake(11, 0.22);
      this.particles.spawnRing(p.x + p.facing * 20, p.y - 42, '#facc15', 96, 0.3);
      this.particles.spawnSparks(p.x + p.facing * 20, p.y - 42, '#fde047', 22, 380);
      this.particles.spawnText(p.x, p.y - 92, this.playtestMode ? 'PARRY! (∞)' : `PARRY! -${reducedDmg}`, '#fde047', 18);

      if (attacker) {
        attacker.aiState = 'stunned';
        attacker.stateTimer = attacker.isBoss ? 1.35 : 1.6;
        attacker.vx = -knockDir * 240;
      }
      this._checkPlayerDeath();
      return;
    }

    // 2. Standard Shield Block (Stops 3 damage)
    if (p.hasShield && p.blocking && facingAttack && p.shieldBrokenTimer <= 0) {
      const reducedDmg = this._applyPlayerDamage(Math.max(0, dmg - PLAYER_CFG.shieldDamageReduction));
      p.invulnTimer = 0.28;
      p.flashTimer = 0.08;
      sound.playBlock();
      p.shieldEnergy -= dmg * 1.45;
      p.vx = knockDir * 180;
      this.particles.spawnSparks(p.x + p.facing * 22, p.y - 42, '#38bdf8', 12, 260);
      this.particles.spawnText(p.x, p.y - 88, this.playtestMode ? 'BLOCKED (∞)' : `BLOCKED -${reducedDmg}`, '#7dd3fc', 15);
      this._addShake(5, 0.12);

      if (p.shieldEnergy <= 0) {
        p.shieldEnergy = 0;
        p.shieldBrokenTimer = 2.0;
        p.blocking = false;
        this.particles.spawnText(p.x, p.y - 108, 'GUARD BROKEN!', '#f87171', 16);
      }
      this._checkPlayerDeath();
      return;
    }

    // 3. Direct Hit on Player
    const dealt = this._applyPlayerDamage(dmg);
    p.invulnTimer = PLAYER_CFG.invulnOnHit;
    p.hurtTimer = 0.22;
    p.flashTimer = 0.16;
    p.attackTimer = 0;
    p.vx = knockDir * 280;
    p.vy = -210;
    sound.playPlayerHurt();
    this._addShake(10, 0.24);
    this.hitstopTimer = 0.05;
    this.particles.spawnSparks(p.x, p.y - 42, this.playtestMode ? '#00f0ff' : '#ef4444', 16, 300);
    this.particles.spawnText(p.x, p.y - 86, this.playtestMode ? '∞ HP' : `-${dealt}`, this.playtestMode ? '#7dd3fc' : '#f87171', 17);

    this._checkPlayerDeath();
  }

  _updateProjectiles(dt) {
    const p = this.player;
    const pHurt = p.getHurtbox();

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life -= dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      if (proj.life <= 0 || proj.x < 0 || proj.x > this.level.width) {
        this.projectiles.splice(i, 1);
        continue;
      }

      const projRect = {
        x: proj.x - proj.radius,
        y: proj.y - proj.radius,
        w: proj.radius * 2,
        h: proj.radius * 2,
      };

      // Collide with unbroken barriers
      let hitWall = false;
      for (const b of this.barriers) {
        if (!b.broken && rectsOverlap(projRect, b)) {
          this.particles.spawnSparks(proj.x, proj.y, proj.color, 6, 180);
          hitWall = true;
          break;
        }
      }
      if (hitWall) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (proj.fromPlayer) {
        // Reflected shot hits enemies!
        for (const e of this.enemies) {
          if (e.aiState === 'dead') continue;
          if (rectsOverlap(projRect, e.getHurtbox())) {
            this._damageEnemy(e, proj.damage, Math.sign(proj.vx) || 1, true);
            if (e.isBoss) {
              // Reflecting boss orbs staggers Chrono-Warden!
              e.aiState = 'stunned';
              e.stateTimer = 1.25;
              this.particles.spawnText(e.x, e.y - e.h - 32, 'STAGGERED!', '#facc15', 16);
            }
            proj.dead = true;
            break;
          }
        }
      } else {
        // Enemy projectile hitting player
        if (!p.dead && rectsOverlap(projRect, pHurt)) {
          const knockDir = Math.sign(proj.vx) || 1;
          const facingShot = knockDir !== p.facing;

          if (p.hasShield && p.blocking && facingShot && p.shieldBrokenTimer <= 0) {
            // Shield Block absorbs projectile and stops 3 damage (no deflection)
            const reducedDmg = this._applyPlayerDamage(Math.max(0, proj.damage - PLAYER_CFG.shieldDamageReduction));
            p.flashTimer = 0.08;
            sound.playBlock();
            p.shieldEnergy = Math.max(0, p.shieldEnergy - proj.damage * 1.1);
            this.particles.spawnSparks(proj.x, proj.y, '#38bdf8', 10, 240);
            this.particles.spawnText(p.x, p.y - 84, this.playtestMode ? 'BLOCKED (∞)' : `BLOCKED -${reducedDmg}`, '#7dd3fc', 14);
            if (p.shieldEnergy <= 0) {
              p.shieldBrokenTimer = 2.0;
              p.blocking = false;
              this.particles.spawnText(p.x, p.y - 106, 'GUARD BROKEN!', '#f87171', 16);
            }
            proj.dead = true;
            this._checkPlayerDeath();
          } else if (p.invulnTimer <= 0) {
            this._hitPlayer(proj.damage, knockDir, null, false);
            proj.dead = true;
          }
        }
      }

      if (proj.dead) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  _updatePickups() {
    const p = this.player;
    for (const item of this.pickups) {
      if (item.collected) continue;
      const dist = Math.hypot(p.x - item.x, (p.y - 35) - (item.y - 40));
      if (dist < 58) {
        item.collected = true;
        sound.playPickup();

        if (item.kind === 'shield') {
          this.shieldUnlocked = true;
          p.hasShield = true;
          p.shieldEnergy = PLAYER_CFG.maxShieldEnergy;
          p.hp = Math.min(PLAYER_CFG.maxHp, p.hp + 25);
          this.hitstopTimer = 0.1;
          this._addShake(9, 0.25);
          this.particles.spawnRing(item.x, item.y - 50, '#38bdf8', 140, 0.45);
          this.particles.spawnSparks(item.x, item.y - 50, '#7dd3fc', 28, 340);
          this.particles.spawnText(item.x, item.y - 110, 'SHIELD ACQUIRED!', '#7dd3fc', 20);
          this._showBanner(
            'GEAR UNLOCKED — AEGIS SHIELD',
            'Hold L or Right Click to BLOCK (stops 3 damage per hit). Tap right before melee attacks to PARRY & stun attackers!',
            6.5
          );
        } else if (item.kind === 'piece') {
          this.collectedPieces.add(item.pieceId);
          const count = this.collectedPieces.size;
          this.hitstopTimer = 0.07;
          this._addShake(7, 0.2);
          this.particles.spawnRing(item.x, item.y - 40, '#facc15', 120, 0.4);
          this.particles.spawnSparks(item.x, item.y - 40, '#fde047', 26, 320);
          this.particles.spawnText(item.x, item.y - 90, `MACHINE PIECE (${count}/3)!`, '#fde047', 19);
          this._showBanner(
            `MACHINE PIECE RECOVERED (${count} / 3)`,
            count < 3
              ? `Found the ${item.pieceName}! Keep climbing up the tower to recover the remaining pieces.`
              : `Found the ${item.pieceName}! All 3 machine pieces recovered—head to the Summit Nexus!`,
            5.5
          );
        } else if (item.kind === 'life') {
          this.collectedLives.add(item.lifeId);
          this.lives += 1;
          this.particles.spawnRing(item.x, item.y - 36, '#fb7185', 96, 0.35);
          this.particles.spawnSparks(item.x, item.y - 36, '#fda4af', 20, 260);
          this.particles.spawnText(item.x, item.y - 76, '+1 LIFE!', '#fda4af', 18);
          this._syncHud();
        } else if (item.kind === 'medkit') {
          p.hp = Math.min(PLAYER_CFG.maxHp, p.hp + 35);
          this.particles.spawnSparks(item.x, item.y - 25, '#4ade80', 14, 220);
          this.particles.spawnText(item.x, item.y - 60, '+35 INTEGRITY', '#4ade80', 15);
        }
      }
    }
  }

  _updateMachineInteraction() {
    const m = this.level.machine;
    if (!m || this.aliveEnemyCount > 0) return;

    const p = this.player;
    const dist = Math.abs(p.x - m.x);
    const interact = this.justPressed.has('KeyE');

    // Trigger on E within 120px or walking directly into the machine core (< 44px)
    if ((interact && dist < 125) || dist < 44) {
      if (m.kind === 'weird') {
        this._triggerWarp(false, () => {
          this._loadLevel(this.levelIndex + 1, true);
        });
      } else if (m.kind === 'return') {
        this._triggerWarp(true, () => {
          this._triggerVictory();
        });
      }
    }
  }

  _triggerVictory() {
    this.mode = 'victory';
    document.body.dataset.era = 'present';
    this.dom.hud.classList.add('hidden');
    this.dom.vicTime.textContent = this._formatTime(this.stats.runTime);
    this.dom.vicKills.textContent = String(this.stats.kills);
    this.dom.vicParries.textContent = String(this.stats.parries);

    let rank = 'B';
    if (this.stats.deaths === 0 && (this.stats.parries >= 4 || this.stats.runTime < 210)) rank = 'S';
    else if (this.stats.deaths <= 2) rank = 'A';
    else if (this.stats.deaths >= 6) rank = 'C';
    this.dom.vicRank.textContent = rank;

    sound.playPickup();
    this.dom.screenVictory.classList.add('active');
  }

  _updateBarriers(dt) {
    for (const b of this.barriers) {
      if (b.flashTimer > 0) b.flashTimer -= dt;
    }
  }

  _updateCamera(dt) {
    const targetX = Math.max(
      0,
      Math.min(this.level.width - CANVAS_W, this.player.x - CANVAS_W * 0.38 + this.player.facing * 70)
    );
    this.camera.x += (targetX - this.camera.x) * Math.min(1, dt * 7.5);

    if (this.camera.shakeTime > 0) {
      this.camera.shakeTime -= dt;
      const intensity = this.camera.shakeMag * Math.max(0, this.camera.shakeTime / 0.25);
      this.camera.shakeX = (Math.random() - 0.5) * 2 * intensity;
      this.camera.shakeY = (Math.random() - 0.5) * 2 * intensity;
    } else {
      this.camera.shakeX = 0;
      this.camera.shakeY = 0;
      this.camera.shakeMag = 0;
    }
  }

  _formatTime(sec) {
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  _syncHud() {
    const p = this.player;
    if (this.playtestMode) {
      this.dom.hpText.textContent = '∞ HP (PLAYTEST)';
      this.dom.hpFill.style.width = '100%';
      this.dom.hpFill.classList.add('playtest-hp');
    } else {
      this.dom.hpText.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
      this.dom.hpFill.style.width = `${(p.hp / p.maxHp) * 100}%`;
      this.dom.hpFill.classList.remove('playtest-hp');
    }
    this.dom.btnPlaytestHud.classList.toggle('playtest-on', this.playtestMode);
    this.dom.btnPausePlaytest.textContent = `PLAYTEST MODE (∞ HP): ${this.playtestMode ? 'ON' : 'OFF'}`;

    // Shield badge & guard bar
    if (p.hasShield) {
      this.dom.shieldBadge.classList.remove('locked');
      this.dom.shieldBadge.classList.add('unlocked');
      this.dom.shieldBadge.classList.toggle('active-glow', p.blocking);
      this.dom.shieldLabel.textContent = 'SHIELD';
      this.dom.shieldKey.textContent = 'L / RMB';
      this.dom.shieldBarGroup.classList.remove('hidden');
      this.dom.hintShield.classList.remove('dimmed');
      this.dom.shieldFill.style.width = `${(p.shieldEnergy / PLAYER_CFG.maxShieldEnergy) * 100}%`;
      this.dom.shieldText.textContent = p.shieldBrokenTimer > 0 ? 'RECHARGING' : p.blocking ? 'GUARDING' : 'READY';
    } else {
      this.dom.shieldBadge.classList.add('locked');
      this.dom.shieldBadge.classList.remove('unlocked', 'active-glow');
      this.dom.shieldLabel.textContent = 'NO SHIELD';
      this.dom.shieldKey.textContent = 'FIND IN ROOM';
      this.dom.shieldBarGroup.classList.add('hidden');
      this.dom.hintShield.classList.add('dimmed');
    }

    this.dom.dashBadge.classList.toggle('active-glow', p.dashCooldown <= 0);

    this.dom.eraYear.textContent = this.level.year;
    this.dom.eraName.textContent = this.level.era === 'future' ? 'THE FUTURE' : 'PRESENT DAY';
    this.dom.roomTitle.textContent = this.level.title;
    this.dom.objectiveText.textContent = this.level.objective;
    if (this.level.era === 'future') {
      this.dom.piecesStat.classList.remove('hidden');
      this.dom.piecesCounter.textContent = `${this.collectedPieces.size} / 3`;
    } else {
      this.dom.piecesStat.classList.add('hidden');
    }
    const heartSlots = Math.max(PLAYER_CFG.maxLives, this.lives);
    let heartsHtml = '';
    for (let i = 0; i < heartSlots; i++) {
      heartsHtml += i < this.lives ? '♥' : '<span class="heart-lost">♥</span>';
    }
    this.dom.livesCounter.innerHTML = heartsHtml;
    this.dom.roomCounter.textContent = `${this.levelIndex + 1} / ${LEVELS.length}`;
    this.dom.timerVal.textContent = this._formatTime(this.stats.runTime);
    this.dom.enemyCounter.textContent = String(this.aliveEnemyCount);

    // Boss HP bar
    const boss = this.enemies.find((e) => e.isBoss && e.aiState !== 'dead');
    if (boss) {
      this.dom.bossHud.classList.remove('hidden');
      this.dom.bossFill.style.width = `${(boss.hp / boss.maxHp) * 100}%`;
    } else {
      this.dom.bossHud.classList.add('hidden');
    }
  }
}

  new UltrahackGame();
})();
