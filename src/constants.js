(() => {
  const UH = (window.UH = window.UH || {});

  UH.CANVAS_W = 1280;
  UH.CANVAS_H = 720;

  UH.GRAVITY = 1950;
  UH.MAX_FALL_SPEED = 980;
  UH.FLOOR_Y = 610;

  UH.PLAYER_CFG = {
    width: 28,
    height: 76,
    speed: 370,
    accel: 3200,
    airAccel: 2200,
    friction: 2800,
    jumpVel: -700,
    coyoteTime: 0.11,
    jumpBuffer: 0.12,
    dashSpeed: 840,
    dashDuration: 0.17,
    dashCooldown: 0.72,
    maxHp: 100,
    maxLives: 3,
    maxShieldEnergy: 100,
    shieldRegenRate: 26,
    shieldDamageReduction: 3, // Shield stops 3 damage per hit
    parryWindow: 0.21,
    invulnOnHit: 0.55,
    swordRange: 84,
    swordHeight: 68,
    comboResetTime: 0.58,
  };

  UH.PALETTES = {
    present: {
      skyTop: '#162030',
      skyBottom: '#29384d',
      wallDark: '#1b2432',
      wallMid: '#243142',
      wallLight: '#33445a',
      floorTop: '#475569',
      floorBody: '#1e293b',
      platform: '#64748b',
      accent: '#f59e0b',
      accentSoft: 'rgba(245, 158, 11, 0.22)',
      glass: 'rgba(147, 197, 253, 0.35)',
      glassEdge: '#bae6fd',
      lightGlow: 'rgba(254, 243, 199, 0.16)',
    },
    future: {
      skyTop: '#070414',
      skyBottom: '#1c0b33',
      wallDark: '#0c0820',
      wallMid: '#150f33',
      wallLight: '#23194d',
      floorTop: '#00f0ff',
      floorBody: '#0d0924',
      platform: '#a855f7',
      accent: '#00f0ff',
      accentSoft: 'rgba(0, 240, 255, 0.22)',
      glass: 'rgba(255, 42, 133, 0.28)',
      glassEdge: '#ff66b2',
      lightGlow: 'rgba(0, 240, 255, 0.16)',
    },
  };
})();
