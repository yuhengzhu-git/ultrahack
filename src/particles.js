(() => {
  const UH = (window.UH = window.UH || {});

  class ParticleSystem {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.slashes = [];
    this.texts = [];
    this.afterimages = [];
  }

  clear() {
    this.particles = [];
    this.rings = [];
    this.slashes = [];
    this.texts = [];
    this.afterimages = [];
  }

  spawnSparks(x, y, color = '#fbbf24', count = 12, speed = 280) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.9);
      this.particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 60,
        size: 2 + Math.random() * 3,
        color,
        life: 0.22 + Math.random() * 0.25,
        maxLife: 0.47,
        gravity: 650,
      });
    }
  }

  spawnShards(x, y, color = '#bae6fd', count = 18) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.8 + Math.random() * Math.PI * 1.2;
      const spd = 140 + Math.random() * 340;
      this.particles.push({
        kind: 'shard',
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 80,
        vx: Math.cos(angle) * spd + 120,
        vy: Math.sin(angle) * spd - 140,
        size: 5 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        color,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
        gravity: 980,
      });
    }
  }

  spawnDust(x, y, count = 6, color = 'rgba(203, 213, 225, 0.55)') {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'dust',
        x: x + (Math.random() - 0.5) * 14,
        y,
        vx: (Math.random() - 0.5) * 120,
        vy: -20 - Math.random() * 75,
        size: 3 + Math.random() * 5,
        color,
        life: 0.24 + Math.random() * 0.2,
        maxLife: 0.44,
        gravity: 60,
      });
    }
  }

  spawnGlitch(x, y, color = '#00f0ff', count = 14) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'glitch',
        x: x + (Math.random() - 0.5) * 40,
        y: y + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 260,
        vy: (Math.random() - 0.5) * 220,
        w: 6 + Math.random() * 14,
        h: 2 + Math.random() * 5,
        color: i % 2 === 0 ? color : '#ff2a85',
        life: 0.2 + Math.random() * 0.3,
        maxLife: 0.5,
        gravity: 0,
      });
    }
  }

  spawnRing(x, y, color = '#38bdf8', maxRadius = 72, duration = 0.26) {
    this.rings.push({
      x,
      y,
      color,
      radius: 10,
      maxRadius,
      life: duration,
      maxLife: duration,
    });
  }

  spawnSlash(x, y, facing, combo = 0, color = '#e0f2fe', radius = 66) {
    this.slashes.push({
      x,
      y,
      facing,
      combo,
      color,
      radius,
      life: 0.16,
      maxLife: 0.16,
    });
  }

  spawnText(x, y, text, color = '#ffffff', size = 16) {
    this.texts.push({
      x,
      y,
      vy: -68,
      text,
      color,
      size,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  spawnAfterimage(x, y, facing, color = 'rgba(56, 189, 248, 0.55)') {
    this.afterimages.push({
      x,
      y,
      facing,
      color,
      life: 0.2,
      maxLife: 0.2,
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.rot !== undefined) p.rot += p.vrot * dt;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      r.radius = 10 + (r.maxRadius - 10) * (1 - Math.pow(1 - t, 3));
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life -= dt;
      if (s.life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.94;
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const a = this.afterimages[i];
      a.life -= dt;
      if (a.life <= 0) this.afterimages.splice(i, 1);
    }
  }

  draw(ctx) {
    // Afterimages
    for (const a of this.afterimages) {
      const alpha = (a.life / a.maxLife) * 0.45;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = a.color;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(a.x, a.y - 62, 10, 0, Math.PI * 2);
      ctx.moveTo(a.x, a.y - 52);
      ctx.lineTo(a.x - a.facing * 8, a.y - 26);
      ctx.moveTo(a.x - a.facing * 8, a.y - 26);
      ctx.lineTo(a.x - a.facing * 20, a.y - 2);
      ctx.moveTo(a.x - a.facing * 8, a.y - 26);
      ctx.lineTo(a.x + a.facing * 12, a.y - 4);
      ctx.stroke();
      ctx.restore();
    }

    // Slash arcs
    for (const s of this.slashes) {
      const alpha = s.life / s.maxLife;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.scale(s.facing, 1);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 10 * alpha + 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (s.combo === 0) {
        ctx.arc(4, 0, s.radius, -1.15, 0.85);
      } else if (s.combo === 1) {
        ctx.arc(4, 4, s.radius * 1.05, 0.9, -1.25, true);
      } else {
        ctx.arc(8, -2, s.radius * 1.18, -1.5, 1.15);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Rings
    for (const r of this.rings) {
      const alpha = r.life / r.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = r.color;
      ctx.shadowColor = r.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 4 * alpha + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.kind === 'spark') {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'shard') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.moveTo(-p.size * 0.6, -p.size * 0.4);
        ctx.lineTo(p.size * 0.7, -p.size * 0.1);
        ctx.lineTo(p.size * 0.1, p.size * 0.7);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'glitch') {
        ctx.fillRect(p.x, p.y, p.w, p.h);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating combat callouts
    for (const t of this.texts) {
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${t.size}px 'JetBrains Mono', monospace`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }
}

  UH.ParticleSystem = ParticleSystem;
})();
