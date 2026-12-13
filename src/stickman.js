(() => {
  const UH = (window.UH = window.UH || {});

  /**
   * Procedural articulated stickman renderer with dynamic poses, weapons, shields, and style accents.
   */
  function drawStickman(ctx, opts) {
  const {
    x,
    y, // feet center
    facing = 1,
    scale = 1,
    color = '#f8fafc',
    accent = '#38bdf8',
    state = 'idle', // idle, run, jump, fall, attack, block, parry, dash, hurt, stunned, dead
    animTime = 0,
    attackProgress = 0, // 0..1
    combo = 0,
    weapon = 'sword', // sword, baton, knife, gun, cyberblade, lasergun, glaive
    hasShield = false,
    blocking = false,
    parryGlow = 0,
    flash = 0,
    headStyle = 'hero', // hero, guard, visor, boss
    alpha = 1,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  ctx.globalAlpha = alpha;

  // Ground shadow
  if (state !== 'dead') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Body proportions (feet near y=0, head near y=-64)
  let hipX = 0;
  let hipY = -30;
  let lean = 0;
  let bob = 0;

  // Limb angles / target offsets
  let legL = { kneeX: -6, kneeY: -15, footX: -8, footY: 0 };
  let legR = { kneeX: 6, kneeY: -15, footX: 8, footY: 0 };

  // Main weapon arm (front/right) & off-hand arm (shield/left)
  let armW = { elbowX: 12, elbowY: -42, handX: 22, handY: -38, swordAngle: -0.35 };
  let armS = { elbowX: -12, elbowY: -40, handX: -14, handY: -30 };

  if (state === 'idle') {
    bob = Math.sin(animTime * 4.5) * 1.8;
    hipY = -30 + bob;
    lean = 2;
    legL = { kneeX: -7, kneeY: -15, footX: -10, footY: 0 };
    legR = { kneeX: 9, kneeY: -15, footX: 11, footY: 0 };
    armW = {
      elbowX: 10,
      elbowY: -41 + bob,
      handX: 20,
      handY: -36 + bob * 1.2,
      swordAngle: -0.45 + Math.sin(animTime * 3) * 0.06,
    };
    armS = {
      elbowX: -11,
      elbowY: -42 + bob,
      handX: hasShield ? 10 : -15,
      handY: hasShield ? -36 + bob : -31 + bob,
    };
  } else if (state === 'run') {
    const cycle = animTime * 13;
    const s = Math.sin(cycle);
    const c = Math.cos(cycle);
    bob = Math.abs(s) * -4;
    hipY = -29 + bob;
    lean = 10;
    legL = {
      kneeX: s * 14 + 2,
      kneeY: -14 + Math.max(0, c) * -5,
      footX: s * 22 - 2,
      footY: Math.max(0, -c) * -8,
    };
    legR = {
      kneeX: -s * 14 + 2,
      kneeY: -14 + Math.max(0, -c) * -5,
      footX: -s * 22 - 2,
      footY: Math.max(0, c) * -8,
    };
    armW = {
      elbowX: -s * 10 + 8,
      elbowY: -40 + bob,
      handX: -s * 14 + 18,
      handY: -34 + bob,
      swordAngle: -2.25 + s * 0.2,
    };
    armS = {
      elbowX: s * 10 - 6,
      elbowY: -40 + bob,
      handX: hasShield ? 12 : s * 14 - 8,
      handY: hasShield ? -36 + bob : -32 + bob,
    };
  } else if (state === 'jump' || state === 'fall') {
    const rising = state === 'jump';
    lean = rising ? 6 : 3;
    hipY = -32;
    legL = { kneeX: -8, kneeY: -18, footX: -14, footY: rising ? -6 : -2 };
    legR = { kneeX: 12, kneeY: -20, footX: 6, footY: rising ? -9 : -3 };
    armW = {
      elbowX: 11,
      elbowY: -46,
      handX: 20,
      handY: rising ? -52 : -44,
      swordAngle: rising ? -0.9 : -0.2,
    };
    armS = {
      elbowX: -12,
      elbowY: -45,
      handX: hasShield ? 12 : -18,
      handY: hasShield ? -38 : -48,
    };
  } else if (state === 'dash') {
    lean = 18;
    hipY = -27;
    legL = { kneeX: -14, kneeY: -16, footX: -28, footY: -4 };
    legR = { kneeX: 8, kneeY: -14, footX: -4, footY: 0 };
    armW = { elbowX: 4, elbowY: -38, handX: -12, handY: -34, swordAngle: -2.9 };
    armS = { elbowX: 14, elbowY: -40, handX: 22, handY: -35 };
  } else if (state === 'attack') {
    const t = Math.min(1, Math.max(0, attackProgress));
    lean = 12 + Math.sin(t * Math.PI) * 7;
    hipY = -29;
    legL = { kneeX: -10, kneeY: -15, footX: -18, footY: 0 };
    legR = { kneeX: 14, kneeY: -14, footX: 20, footY: 0 };
    if (weapon === 'gun' || weapon === 'lasergun') {
      const recoil = Math.sin(t * Math.PI) * 5;
      armW = { elbowX: 12 - recoil, elbowY: -45, handX: 26 - recoil, handY: -45, swordAngle: 0 };
      armS = { elbowX: 6 - recoil, elbowY: -43, handX: 18 - recoil, handY: -44 };
    } else if (combo === 0) {
      // Overhead forward slash
      const swing = -2.2 + t * 3.1;
      armW = {
        elbowX: 10 + Math.cos(swing) * 10,
        elbowY: -46 + Math.sin(swing) * 8,
        handX: 16 + Math.cos(swing) * 18,
        handY: -44 + Math.sin(swing) * 16,
        swordAngle: swing,
      };
      armS = { elbowX: -10, elbowY: -40, handX: hasShield ? 8 : -16, handY: -34 };
    } else if (combo === 1) {
      // Upward rising slash
      const swing = 1.2 - t * 3.0;
      armW = {
        elbowX: 10 + Math.cos(swing) * 10,
        elbowY: -44 + Math.sin(swing) * 10,
        handX: 16 + Math.cos(swing) * 18,
        handY: -42 + Math.sin(swing) * 18,
        swordAngle: swing,
      };
      armS = { elbowX: -11, elbowY: -42, handX: hasShield ? 7 : -18, handY: -36 };
    } else {
      // Heavy lunge cleave
      const swing = -2.5 + t * 3.5;
      lean = 18;
      armW = {
        elbowX: 14 + Math.cos(swing) * 12,
        elbowY: -44 + Math.sin(swing) * 9,
        handX: 22 + Math.cos(swing) * 20,
        handY: -42 + Math.sin(swing) * 16,
        swordAngle: swing,
      };
      armS = { elbowX: -8, elbowY: -41, handX: hasShield ? 10 : -15, handY: -35 };
    }
  } else if (state === 'block' || state === 'parry') {
    lean = 4;
    hipY = -28;
    legL = { kneeX: -10, kneeY: -14, footX: -15, footY: 0 };
    legR = { kneeX: 10, kneeY: -14, footX: 14, footY: 0 };
    armW = { elbowX: -4, elbowY: -42, handX: -10, handY: -36, swordAngle: -2.4 };
    armS = { elbowX: 10, elbowY: -44, handX: 22, handY: -42 };
  } else if (state === 'hurt' || state === 'stunned') {
    lean = -10;
    hipY = -28;
    legL = { kneeX: -8, kneeY: -14, footX: -12, footY: 0 };
    legR = { kneeX: 6, kneeY: -14, footX: 10, footY: 0 };
    const wobble = state === 'stunned' ? Math.sin(animTime * 22) * 3 : 0;
    armW = { elbowX: -12 + wobble, elbowY: -44, handX: -20 + wobble, handY: -34, swordAngle: -2.6 };
    armS = { elbowX: 8 + wobble, elbowY: -42, handX: 14 + wobble, handY: -32 };
  } else if (state === 'dead') {
    // Collapsed stickman on floor
    ctx.strokeStyle = flash > 0 ? '#ffffff' : color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-28, -8, 8.5, 0, Math.PI * 2);
    ctx.moveTo(-19, -7);
    ctx.lineTo(10, -5);
    ctx.moveTo(-10, -7);
    ctx.lineTo(-2, -16);
    ctx.moveTo(10, -5);
    ctx.lineTo(28, -2);
    ctx.moveTo(10, -5);
    ctx.lineTo(22, -11);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const shoulderX = hipX + lean;
  const shoulderY = hipY - 24;
  const headX = shoulderX + lean * 0.25;
  const headY = shoulderY - 12;

  const strokeColor = flash > 0 ? '#ffffff' : color;

  // Draw back arm first (when not blocking)
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Legs
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(legL.kneeX, legL.kneeY);
  ctx.lineTo(legL.footX, legL.footY);
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(legR.kneeX, legR.kneeY);
  ctx.lineTo(legR.footX, legR.footY);
  ctx.stroke();

  // Torso
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(shoulderX, shoulderY);
  ctx.stroke();

  // Head
  ctx.fillStyle = strokeColor;
  ctx.beginPath();
  ctx.arc(headX, headY, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Head style details
  if (headStyle === 'hero') {
    // Flowing headband!
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(headX - 8, headY - 3);
    ctx.lineTo(headX + 8, headY - 3);
    ctx.stroke();

    // Headband tails fluttering behind
    const flutter = Math.sin(animTime * 11) * 4;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(headX - 8, headY - 3);
    ctx.quadraticCurveTo(headX - 18, headY - 5 + flutter, headX - 26, headY + 1 + flutter);
    ctx.moveTo(headX - 8, headY - 2);
    ctx.quadraticCurveTo(headX - 16, headY + 1 - flutter * 0.6, headX - 22, headY + 6 - flutter * 0.6);
    ctx.stroke();

    // Crisp eye slit
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(headX + 2, headY - 2, 5, 2.5);
  } else if (headStyle === 'guard') {
    // Helmet stripe / visor
    ctx.fillStyle = accent;
    ctx.fillRect(headX + 1, headY - 3, 7, 3.5);
  } else if (headStyle === 'visor') {
    // Glowing cyber visor
    ctx.save();
    ctx.fillStyle = accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 10;
    ctx.fillRect(headX, headY - 3.5, 9, 4);
    ctx.restore();
  } else if (headStyle === 'boss') {
    // Chrono-Warden horned crown + glowing core eye
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(headX - 6, headY - 8);
    ctx.lineTo(headX - 12, headY - 20);
    ctx.moveTo(headX + 6, headY - 8);
    ctx.lineTo(headX + 13, headY - 20);
    ctx.stroke();
    ctx.fillStyle = '#ff2a85';
    ctx.fillRect(headX - 1, headY - 4, 9.5, 4.5);
    ctx.restore();
  }

  // Weapon Arm + Weapon
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.lineTo(armW.elbowX, armW.elbowY);
  ctx.lineTo(armW.handX, armW.handY);
  ctx.stroke();

  drawWeapon(ctx, armW.handX, armW.handY, armW.swordAngle, weapon, accent);

  // Off-hand Arm + Shield
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.lineTo(armS.elbowX, armS.elbowY);
  ctx.lineTo(armS.handX, armS.handY);
  ctx.stroke();

  if (hasShield) {
    drawShield(ctx, armS.handX, armS.handY, blocking, parryGlow, accent);
  }

  // Stun stars indicator
  if (state === 'stunned') {
    ctx.save();
    ctx.fillStyle = '#facc15';
    for (let i = 0; i < 3; i++) {
      const a = animTime * 7 + (i * Math.PI * 2) / 3;
      const sx = headX + Math.cos(a) * 14;
      const sy = headY - 16 + Math.sin(a) * 4;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawWeapon(ctx, hx, hy, angle, weapon, accent) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle);

  if (weapon === 'sword') {
    // Hilt & crossguard
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(3, 0);
    ctx.stroke();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(3, -6);
    ctx.lineTo(3, 6);
    ctx.stroke();

    // Blade
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = accent;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(4, -3);
    ctx.lineTo(42, -1.6);
    ctx.lineTo(49, 0);
    ctx.lineTo(42, 2.2);
    ctx.lineTo(4, 3);
    ctx.closePath();
    ctx.fill();

    // Glowing blade spine
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(43, 0);
    ctx.stroke();
  } else if (weapon === 'baton') {
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(30, 0);
    ctx.stroke();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(30, 0);
    ctx.stroke();
  } else if (weapon === 'knife') {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(0, -2.5);
    ctx.lineTo(22, 0);
    ctx.lineTo(0, 2.5);
    ctx.closePath();
    ctx.fill();
  } else if (weapon === 'gun') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(-3, -4, 24, 6);
    ctx.fillRect(-2, 1, 6, 7);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(19, -3, 3, 4);
  } else if (weapon === 'cyberblade') {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(44, 0);
    ctx.stroke();
  } else if (weapon === 'lasergun') {
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(-4, -5, 28, 8);
    ctx.fillStyle = '#ff2a85';
    ctx.shadowColor = '#ff2a85';
    ctx.shadowBlur = 10;
    ctx.fillRect(6, -3, 18, 3);
  } else if (weapon === 'glaive') {
    // Double-ended Chrono-Warden plasma glaive
    ctx.strokeStyle = '#312e81';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-36, 0);
    ctx.lineTo(44, 0);
    ctx.stroke();

    ctx.fillStyle = '#ff2a85';
    ctx.shadowColor = '#ff2a85';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(32, -5);
    ctx.lineTo(66, 0);
    ctx.lineTo(32, 7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#00f0ff';
    ctx.shadowColor = '#00f0ff';
    ctx.beginPath();
    ctx.moveTo(-28, -4);
    ctx.lineTo(-48, 0);
    ctx.lineTo(-28, 4);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawShield(ctx, hx, hy, blocking, parryGlow, accent) {
  ctx.save();
  ctx.translate(hx + (blocking ? 8 : 3), hy);

  const h = blocking ? 48 : 32;
  const w = blocking ? 12 : 9;

  // Energy aura when blocking or parrying
  if (blocking || parryGlow > 0) {
    ctx.save();
    const glowColor = parryGlow > 0 ? '#facc15' : '#38bdf8';
    ctx.strokeStyle = glowColor;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = parryGlow > 0 ? 22 : 14;
    ctx.lineWidth = parryGlow > 0 ? 5 : 3;
    ctx.beginPath();
    ctx.arc(4, 0, h * 0.62, -1.05, 1.05);
    ctx.stroke();
    ctx.restore();
  }

  // Tactical Aegis Shield body
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = parryGlow > 0 ? '#fde047' : '#38bdf8';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, -h * 0.48);
  ctx.lineTo(w * 0.5, -h * 0.36);
  ctx.lineTo(w * 0.7, 0);
  ctx.lineTo(w * 0.5, h * 0.36);
  ctx.lineTo(-w * 0.5, h * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Center core bar
  ctx.fillStyle = accent;
  ctx.fillRect(-1.5, -h * 0.22, 3, h * 0.44);

  ctx.restore();
}

  UH.drawStickman = drawStickman;
})();
