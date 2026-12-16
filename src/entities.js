(() => {
  const UH = (window.UH = window.UH || {});
  const { GRAVITY, MAX_FALL_SPEED, PLAYER_CFG } = UH;

  function resolveVerticalPlatforms(entity, platforms, dt, dropThrough = false, barriers = []) {
  const prevY = entity.y;
  entity.vy = Math.min(MAX_FALL_SPEED, entity.vy + GRAVITY * dt);
  entity.y += entity.vy * dt;
  entity.grounded = false;

  const checkSurface = (p, oneWay) => {
    if (oneWay && dropThrough) return;
    const withinX = entity.x + entity.w * 0.45 > p.x && entity.x - entity.w * 0.45 < p.x + p.w;
    if (!withinX) return;

    if (entity.vy >= 0 && prevY <= p.y + 8 && entity.y >= p.y) {
      entity.y = p.y;
      entity.vy = 0;
      entity.grounded = true;
    } else if (!oneWay && entity.vy < 0 && prevY - entity.h >= p.y + p.h - 8 && entity.y - entity.h <= p.y + p.h) {
      entity.y = p.y + p.h + entity.h;
      entity.vy = 0;
    }
  };

  for (const p of platforms) {
    checkSurface(p, p.oneWay);
  }
  for (const b of barriers) {
    if (!b.broken && b.horizontal) {
      checkSurface(b, false);
    }
  }
}

function resolveHorizontalBarriers(entity, barriers, roomWidth) {
  const halfW = entity.w * 0.5;
  if (entity.x - halfW < 24) {
    entity.x = 24 + halfW;
    if (entity.vx < 0) entity.vx = 0;
  }
  if (entity.x + halfW > roomWidth - 24) {
    entity.x = roomWidth - 24 - halfW;
    if (entity.vx > 0) entity.vx = 0;
  }

  for (const b of barriers) {
    if (b.broken || b.horizontal) continue;
    // Check vertical overlap
    if (entity.y > b.y && entity.y - entity.h < b.y + b.h) {
      const bLeft = b.x;
      const bRight = b.x + b.w;
      if (entity.x + halfW > bLeft && entity.x - halfW < bRight) {
        if (entity.x < bLeft + b.w * 0.5) {
          entity.x = bLeft - halfW;
          if (entity.vx > 0) entity.vx = 0;
        } else {
          entity.x = bRight + halfW;
          if (entity.vx < 0) entity.vx = 0;
        }
      }
    }
  }
}

class Player {
  constructor(x, y, hasShield = false) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.w = PLAYER_CFG.width;
    this.h = PLAYER_CFG.height;
    this.facing = 1;
    this.grounded = false;

    this.hp = PLAYER_CFG.maxHp;
    this.maxHp = PLAYER_CFG.maxHp;
    this.hasShield = hasShield;
    this.shieldEnergy = PLAYER_CFG.maxShieldEnergy;
    this.shieldBrokenTimer = 0;

    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.dropThroughTimer = 0;

    // Combat state
    this.attackTimer = 0;
    this.attackDuration = 0.24;
    this.attackCooldown = 0;
    this.attackHitApplied = false;
    this.combo = 0;
    this.comboResetTimer = 0;

    this.blocking = false;
    this.blockStartTimer = 0; // tracks perfect parry window
    this.parryGlowTimer = 0;

    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.afterimageTimer = 0;

    this.invulnTimer = 0;
    this.hurtTimer = 0;
    this.flashTimer = 0;
    this.animTime = 0;
    this.dead = false;
  }

  get state() {
    if (this.dead) return 'dead';
    if (this.hurtTimer > 0) return 'hurt';
    if (this.dashTimer > 0) return 'dash';
    if (this.attackTimer > 0) return 'attack';
    if (this.blocking) return this.parryGlowTimer > 0 ? 'parry' : 'block';
    if (!this.grounded) return this.vy < 0 ? 'jump' : 'fall';
    if (Math.abs(this.vx) > 35) return 'run';
    return 'idle';
  }

  get attackProgress() {
    if (this.attackTimer <= 0) return 0;
    return 1 - this.attackTimer / this.attackDuration;
  }

  isParrying() {
    return this.hasShield && this.blocking && this.blockStartTimer > 0;
  }

  getSwordHitbox() {
    const reach = this.combo === 2 ? PLAYER_CFG.swordRange + 16 : PLAYER_CFG.swordRange;
    const x = this.facing === 1 ? this.x - 4 : this.x - reach + 4;
    return {
      x,
      y: this.y - this.h - 4,
      w: reach,
      h: PLAYER_CFG.swordHeight + 12,
    };
  }

  getHurtbox() {
    return {
      x: this.x - this.w * 0.5,
      y: this.y - this.h,
      w: this.w,
      h: this.h,
    };
  }
}

const ENEMY_TEMPLATES = {
  guard: {
    name: 'Security Guard',
    hp: 48,
    speed: 145,
    damage: 14,
    weapon: 'baton',
    headStyle: 'guard',
    color: '#cbd5e1',
    accent: '#f97316',
    range: 64,
    windup: 0.42,
    attackDur: 0.24,
    cooldown: 0.95,
    ranged: false,
    hasShield: false,
    scale: 1,
  },
  rusher: {
    name: 'Knife Rusher',
    hp: 36,
    speed: 245,
    damage: 12,
    weapon: 'knife',
    headStyle: 'guard',
    color: '#e2e8f0',
    accent: '#ef4444',
    range: 54,
    windup: 0.3,
    attackDur: 0.18,
    cooldown: 0.72,
    ranged: false,
    hasShield: false,
    scale: 0.96,
  },
  gunner: {
    name: 'Tactical Gunner',
    hp: 42,
    speed: 115,
    damage: 14,
    weapon: 'gun',
    headStyle: 'guard',
    color: '#94a3b8',
    accent: '#fbbf24',
    range: 420,
    preferredDist: 280,
    windup: 0.52,
    attackDur: 0.22,
    cooldown: 1.45,
    ranged: true,
    projectileSpeed: 540,
    laser: false,
    hasShield: false,
    scale: 1,
  },
  enforcer: {
    name: 'Riot Enforcer',
    hp: 78,
    speed: 115,
    damage: 20,
    weapon: 'baton',
    headStyle: 'guard',
    color: '#f1f5f9',
    accent: '#f59e0b',
    range: 72,
    windup: 0.55,
    attackDur: 0.28,
    cooldown: 1.15,
    ranged: false,
    hasShield: true,
    scale: 1.1,
  },
  cyber: {
    name: 'Cyber Striker',
    hp: 58,
    speed: 215,
    damage: 16,
    weapon: 'cyberblade',
    headStyle: 'visor',
    color: '#e0f2fe',
    accent: '#00f0ff',
    range: 72,
    windup: 0.34,
    attackDur: 0.22,
    cooldown: 0.8,
    ranged: false,
    hasShield: false,
    scale: 1.02,
  },
  laser: {
    name: 'Laser Trooper',
    hp: 52,
    speed: 130,
    damage: 16,
    weapon: 'lasergun',
    headStyle: 'visor',
    color: '#f5d0fe',
    accent: '#ff2a85',
    range: 470,
    preferredDist: 310,
    windup: 0.48,
    attackDur: 0.2,
    cooldown: 1.35,
    ranged: true,
    projectileSpeed: 640,
    laser: true,
    hasShield: false,
    scale: 1,
  },
  assassin: {
    name: 'Glitch Assassin',
    hp: 50,
    speed: 255,
    damage: 18,
    weapon: 'cyberblade',
    headStyle: 'visor',
    color: '#c4b5fd',
    accent: '#a855f7',
    range: 68,
    windup: 0.36,
    attackDur: 0.2,
    cooldown: 0.85,
    ranged: false,
    canTeleport: true,
    hasShield: false,
    scale: 0.98,
  },
  cyber_enforcer: {
    name: 'Aegis Mech-Guard',
    hp: 95,
    speed: 125,
    damage: 22,
    weapon: 'cyberblade',
    headStyle: 'visor',
    color: '#e2e8f0',
    accent: '#00f0ff',
    range: 78,
    windup: 0.5,
    attackDur: 0.26,
    cooldown: 1.05,
    ranged: false,
    hasShield: true,
    scale: 1.14,
  },
  boss: {
    name: 'CHRONO-WARDEN',
    hp: 360,
    speed: 185,
    damage: 22,
    weapon: 'glaive',
    headStyle: 'boss',
    color: '#f8fafc',
    accent: '#00f0ff',
    range: 105,
    windup: 0.52,
    attackDur: 0.3,
    cooldown: 1.05,
    ranged: false,
    hasShield: false,
    isBoss: true,
    scale: 1.32,
  },
};

class Enemy {
  constructor(type, x, y) {
    const tpl = ENEMY_TEMPLATES[type] || ENEMY_TEMPLATES.guard;
    this.type = type;
    this.name = tpl.name;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.scale = tpl.scale || 1;
    this.w = 28 * this.scale;
    this.h = 76 * this.scale;
    this.facing = -1;
    this.grounded = false;

    this.hp = tpl.hp;
    this.maxHp = tpl.hp;
    this.speed = tpl.speed;
    this.damage = tpl.damage;
    this.weapon = tpl.weapon;
    this.headStyle = tpl.headStyle;
    this.color = tpl.color;
    this.accent = tpl.accent;
    this.range = tpl.range;
    this.preferredDist = tpl.preferredDist || 0;
    this.windupDur = tpl.windup;
    this.attackDur = tpl.attackDur;
    this.cooldownDur = tpl.cooldown;
    this.ranged = tpl.ranged;
    this.projectileSpeed = tpl.projectileSpeed || 540;
    this.laser = tpl.laser || false;
    this.hasShield = tpl.hasShield || false;
    this.canTeleport = tpl.canTeleport || false;
    this.isBoss = tpl.isBoss || false;

    // AI timers
    this.aiState = 'idle'; // idle, chase, windup, attack, recover, stunned, dead
    this.stateTimer = 0;
    this.cooldownTimer = 0.35 + Math.random() * 0.4;
    this.teleportCooldown = 2.6;
    this.hitApplied = false;
    this.flashTimer = 0;
    this.animTime = Math.random() * 5;
    this.deadTimer = 0;

    // Boss pattern tracker
    this.bossPattern = 0; // 0: cleave dash, 1: orb volley, 2: leap slam
    this.bossAttackKind = 'cleave';
  }

  get renderState() {
    if (this.aiState === 'dead') return 'dead';
    if (this.aiState === 'stunned') return 'stunned';
    if (this.flashTimer > 0 && this.aiState !== 'attack') return 'hurt';
    if (this.aiState === 'attack') return 'attack';
    if (this.hasShield && this.aiState === 'chase' && Math.abs(this.vx) < 20) return 'block';
    if (!this.grounded) return this.vy < 0 ? 'jump' : 'fall';
    if (Math.abs(this.vx) > 25) return 'run';
    return 'idle';
  }

  get attackProgress() {
    if (this.aiState !== 'attack') return 0;
    return 1 - this.stateTimer / this.attackDur;
  }

  getHurtbox() {
    return {
      x: this.x - this.w * 0.5,
      y: this.y - this.h,
      w: this.w,
      h: this.h,
    };
  }

  getMeleeHitbox() {
    const reach = this.range + 10;
    const x = this.facing === 1 ? this.x : this.x - reach;
    return {
      x,
      y: this.y - this.h - 4,
      w: reach,
      h: this.h + 8,
    };
  }
}

class Projectile {
  constructor({ x, y, vx, vy, damage, color, radius = 6, fromPlayer = false, laser = false, orb = false }) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.damage = damage;
    this.color = color;
    this.radius = radius;
    this.fromPlayer = fromPlayer;
    this.laser = laser;
    this.orb = orb;
    this.life = 2.8;
    this.dead = false;
  }
}

class BreakableBarrier {
  constructor({
    x,
    y,
    w = 24,
    h = 150,
    hp = 35,
    material = 'glass',
    isExit = false,
    horizontal = false,
    indestructible = false,
    label = '',
  }) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.hp = hp;
    this.maxHp = hp;
    this.material = material; // glass, roof_window, wall, security, energy
    this.isExit = isExit;
    this.horizontal = horizontal;
    this.indestructible = indestructible;
    this.label = label;
    this.broken = false;
    this.flashTimer = 0;
  }
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

  Object.assign(UH, {
    resolveVerticalPlatforms,
    resolveHorizontalBarriers,
    Player,
    ENEMY_TEMPLATES,
    Enemy,
    Projectile,
    BreakableBarrier,
    rectsOverlap,
  });
})();
