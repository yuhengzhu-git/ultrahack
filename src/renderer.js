(() => {
  const UH = (window.UH = window.UH || {});
  const { CANVAS_W, CANVAS_H, FLOOR_Y, PALETTES, drawStickman } = UH;

  class SceneRenderer {
  constructor() {
    this.rain = Array.from({ length: 70 }, () => ({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      len: 12 + Math.random() * 18,
      speed: 520 + Math.random() * 320,
    }));
  }

  draw(ctx, game) {
    const level = game.level;
    const era = level.era;
    const pal = PALETTES[era];
    const camX = game.camera.x + game.camera.shakeX;
    const camY = game.camera.shakeY;

    ctx.save();

    // 1. Background & Parallax
    if (era === 'present') {
      this._drawPresentBackground(ctx, level, camX, game.time, pal);
    } else {
      this._drawFutureBackground(ctx, level, camX, game.time, pal);
    }

    // 2. World Space
    ctx.save();
    ctx.translate(-camX, -camY);

    // World-space interior shell below tall building roof (Room 6)
    if (level.roofFloorY) {
      this._drawRoofInteriorShell(ctx, level, game.barriers, game.time);
    }

    // Room props behind gameplay
    this._drawProps(ctx, level, game.time, era);

    // Platforms & Floor
    this._drawPlatforms(ctx, level, era, pal, game.time);

    // Weird Machine / Return Portal
    if (level.machine) {
      this._drawMachine(ctx, level.machine, game);
    }

    // Pickups (Shield pedestal, Medkits, Machine Pieces)
    this._drawPickups(ctx, game.pickups, game.time);

    // Breakable Barriers & Exit Door
    this._drawBarriers(
      ctx,
      game.barriers,
      !game.roomExitLocked,
      game.hasUnclaimedShield,
      game.hasUnclaimedPiece,
      game.time
    );

    // Enemies
    for (const enemy of game.enemies) {
      this._drawEnemy(ctx, enemy, game.time);
    }

    // Player
    this._drawPlayer(ctx, game.player, era);

    // Projectiles
    this._drawProjectiles(ctx, game.projectiles);

    // Particles, Slashes, Rings, Floating Text
    game.particles.draw(ctx);

    ctx.restore();

    // 3. Era Rain overlay (Future)
    if (era === 'future') {
      this._drawFutureRain(ctx, game.dt);
    }

    // 4. Hit flash / Vignette
    this._drawVignette(ctx, era, game.player);

    // 5. Warp Cutscene or Room Fade
    if (game.warpState.active) {
      this._drawWarpCutscene(ctx, game.warpState);
    } else if (game.fadeAlpha > 0.01) {
      ctx.fillStyle = `rgba(4, 6, 12, ${game.fadeAlpha})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    ctx.restore();
  }

  _drawPresentBackground(ctx, level, camX, time, pal) {
    // Interior wall gradient
    const wallGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    wallGrad.addColorStop(0, '#131b26');
    wallGrad.addColorStop(0.65, '#1e2a3a');
    wallGrad.addColorStop(1, '#111827');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Repeating architectural columns (parallax 0.65)
    const colSpacing = 280;
    const offset = -(camX * 0.65) % colSpacing;
    ctx.fillStyle = '#17212e';
    for (let x = offset - colSpacing; x < CANVAS_W + colSpacing; x += colSpacing) {
      ctx.fillRect(x, 0, 44, FLOOR_Y);
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fillRect(x + 44, 0, 4, FLOOR_Y);
      ctx.fillStyle = '#17212e';
    }

    // Horizontal safety stripe along lower wall
    ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
    ctx.fillRect(0, FLOOR_Y - 42, CANVAS_W, 10);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.09)';
    ctx.fillRect(0, FLOOR_Y - 120, CANVAS_W, 2);

    // Ceiling fixtures + volumetric light cones
    const lightSpacing = 340;
    const lOff = -(camX * 0.85) % lightSpacing;
    for (let x = lOff - lightSpacing; x < CANVAS_W + lightSpacing; x += lightSpacing) {
      const flicker = Math.sin(time * 9 + x) > 0.96 ? 0.6 : 1;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x - 42, 0, 84, 16);
      ctx.fillStyle = `rgba(254, 249, 195, ${0.85 * flicker})`;
      ctx.fillRect(x - 34, 14, 68, 5);

      const cone = ctx.createLinearGradient(x, 18, x, 420);
      cone.addColorStop(0, `rgba(254, 243, 199, ${0.15 * flicker})`);
      cone.addColorStop(1, 'rgba(254, 243, 199, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(x - 36, 18);
      ctx.lineTo(x + 36, 18);
      ctx.lineTo(x + 150, 420);
      ctx.lineTo(x - 150, 420);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawFutureBackground(ctx, level, camX, time, pal) {
    // Deep cyber sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    sky.addColorStop(0, pal.skyTop);
    sky.addColorStop(0.58, '#170a2e');
    sky.addColorStop(1, '#260b3d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Synthwave horizon moon/sun halo
    const sunX = CANVAS_W * 0.65 - camX * 0.04;
    const sunGrad = ctx.createRadialGradient(sunX, 260, 12, sunX, 260, 210);
    sunGrad.addColorStop(0, 'rgba(255, 42, 133, 0.35)');
    sunGrad.addColorStop(0.5, 'rgba(124, 58, 237, 0.16)');
    sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Distant megastructures (parallax 0.2)
    const bldgW = 140;
    const offFar = -(camX * 0.2) % (bldgW * 4);
    for (let i = -2; i < 14; i++) {
      const bx = offFar + i * bldgW;
      const bh = 220 + ((i * 73) & 127) + (i % 3) * 55;
      ctx.fillStyle = '#0d0721';
      ctx.fillRect(bx, FLOOR_Y - bh, bldgW - 14, bh);

      // Neon spire trim
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 240, 255, 0.35)' : 'rgba(255, 42, 133, 0.35)';
      ctx.fillRect(bx, FLOOR_Y - bh, bldgW - 14, 3);

      // Tiny lit windows
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 240, 255, 0.16)' : 'rgba(255, 102, 178, 0.16)';
      for (let wy = FLOOR_Y - bh + 18; wy < FLOOR_Y - 30; wy += 24) {
        ctx.fillRect(bx + 14, wy, bldgW - 42, 4);
      }
    }

    // Midground cyber towers (parallax 0.45)
    const midOff = -(camX * 0.45) % 420;
    for (let x = midOff - 420; x < CANVAS_W + 420; x += 420) {
      ctx.fillStyle = '#120b2c';
      ctx.fillRect(x, 120, 96, FLOOR_Y - 120);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 120, 96, FLOOR_Y - 120);

      // Vertical data pulse line
      const py = ((time * 160 + x) % (FLOOR_Y - 140)) + 130;
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(x + 46, py, 3, 36);
    }

    // Flying traffic streaks
    for (let i = 0; i < 6; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const fx = ((time * (180 + i * 45) * dir + i * 260) % (CANVAS_W + 300) + (CANVAS_W + 300)) % (CANVAS_W + 300) - 150;
      const fy = 120 + i * 52;
      ctx.fillStyle = dir === 1 ? 'rgba(0, 240, 255, 0.65)' : 'rgba(255, 42, 133, 0.65)';
      ctx.fillRect(fx, fy, 42, 2.5);
    }

    // Perspective cyber grid along lower wall
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.16)';
    ctx.lineWidth = 1;
    for (let y = FLOOR_Y - 120; y < FLOOR_Y; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_W, y);
      ctx.stroke();
    }
  }

  _drawFutureRain(ctx, dt) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.2)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const r of this.rain) {
      r.y += r.speed * dt;
      r.x -= r.speed * 0.16 * dt;
      if (r.y > CANVAS_H) {
        r.y = -20;
        r.x = Math.random() * (CANVAS_W + 160);
      }
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.len * 0.16, r.y + r.len);
    }
    ctx.stroke();
    ctx.restore();
  }

  _drawRoofInteriorShell(ctx, level, barriers, time) {
    const ry = level.roofFloorY;
    ctx.save();

    // Rooftop safety railing along open skyscraper roof (left of roof edge)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, ry - 26);
    ctx.lineTo(1090, ry - 26);
    ctx.moveTo(20, ry - 14);
    ctx.lineTo(1090, ry - 14);
    for (let rx = 40; rx <= 1080; rx += 65) {
      ctx.moveTo(rx, ry - 28);
      ctx.lineTo(rx, ry);
    }
    ctx.stroke();

    // Building interior wall backdrop below the roof slab
    const wallG = ctx.createLinearGradient(0, ry + 20, 0, FLOOR_Y);
    wallG.addColorStop(0, '#0a071d');
    wallG.addColorStop(0.5, '#130c2e');
    wallG.addColorStop(1, '#0b0820');
    ctx.fillStyle = wallG;
    ctx.fillRect(0, ry + 20, level.width, FLOOR_Y - (ry + 20));

    // Interior structural columns & neon accent strips
    for (let cx = 80; cx < level.width; cx += 260) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(cx, ry + 24, 34, FLOOR_Y - (ry + 24));
      ctx.fillStyle = 'rgba(0, 240, 255, 0.16)';
      ctx.fillRect(cx + 15, ry + 24, 3, FLOOR_Y - (ry + 24));
    }

    // Skylight shaft beam streaming down from the roof window into the building
    const win = barriers.find((b) => b.material === 'roof_window');
    if (win) {
      const beam = ctx.createLinearGradient(0, ry + 18, 0, FLOOR_Y);
      beam.addColorStop(0, win.broken ? 'rgba(0, 240, 255, 0.28)' : 'rgba(125, 211, 252, 0.18)');
      beam.addColorStop(1, 'rgba(0, 240, 255, 0.02)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(win.x, ry + 18);
      ctx.lineTo(win.x + win.w, ry + 18);
      ctx.lineTo(win.x + win.w + 70, FLOOR_Y);
      ctx.lineTo(win.x - 70, FLOOR_Y);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle ascending lift arrows on the right side of the interior
    const pulse = 0.25 + Math.sin(time * 4) * 0.12;
    ctx.fillStyle = `rgba(0, 240, 255, ${pulse})`;
    ctx.font = "900 22px 'JetBrains Mono', monospace";
    ctx.textAlign = 'center';
    for (let ay = FLOOR_Y - 50; ay > ry + 60; ay -= 64) {
      ctx.fillText('▲', 1840, ay);
    }

    ctx.restore();
  }

  _drawProps(ctx, level, time, era) {
    for (const prop of level.props || []) {
      if (prop.kind === 'window') {
        // City skyline seen through office window
        ctx.save();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
        const skyG = ctx.createLinearGradient(0, prop.y, 0, prop.y + prop.h);
        skyG.addColorStop(0, '#1e293b');
        skyG.addColorStop(1, '#334155');
        ctx.fillStyle = skyG;
        ctx.fillRect(prop.x + 6, prop.y + 6, prop.w - 12, prop.h - 12);

        // Distant silhouette towers inside window
        ctx.fillStyle = '#0f172a';
        for (let bx = prop.x + 14; bx < prop.x + prop.w - 30; bx += 42) {
          const bh = 60 + ((bx * 17) % 85);
          ctx.fillRect(bx, prop.y + prop.h - 6 - bh, 32, bh);
          ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
          ctx.fillRect(bx + 6, prop.y + prop.h - bh + 8, 6, 4);
          ctx.fillRect(bx + 18, prop.y + prop.h - bh + 22, 6, 4);
          ctx.fillStyle = '#0f172a';
        }

        // Window mullions & glass sheen
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 4;
        ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
        ctx.beginPath();
        ctx.moveTo(prop.x + prop.w * 0.5, prop.y);
        ctx.lineTo(prop.x + prop.w * 0.5, prop.y + prop.h);
        ctx.stroke();
        ctx.restore();
      } else if (prop.kind === 'sign') {
        ctx.save();
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.font = "700 13px 'JetBrains Mono', monospace";
        const tw = ctx.measureText(prop.text).width + 24;
        ctx.fillRect(prop.x, prop.y, tw, 30);
        ctx.strokeRect(prop.x, prop.y, tw, 30);
        ctx.fillStyle = '#fde68a';
        ctx.fillText(prop.text, prop.x + 12, prop.y + 20);
        ctx.restore();
      } else if (prop.kind === 'holosign') {
        ctx.save();
        const pulse = 0.78 + Math.sin(time * 5 + prop.x) * 0.18;
        ctx.globalAlpha = pulse;
        ctx.font = "800 14px 'JetBrains Mono', monospace";
        const tw = ctx.measureText(prop.text).width + 26;
        ctx.fillStyle = 'rgba(0, 240, 255, 0.1)';
        ctx.strokeStyle = '#00f0ff';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 12;
        ctx.lineWidth = 1.8;
        ctx.fillRect(prop.x, prop.y, tw, 32);
        ctx.strokeRect(prop.x, prop.y, tw, 32);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillText(prop.text, prop.x + 13, prop.y + 21);
        ctx.restore();
      } else if (prop.kind === 'camera') {
        ctx.save();
        ctx.fillStyle = '#334155';
        ctx.fillRect(prop.x, prop.y, 12, 8);
        ctx.fillStyle = '#475569';
        ctx.fillRect(prop.x + 8, prop.y + 4, 24, 12);
        if (Math.floor(time * 2.5) % 2 === 0) {
          ctx.fillStyle = '#ef4444';
          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(prop.x + 30, prop.y + 10, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (prop.kind === 'antenna') {
        ctx.save();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(prop.x, prop.y);
        ctx.lineTo(prop.x, prop.y - 135);
        ctx.moveTo(prop.x - 16, prop.y - 72);
        ctx.lineTo(prop.x + 16, prop.y - 72);
        ctx.moveTo(prop.x - 10, prop.y - 104);
        ctx.lineTo(prop.x + 10, prop.y - 104);
        ctx.stroke();

        // Blinking rooftop aircraft beacon
        if (Math.floor(time * 2.2) % 2 === 0) {
          ctx.fillStyle = '#ff2a85';
          ctx.shadowColor = '#ff2a85';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(prop.x, prop.y - 138, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (prop.kind === 'rack') {
        ctx.save();
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.fillRect(prop.x - 24, prop.y - 110, 48, 110);
        ctx.strokeRect(prop.x - 24, prop.y - 110, 48, 110);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(prop.x - 14, prop.y - 88 + i * 28);
          ctx.lineTo(prop.x + 14, prop.y - 88 + i * 28);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  _drawPlatforms(ctx, level, era, pal, time) {
    for (const p of level.platforms) {
      if (!p.oneWay) {
        if (p.style === 'roof') {
          // Armored skyscraper rooftop concrete & steel deck
          ctx.fillStyle = '#14182b';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.fillStyle = '#334155';
          ctx.fillRect(p.x, p.y, p.w, 6);
          ctx.save();
          ctx.shadowColor = '#00f0ff';
          ctx.shadowBlur = 10;
          ctx.fillStyle = '#00f0ff';
          ctx.fillRect(p.x, p.y, p.w, 2.5);
          ctx.restore();
          ctx.fillStyle = 'rgba(255, 42, 133, 0.35)';
          ctx.fillRect(p.x, p.y + p.h - 4, p.w, 4);
          continue;
        }
        // Main ground floor
        ctx.fillStyle = pal.floorBody;
        ctx.fillRect(p.x, p.y, p.w, p.h);

        // Top deck trim
        ctx.fillStyle = pal.floorTop;
        ctx.fillRect(p.x, p.y, p.w, 6);

        if (era === 'future') {
          ctx.save();
          ctx.shadowColor = '#00f0ff';
          ctx.shadowBlur = 12;
          ctx.fillStyle = '#00f0ff';
          ctx.fillRect(p.x, p.y, p.w, 3);
          ctx.restore();
        }

        // Floor panel seams
        ctx.strokeStyle = era === 'future' ? 'rgba(0, 240, 255, 0.16)' : 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        for (let sx = 0; sx < p.w; sx += 120) {
          ctx.beginPath();
          ctx.moveTo(p.x + sx, p.y + 6);
          ctx.lineTo(p.x + sx, p.y + p.h);
          ctx.stroke();
        }
      } else {
        // Elevated platform (desk, catwalk, or future hard-light deck)
        ctx.save();
        if (p.style === 'holo') {
          ctx.fillStyle = 'rgba(0, 240, 255, 0.18)';
          ctx.strokeStyle = '#00f0ff';
          ctx.shadowColor = '#00f0ff';
          ctx.shadowBlur = 10;
          ctx.lineWidth = 2;
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.strokeRect(p.x, p.y, p.w, p.h);
          // Emitter nodes
          ctx.fillStyle = '#ff2a85';
          ctx.fillRect(p.x + 8, p.y + p.h, 14, 4);
          ctx.fillRect(p.x + p.w - 22, p.y + p.h, 14, 4);
        } else if (p.style === 'desk') {
          ctx.fillStyle = '#475569';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(p.x, p.y, p.w, 4);
          // Support legs down to floor
          ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
          ctx.fillRect(p.x + 12, p.y + p.h, 8, FLOOR_Y - (p.y + p.h));
          ctx.fillRect(p.x + p.w - 20, p.y + p.h, 8, FLOOR_Y - (p.y + p.h));
        } else {
          // Steel catwalk
          ctx.fillStyle = '#334155';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(p.x, p.y, p.w, 3);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.lineWidth = 1.5;
          for (let gx = p.x + 12; gx < p.x + p.w - 8; gx += 20) {
            ctx.beginPath();
            ctx.moveTo(gx, p.y + 3);
            ctx.lineTo(gx + 10, p.y + p.h);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }
  }

  _drawBarriers(ctx, barriers, roomCleared, needsShield, needsPiece, time) {
    for (const b of barriers) {
      if (b.broken) {
        if (b.material === 'roof_window') {
          // Glowing drop indicator through shattered skylight shaft
          ctx.save();
          const bob = Math.sin(time * 6) * 5;
          ctx.font = "900 13px 'JetBrains Mono', monospace";
          ctx.textAlign = 'center';
          ctx.fillStyle = '#38bdf8';
          ctx.shadowColor = '#00f0ff';
          ctx.shadowBlur = 10;
          ctx.fillText('▼ JUMP DOWN ▼', b.x + b.w * 0.5, b.y + 34 + bob);
          ctx.restore();
        } else if (b.isExit) {
          // Open glowing doorway chevron inviting player through
          ctx.save();
          const pulse = 0.5 + Math.sin(time * 7) * 0.4;
          ctx.fillStyle = `rgba(34, 197, 94, ${0.15 + pulse * 0.15})`;
          ctx.fillRect(b.x - 10, b.y, b.w + 45, b.h);
          ctx.font = "800 13px 'JetBrains Mono', monospace";
          ctx.textAlign = 'center';
          ctx.fillStyle = '#4ade80';
          ctx.fillText('NEXT ->', b.x + 14, b.y - 12);
          ctx.restore();
        }
        continue;
      }

      ctx.save();
      const lockedExit = b.isExit && !roomCleared;
      const flash = b.flashTimer > 0;

      if (b.material === 'roof_window') {
        // Horizontal breakable skylight window in the skyscraper roof!
        ctx.fillStyle = flash ? 'rgba(255,255,255,0.85)' : 'rgba(56, 189, 248, 0.32)';
        ctx.strokeStyle = '#7dd3fc';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 2.5;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeRect(b.x, b.y, b.w, b.h);

        // Skylight frame panes & specular diagonal glint
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let wx = b.x + 55; wx < b.x + b.w - 10; wx += 55) {
          ctx.moveTo(wx, b.y);
          ctx.lineTo(wx, b.y + b.h);
        }
        ctx.moveTo(b.x + 18, b.y + b.h - 3);
        ctx.lineTo(b.x + 48, b.y + 3);
        ctx.moveTo(b.x + 110, b.y + b.h - 3);
        ctx.lineTo(b.x + 144, b.y + 3);
        ctx.stroke();
      } else if (b.material === 'wall') {
        // Armored rooftop edge parapet
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2.5;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.45)';
        for (let wy = b.y + 24; wy < b.y + b.h - 20; wy += 36) {
          ctx.fillRect(b.x + 5, wy, b.w - 10, 12);
        }
      } else if (b.material === 'glass') {
        ctx.fillStyle = flash ? 'rgba(255,255,255,0.75)' : 'rgba(147, 197, 253, 0.28)';
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 2.5;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeRect(b.x, b.y, b.w, b.h);

        // Diagonal specular highlight
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.x + 4, b.y + 20);
        ctx.lineTo(b.x + b.w - 4, b.y + 52);
        ctx.moveTo(b.x + 4, b.y + 88);
        ctx.lineTo(b.x + b.w - 4, b.y + 124);
        ctx.stroke();
      } else if (b.material === 'energy') {
        const col = lockedExit ? '#ef4444' : '#ff2a85';
        ctx.fillStyle = flash ? 'rgba(255,255,255,0.85)' : lockedExit ? 'rgba(239,68,68,0.22)' : 'rgba(255,42,133,0.25)';
        ctx.strokeStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 14;
        ctx.lineWidth = 2.5;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeRect(b.x, b.y, b.w, b.h);

        // Horizontal laser bars
        ctx.beginPath();
        for (let ly = b.y + 18; ly < b.y + b.h; ly += 22) {
          ctx.moveTo(b.x, ly);
          ctx.lineTo(b.x + b.w, ly);
        }
        ctx.stroke();
      } else {
        // Security door
        ctx.fillStyle = flash ? '#ffffff' : '#334155';
        ctx.strokeStyle = lockedExit ? '#ef4444' : '#4ade80';
        ctx.lineWidth = 3;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeRect(b.x, b.y, b.w, b.h);

        // Warning stripes
        ctx.fillStyle = lockedExit ? '#ef4444' : '#22c55e';
        ctx.fillRect(b.x + 6, b.y + 20, b.w - 12, 14);
        ctx.fillRect(b.x + 6, b.y + b.h - 34, b.w - 12, 14);
      }

      // Cracks when damaged
      if (b.hp < b.maxHp) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.x + 4, b.y + b.h * 0.35);
        ctx.lineTo(b.x + b.w * 0.7, b.y + b.h * 0.5);
        ctx.lineTo(b.x + 3, b.y + b.h * 0.68);
        ctx.stroke();
      }

      // Label above barrier
      const labelText = lockedExit
        ? needsShield
          ? 'CLAIM SHIELD FIRST'
          : needsPiece
            ? 'FIND MACHINE PIECE FIRST'
            : 'CLEAR HOSTILES'
        : b.isExit
          ? `SLASH -> ${b.label}`
          : b.label;
      if (labelText) {
        ctx.font = "800 11px 'JetBrains Mono', monospace";
        ctx.textAlign = 'center';
        ctx.fillStyle = lockedExit
          ? '#f87171'
          : b.material === 'roof_window'
            ? '#fde047'
            : b.isExit
              ? '#4ade80'
              : '#bae6fd';
        ctx.fillText(labelText, b.x + b.w * 0.5, b.y - 10);
      }

      ctx.restore();
    }
  }

  _drawPickups(ctx, pickups, time) {
    for (const item of pickups) {
      if (item.collected) continue;
      const bob = Math.sin(time * 4.2 + item.x) * 6;

      ctx.save();
      if (item.kind === 'shield') {
        // Armory Pedestal
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.fillRect(item.x - 32, item.y - 24, 64, 24);
        ctx.strokeRect(item.x - 32, item.y - 24, 64, 24);

        // Glowing light column
        const beam = ctx.createLinearGradient(0, item.y - 160, 0, item.y - 24);
        beam.addColorStop(0, 'rgba(56, 189, 248, 0)');
        beam.addColorStop(1, 'rgba(56, 189, 248, 0.25)');
        ctx.fillStyle = beam;
        ctx.fillRect(item.x - 28, item.y - 160, 56, 136);

        // Levitating Aegis Shield icon
        ctx.translate(item.x, item.y - 68 + bob);
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 18;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.lineTo(18, -14);
        ctx.lineTo(15, 10);
        ctx.lineTo(0, 24);
        ctx.lineTo(-15, 10);
        ctx.lineTo(-18, -14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-3, -12, 6, 24);
        ctx.fillRect(-9, -3, 18, 6);

        ctx.shadowBlur = 0;
        ctx.font = "800 12px 'JetBrains Mono', monospace";
        ctx.textAlign = 'center';
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText('AEGIS SHIELD [WALK / E]', 0, -38);
      } else if (item.kind === 'piece') {
        // Glowing Machine Piece (Chrono Coil / Flux Core / Time Prism)
        const beam = ctx.createLinearGradient(0, item.y - 130, 0, item.y);
        beam.addColorStop(0, 'rgba(250, 204, 21, 0)');
        beam.addColorStop(1, 'rgba(250, 204, 21, 0.28)');
        ctx.fillStyle = beam;
        ctx.fillRect(item.x - 24, item.y - 130, 48, 130);

        ctx.translate(item.x, item.y - 44 + bob);

        // Orbiting chrono ring
        ctx.save();
        ctx.rotate(time * 2.6);
        ctx.strokeStyle = '#c084fc';
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Faceted golden-cyan machine part core
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 18;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(15, -7);
        ctx.lineTo(15, 7);
        ctx.lineTo(0, 18);
        ctx.lineTo(-15, 7);
        ctx.lineTo(-15, -7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#00f0ff';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.font = "800 11px 'JetBrains Mono', monospace";
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText(`MACHINE PIECE: ${item.pieceName}`, 0, -28);
      } else if (item.kind === 'life') {
        // Glowing Life Replenisher (+1 LIFE heart crystal)
        const beam = ctx.createLinearGradient(0, item.y - 110, 0, item.y);
        beam.addColorStop(0, 'rgba(244, 63, 94, 0)');
        beam.addColorStop(1, 'rgba(244, 63, 94, 0.28)');
        ctx.fillStyle = beam;
        ctx.fillRect(item.x - 20, item.y - 110, 40, 110);

        const pulse = 1 + Math.sin(time * 5.5 + item.x) * 0.08;
        ctx.translate(item.x, item.y - 36 + bob * 0.7);
        ctx.scale(pulse, pulse);
        ctx.shadowColor = '#fb7185';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#f43f5e';
        ctx.strokeStyle = '#fecdd3';
        ctx.lineWidth = 2;

        // Crisp heart silhouette
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.bezierCurveTo(-18, 0, -18, -15, -7, -15);
        ctx.bezierCurveTo(-2, -15, 0, -10, 0, -8);
        ctx.bezierCurveTo(0, -10, 2, -15, 7, -15);
        ctx.bezierCurveTo(18, -15, 18, 0, 0, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.font = "800 11px 'JetBrains Mono', monospace";
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fda4af';
        ctx.fillText('+1 LIFE', 0, -24);
      } else if (item.kind === 'medkit') {
        ctx.translate(item.x, item.y - 26 + bob * 0.6);
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.fillRect(-13, -10, 26, 20);
        ctx.strokeRect(-13, -10, 26, 20);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(-3, -7, 6, 14);
        ctx.fillRect(-7, -3, 14, 6);
      }
      ctx.restore();
    }
  }

  _drawMachine(ctx, machine, game) {
    const time = game.time;
    const active = game.aliveEnemyCount === 0;
    const isReturn = machine.kind === 'return';

    ctx.save();
    ctx.translate(machine.x, machine.y);

    // Base platform
    ctx.fillStyle = '#141824';
    ctx.strokeStyle = isReturn ? (active ? '#00f0ff' : '#ef4444') : '#a855f7';
    ctx.lineWidth = 3;
    ctx.fillRect(-72, -22, 144, 22);
    ctx.strokeRect(-72, -22, 144, 22);

    // Outer arcane/sci-fi pylon frame
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(-62, -168, 16, 146);
    ctx.fillRect(46, -168, 16, 146);
    ctx.fillRect(-62, -182, 124, 16);

    // Core vortex / weird spinning rings
    const cx = 0;
    const cy = -102;
    const primaryCol = isReturn ? (active ? '#00f0ff' : '#ef4444') : '#c084fc';
    const secondaryCol = isReturn ? (active ? '#facc15' : '#7f1d1d') : '#38bdf8';

    // Energy glow backdrop
    const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 78);
    glow.addColorStop(0, active ? (isReturn ? 'rgba(0, 240, 255, 0.85)' : 'rgba(192, 132, 252, 0.85)') : 'rgba(239, 68, 68, 0.35)');
    glow.addColorStop(0.5, active ? 'rgba(56, 189, 248, 0.25)' : 'rgba(127, 29, 29, 0.12)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 78, 0, Math.PI * 2);
    ctx.fill();

    // Spinning gyroscopic rings
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = primaryCol;
    ctx.shadowBlur = 16;

    ctx.save();
    ctx.rotate(time * (active ? 2.4 : 0.6));
    ctx.strokeStyle = primaryCol;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 50, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-time * (active ? 3.1 : 0.8) + 1.1);
    ctx.strokeStyle = secondaryCol;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 44, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(time * (active ? 1.8 : 0.4) + 2.1);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 30, 0, 0, Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();

    // Inner anomaly core
    ctx.fillStyle = active ? '#ffffff' : '#f87171';
    ctx.beginPath();
    ctx.arc(0, 0, 12 + Math.sin(time * 8) * 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Floating status / interaction label
    ctx.font = "800 13px 'JetBrains Mono', monospace";
    ctx.textAlign = 'center';
    if (!active) {
      ctx.fillStyle = '#f87171';
      ctx.fillText(isReturn ? 'DEFEAT CHRONO-WARDEN TO UNLOCK' : 'CLEAR GUARDS TO APPROACH', 0, -198);
    } else {
      const bounce = Math.sin(time * 6) * 4;
      ctx.fillStyle = isReturn ? '#fde047' : '#e9d5ff';
      ctx.shadowColor = primaryCol;
      ctx.shadowBlur = 10;
      ctx.fillText(machine.label, 0, -200 + bounce);
    }

    ctx.restore();
  }

  _drawPlayer(ctx, player, era) {
    const blink = player.invulnTimer > 0 && Math.floor(player.invulnTimer * 20) % 2 === 0;
    const accent = era === 'future' ? '#00f0ff' : '#f59e0b';

    drawStickman(ctx, {
      x: player.x,
      y: player.y,
      facing: player.facing,
      scale: 1,
      color: '#ffffff',
      accent,
      state: player.state,
      animTime: player.animTime,
      attackProgress: player.attackProgress,
      combo: player.combo,
      weapon: 'sword',
      hasShield: player.hasShield,
      blocking: player.blocking,
      parryGlow: player.parryGlowTimer > 0 || player.isParrying() ? 1 : 0,
      flash: player.flashTimer,
      headStyle: 'hero',
      alpha: blink ? 0.55 : 1,
    });
  }

  _drawEnemy(ctx, enemy, time) {
    if (enemy.aiState === 'dead' && enemy.deadTimer <= 0) return;
    const alpha = enemy.aiState === 'dead' ? Math.min(1, enemy.deadTimer / 0.6) : 1;

    drawStickman(ctx, {
      x: enemy.x,
      y: enemy.y,
      facing: enemy.facing,
      scale: enemy.scale,
      color: enemy.color,
      accent: enemy.accent,
      state: enemy.renderState,
      animTime: enemy.animTime,
      attackProgress: enemy.attackProgress,
      combo: enemy.bossAttackKind === 'slam' ? 2 : 0,
      weapon: enemy.weapon,
      hasShield: enemy.hasShield,
      blocking: enemy.hasShield && enemy.aiState === 'chase',
      parryGlow: 0,
      flash: enemy.flashTimer,
      headStyle: enemy.headStyle,
      alpha,
    });

    // Clear telegraph warning glint during windup so player can parry!
    if (enemy.aiState === 'windup') {
      ctx.save();
      const pulse = 1 + Math.sin(time * 40) * 0.25;
      const gx = enemy.x + enemy.facing * 20 * enemy.scale;
      const gy = enemy.y - enemy.h - 14;
      ctx.fillStyle = enemy.isBoss ? '#ff2a85' : '#facc15';
      ctx.shadowColor = enemy.isBoss ? '#ff2a85' : '#facc15';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(gx, gy, 6 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "900 14px 'JetBrains Mono', monospace";
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('!', gx, gy + 5);
      ctx.restore();
    }

    // Floating HP bar for injured regular enemies
    if (!enemy.isBoss && enemy.aiState !== 'dead' && enemy.hp < enemy.maxHp) {
      const bw = 42;
      const bx = enemy.x - bw * 0.5;
      const by = enemy.y - enemy.h - 22;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(bx, by, bw, 5);
      ctx.fillStyle = enemy.accent;
      ctx.fillRect(bx, by, bw * Math.max(0, enemy.hp / enemy.maxHp), 5);
    }
  }

  _drawProjectiles(ctx, projectiles) {
    for (const p of projectiles) {
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 14;

      if (p.orb) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.laser) {
        const angle = Math.atan2(p.vy, p.vx);
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.fillRect(-16, -2.5, 32, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-12, -1, 24, 2);
      } else {
        const angle = Math.atan2(p.vy, p.vx);
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.fillRect(-9, -2.5, 18, 5);
      }
      ctx.restore();
    }
  }

  _drawVignette(ctx, era, player) {
    const grad = ctx.createRadialGradient(
      CANVAS_W * 0.5,
      CANVAS_H * 0.5,
      CANVAS_W * 0.35,
      CANVAS_W * 0.5,
      CANVAS_H * 0.5,
      CANVAS_W * 0.72
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, era === 'future' ? 'rgba(6, 2, 18, 0.55)' : 'rgba(5, 8, 14, 0.48)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Low HP red pulse
    if (player && !player.dead && player.hp <= 30) {
      const pulse = 0.14 + Math.sin(performance.now() * 0.008) * 0.08;
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
      ctx.lineWidth = 28;
      ctx.strokeRect(0, 0, CANVAS_W, CANVAS_H);
    }
  }

  _drawWarpCutscene(ctx, warp) {
    const t = Math.min(1, warp.elapsed / warp.duration);
    const reverse = warp.reverse;

    ctx.save();
    ctx.fillStyle = `rgba(6, 3, 18, ${Math.min(0.96, t * 2.4)})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Vortex tunnel rays
    const cx = CANVAS_W * 0.5;
    const cy = CANVAS_H * 0.5;
    for (let i = 0; i < 42; i++) {
      const angle = (i / 42) * Math.PI * 2 + warp.elapsed * (reverse ? -2.2 : 2.6);
      const r1 = 30 + ((warp.elapsed * 520 + i * 27) % 340);
      const r2 = r1 + 140;
      ctx.strokeStyle = i % 2 === 0 ? '#00f0ff' : '#ff2a85';
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
      ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2);
      ctx.stroke();
    }

    // Glitch horizontal bands
    ctx.globalAlpha = 0.35;
    for (let g = 0; g < 8; g++) {
      const gy = ((warp.elapsed * 420 + g * 97) % CANVAS_H);
      ctx.fillStyle = g % 2 === 0 ? '#00f0ff' : '#a855f7';
      ctx.fillRect(0, gy, CANVAS_W, 4 + (g % 4) * 3);
    }

    // Animated Year Counter
    ctx.globalAlpha = 1;
    const yearStart = reverse ? 3084 : 2026;
    const yearEnd = reverse ? 2026 : 3084;
    const eased = t < 0.15 ? 0 : t > 0.85 ? 1 : (t - 0.15) / 0.7;
    const displayYear = Math.round(yearStart + (yearEnd - yearStart) * eased);

    ctx.textAlign = 'center';
    ctx.font = "800 18px 'JetBrains Mono', monospace";
    ctx.fillStyle = '#a5f3fc';
    ctx.fillText(
      reverse ? 'TEMPORAL RETURN SEQUENCE // LOCKING PRESENT DAY' : 'ANOMALY TRIGGERED // TELEPORTING THROUGH TIME',
      cx,
      cy - 76
    );

    ctx.font = "900 96px 'JetBrains Mono', monospace";
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = reverse ? '#38bdf8' : '#ff2a85';
    ctx.shadowBlur = 28;
    ctx.fillText(`YEAR ${displayYear}`, cx, cy + 20);

    ctx.shadowBlur = 0;
    ctx.font = "700 16px 'JetBrains Mono', monospace";
    ctx.fillStyle = reverse ? '#4ade80' : '#f472b6';
    ctx.fillText(
      reverse ? 'DESTINATION: PRESENT DAY (2026)' : 'WARNING: TEMPORAL DISPLACEMENT DETECTED',
      cx,
      cy + 72
    );

    // Peak white flash near end
    if (t > 0.84) {
      const flash = (t - 0.84) / 0.16;
      ctx.fillStyle = `rgba(255, 255, 255, ${flash * 0.9})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    ctx.restore();
  }
}

  UH.SceneRenderer = SceneRenderer;
})();
