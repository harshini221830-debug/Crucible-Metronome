/**
 * 2D HTML5 Canvas renderer for Crucible Metronome.
 * Draws the forge backdrop, metronome ring & pendulum, gauges, and spark particles.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;
    this.particles = [];
  }

  spawnSparks(count, color) {
    const cx = this.width / 2;
    const cy = this.height / 2 + 10;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 80 + Math.random() * 200;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: 0.5 + Math.random() * 0.4,
        maxLife: 0.9,
        size: 2 + Math.random() * 3,
        color,
      });
    }
  }

  updateParticles(deltaSec) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * deltaSec;
      p.y += p.vy * deltaSec;
      p.vy += 260 * deltaSec; // gravity
      p.life -= deltaSec;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  renderIdle() {
    const { ctx, width, height } = this;
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(0, 0, width, height);
  }

  render({ level, phase, beatPulse, beatsRemaining, player, feedbackText, feedbackColor }) {
    const { ctx, width, height } = this;
    const accent = level ? level.accentColor : '#ff6b2b';

    // Background gradient
    const bg = ctx.createRadialGradient(width / 2, height / 2, 40, width / 2, height / 2, 480);
    bg.addColorStop(0, '#1e2433');
    bg.addColorStop(1, '#090b10');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2 + 10;

    // Outer target ring
    const baseRadius = 115;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Beat pulse ring
    if (beatPulse > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius + (1 - beatPulse) * 28, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.globalAlpha = beatPulse * 0.7;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Shrinking approach ring (1 -> 0 phase)
    const approachRadius = baseRadius + (1 - phase) * 90;
    ctx.beginPath();
    ctx.arc(cx, cy, approachRadius, 0, Math.PI * 2);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.35 + phase * 0.65;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Crucible core
    const coreRadius = 36 + (player.heat / 100) * 14 + beatPulse * 6;
    const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, coreRadius);
    coreGrad.addColorStop(0, '#fff7ed');
    coreGrad.addColorStop(0.5, accent);
    coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
    ctx.fillStyle = coreGrad;
    ctx.fill();

    // Metronome pendulum arm
    const swingAngle = Math.sin(phase * Math.PI * 2) * 0.55;
    const armLen = 140;
    const px = cx + Math.sin(swingAngle) * armLen;
    const py = cy - Math.cos(swingAngle) * armLen;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.strokeStyle = 'rgba(238, 242, 247, 0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#f5b942';
    ctx.fill();

    // Particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Top-left Level & Target info
    ctx.fillStyle = '#eef2f7';
    ctx.font = '600 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Level ${level.id}: ${level.name}`, 24, 34);

    ctx.fillStyle = '#98a2b3';
    ctx.font = '14px "Segoe UI", sans-serif';
    ctx.fillText(`Target Score: ${level.targetScore}  |  Beats Left: ${beatsRemaining}`, 24, 56);

    // Gauges (Heat & Integrity)
    this.drawGauge(24, height - 54, 200, 12, player.heat / 100, '#ff6b2b', 'CRUCIBLE HEAT');
    this.drawGauge(width - 224, height - 54, 200, 12, player.integrity / 100, '#4ade80', 'INTEGRITY');

    // Judgment feedback text
    if (feedbackText) {
      ctx.fillStyle = feedbackColor;
      ctx.font = '700 28px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(feedbackText, cx, cy - 155);
    }
  }

  drawGauge(x, y, w, h, ratio, color, label) {
    const { ctx } = this;
    const clamped = Math.max(0, Math.min(1, ratio));

    ctx.fillStyle = '#98a2b3';
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 6);

    ctx.fillStyle = '#1e2433';
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * clamped, h);

    ctx.strokeStyle = '#333c4f';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
  }
}
