/**
 * 2D HTML5 Canvas renderer for Crucible Metronome.
 * Renders a fantasy foundry environment tailored to each of the 5 levels:
 * glowing furnaces, metal platforms, molten-slag channels, swaying chains,
 * industrial gears/girders, and the metronome crucible core.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;
    this.particles = [];
    this.animTime = 0;
    this.sparksEnabled = true;
  }

  spawnSparks(count, color) {
    if (!this.sparksEnabled) return;
    const cx = this.width / 2;
    const cy = this.height / 2 + 10;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 80 + Math.random() * 210;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 45,
        life: 0.5 + Math.random() * 0.45,
        maxLife: 0.95,
        size: 2 + Math.random() * 3,
        color,
      });
    }
  }

  updateParticles(deltaSec) {
    this.animTime += deltaSec;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * deltaSec;
      p.y += p.vy * deltaSec;
      p.vy += 260 * deltaSec;
      p.life -= deltaSec;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  renderIdle() {
    this.renderMenuBackground(0);
  }

  renderMenuBackground(deltaSec = 0) {
    const { ctx, width, height } = this;
    this.updateParticles(deltaSec);

    if (this.sparksEnabled && Math.random() < 0.25) {
      this.particles.push({
        x: width * 0.2 + Math.random() * width * 0.6,
        y: height - 70,
        vx: (Math.random() - 0.5) * 30,
        vy: -50 - Math.random() * 80,
        life: 1.1 + Math.random() * 0.8,
        maxLife: 1.9,
        size: 1.5 + Math.random() * 2.5,
        color: Math.random() > 0.4 ? '#ff8c24' : '#ffd166',
      });
    }

    const menuEnv = {
      bgTop: '#18141c',
      bgBottom: '#07080c',
      metalDark: '#1c2029',
      metalLight: '#313847',
      furnaceGlow: '#ff6b2b',
      slagColor: '#ff551a',
      slagCore: '#ffd166',
      chainCount: 6,
      platformY: 420,
      hasDualFurnace: false,
      hasGears: true,
    };

    const pulse = (Math.sin(this.animTime * 2.6) + 1) * 0.5;
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, menuEnv.bgTop);
    bg.addColorStop(1, menuEnv.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    this.drawIndustrialDecor(menuEnv, pulse);
    this.drawFurnaces(menuEnv, pulse * 0.6);
    this.drawChains(menuEnv, pulse);
    this.drawSlagChannels(menuEnv, pulse * 0.5);
    this.drawMetalPlatforms(menuEnv, '#ff6b2b');

    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  render({
    level,
    phase,
    beatIndex = 0,
    bpm = 80,
    targetBpm = 80,
    isSynced = true,
    syncHoldSeconds = 0,
    elapsedSeconds = 0,
    platformOffset = 0,
    hazards = [],
    weightPosition = 0.65,
    weightFeedback = 0,
    isDraggingWeight = false,
    beatPulse,
    beatsRemaining,
    player,
    feedbackText,
    feedbackSubtext = '',
    feedbackColor,
  }) {
    const { ctx, width, height } = this;
    const env = level.environment;
    const accent = level.accentColor || '#ff6b2b';

    // 1. Dark metallic foundry backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, env.bgTop);
    bg.addColorStop(1, env.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // 2. Industrial decorations: overhead girders & rotating gears
    this.drawIndustrialDecor(env, phase);

    // 3. Glowing furnace(s)
    this.drawFurnaces(env, beatPulse);

    // 4. Hanging iron chains
    this.drawChains(env, phase);

    // 5. Molten-slag channels & cooling slag crust hazards
    this.drawSlagChannels(env, beatPulse);
    this.drawSlagHazards(hazards);

    // 6. Moving metal platforms & unstable bridges
    this.drawMetalPlatforms(env, accent, platformOffset, isSynced, level.twoLanes, level.threePlatforms);
    if (level.unstableBridges) {
      const collapsed = Math.sin(beatIndex * 0.9) > 0.35;
      ctx.save();
      ctx.fillStyle = collapsed ? 'rgba(248, 113, 113, 0.25)' : env.metalLight;
      ctx.fillRect(360, 415, 240, 10);
      ctx.strokeStyle = collapsed ? '#f87171' : '#fbbf24';
      ctx.setLineDash(collapsed ? [6, 6] : []);
      ctx.strokeRect(360, 415, 240, 10);
      ctx.fillStyle = collapsed ? '#f87171' : '#fbbf24';
      ctx.font = '700 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(collapsed ? '⚠ BRIDGE COLLAPSED!' : 'UNSTABLE BRIDGE', 480, 410);
      ctx.restore();
    }

    // 7. Central Metronome & Crucible Core
    const cx = width / 2;
    const cy = height / 2 + 5;
    const baseRadius = 112;

    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 6;
    ctx.stroke();

    if (beatPulse > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius + (1 - beatPulse) * 28, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.globalAlpha = beatPulse * 0.75;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    const approachRadius = baseRadius + (1 - phase) * 88;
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

    // Metronome pendulum arm & slidable molten-slag weight
    const swingAngle = Math.sin(phase * Math.PI * 2) * 0.55;
    const armLen = 136;
    const px = cx + Math.sin(swingAngle) * armLen;
    const py = cy - Math.cos(swingAngle) * armLen;

    // Graduated pendulum arm
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.strokeStyle = 'rgba(238, 242, 247, 0.55)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Secondary counter-swinging pendulum for multi-pendulum levels
    if (level.multiPendulum) {
      const subAngle = -swingAngle * 0.85;
      const spx = cx + Math.sin(subAngle) * (armLen * 0.78);
      const spy = cy - Math.cos(subAngle) * (armLen * 0.78);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(spx, spy);
      ctx.strokeStyle = 'rgba(255, 107, 43, 0.5)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(spx, spy, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#ff6b2b';
      ctx.fill();
    }

    // Molten-slag pivot cap
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fillStyle = env.slagColor;
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Slidable weight
    const wLen = armLen * weightPosition;
    const wx = cx + Math.sin(swingAngle) * wLen;
    const wy = cy - Math.cos(swingAngle) * wLen;

    if (isDraggingWeight || weightFeedback > 0) {
      const pulseAlpha = isDraggingWeight ? 0.9 : Math.min(1, weightFeedback * 2);
      ctx.beginPath();
      ctx.arc(wx, wy, 17 + (1 - pulseAlpha) * 6, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 209, 102, ${pulseAlpha})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(wx, wy, 10, 0, Math.PI * 2);
    ctx.fillStyle = isDraggingWeight || weightFeedback > 0 ? '#fff3b0' : '#ffd166';
    ctx.fill();
    ctx.strokeStyle = '#ff6b2b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Current tempo display on the metronome mechanism
    ctx.fillStyle = weightFeedback > 0 ? '#ffd166' : '#eef2f7';
    ctx.font = '700 15px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${bpm} BPM`, cx, cy + 72);

    // 7b. Player Character (Forge-Smith)
    this.drawPlayerCharacter(player, accent);

    // Ambient furnace sparks during gameplay
    if (this.sparksEnabled && Math.random() < 0.18) {
      this.particles.push({
        x: width * 0.25 + Math.random() * width * 0.5,
        y: height - 80,
        vx: (Math.random() - 0.5) * 28,
        vy: -45 - Math.random() * 70,
        life: 0.8 + Math.random() * 0.7,
        maxLife: 1.5,
        size: 1.5 + Math.random() * 2,
        color: Math.random() > 0.4 ? '#ff8c24' : '#ffd166',
      });
    }

    // 8. Spark particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 9. HUD text & Gauges
    ctx.fillStyle = '#eef2f7';
    ctx.font = '600 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Level ${level.id}: ${level.name} — ${env.name}`, 24, 34);

    const totalHits = player.perfects + player.goods + player.misses;
    const accuracyPct = totalHits > 0 ? Math.round(((player.perfects + player.goods * 0.6) / totalHits) * 100) : 100;

    ctx.fillStyle = '#98a2b3';
    ctx.font = '14px "Segoe UI", sans-serif';
    ctx.fillText(`Time: ${elapsedSeconds.toFixed(1)}s  |  Accuracy: ${accuracyPct}%  |  Beats: ${beatsRemaining}`, 24, 56);

    // Target vs Actual Cadence readout
    ctx.textAlign = 'right';
    ctx.fillStyle = '#eef2f7';
    ctx.font = '600 14px "Segoe UI", sans-serif';
    ctx.fillText(`Target Cadence: ${targetBpm} BPM  |  Actual: ${bpm} BPM`, width - 24, 34);
    ctx.fillStyle = isSynced ? '#4ade80' : '#ff9e2c';
    ctx.font = '700 12px "Segoe UI", sans-serif';
    ctx.fillText(isSynced ? '● PLATFORMS SYNCED' : '○ ADJUST WEIGHT TO SYNC', width - 24, 54);
    ctx.textAlign = 'left';

    // Guided instruction & cadence sync duration bar
    if (level.guidedHint) {
      ctx.fillStyle = 'rgba(255, 243, 176, 0.9)';
      ctx.font = '600 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(level.guidedHint, cx, 32);
    }
    if (level.twoLanes) {
      ctx.fillStyle = '#98a2b3';
      ctx.font = '600 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      const laneLabel = player.gravityRotated ? 'ACTIVE LANE: UPPER (90°)' : 'ACTIVE LANE: LOWER (0°)';
      ctx.fillText(`${laneLabel}  |  Actions: ${player.totalStrikes + player.gravitySwitches}  |  Bonus: 3+ Gravity Switches (${player.gravitySwitches}/3)`, cx, 52);
    }
    if (level.requiredSyncSeconds) {
      const ratio = Math.min(1, syncHoldSeconds / level.requiredSyncSeconds);
      this.drawGauge(cx - 110, 48, 220, 8, ratio, '#4ade80', `CADENCE SYNC: ${syncHoldSeconds.toFixed(1)}s / ${level.requiredSyncSeconds}s`);
    }

    this.drawGauge(24, height - 82, 185, 10, player.heat / 100, '#ff6b2b', 'MOLTEN-SLAG HEAT');
    this.drawGauge(24, height - 48, 185, 10, player.energy / 100, '#ffd166', 'AVAILABLE ENERGY');
    this.drawGauge(width - 209, height - 82, 185, 10, player.cooling / 100, '#38bdf8', 'COOLING');
    this.drawGauge(width - 209, height - 48, 185, 10, player.integrity / 100, '#4ade80', 'INTEGRITY');
    if (level.hasPressure) {
      this.drawGauge(cx - 92, height - 82, 184, 10, player.pressure / 100, '#a855f7', 'PRESSURE');
    }

    const warning = player.getResourceWarning ? player.getResourceWarning() : '';
    if (warning) {
      ctx.fillStyle = '#f87171';
      ctx.font = '700 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(warning, cx, height - 42);
    }

    // On-screen interaction instructions
    ctx.fillStyle = 'rgba(152, 162, 179, 0.85)';
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('A/D or ←/→: Move   |   W/S or Drag Weight: Slide Pendulum   |   Space / Click: Strike Beat', width / 2, height - 18);

    // 4-beat measure indicator
    const activeBeat = beatIndex % 4;
    for (let b = 0; b < 4; b++) {
      const bx = cx - 36 + b * 24;
      const by = cy + 92;
      ctx.beginPath();
      ctx.arc(bx, by, b === activeBeat ? 5.5 : 3.5, 0, Math.PI * 2);
      ctx.fillStyle = b === activeBeat ? '#ffd166' : 'rgba(152, 162, 179, 0.35)';
      ctx.fill();
    }

    if (feedbackText) {
      ctx.fillStyle = feedbackColor;
      ctx.font = '700 28px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(feedbackText, cx, cy - 150);

      if (feedbackSubtext) {
        ctx.fillStyle = '#eef2f7';
        ctx.font = '600 13px "Segoe UI", sans-serif';
        ctx.fillText(feedbackSubtext, cx, cy - 128);
      }
    }
  }

  drawIndustrialDecor(env, phase) {
    const { ctx, width } = this;

    // Overhead steel girder
    ctx.fillStyle = env.metalDark;
    ctx.fillRect(0, 0, width, 16);
    ctx.fillStyle = env.metalLight;
    ctx.fillRect(0, 14, width, 3);

    // Side structural pillars
    ctx.fillStyle = env.metalDark;
    ctx.fillRect(0, 0, 26, this.height);
    ctx.fillRect(width - 26, 0, 26, this.height);

    // Rotating background gears
    if (env.hasGears) {
      this.drawGear(110, 120, 44, 10, this.animTime * 0.4 + phase * 0.2, env.metalLight);
      this.drawGear(width - 110, 120, 44, 10, -this.animTime * 0.4 - phase * 0.2, env.metalLight);
    }
  }

  drawGear(x, y, radius, teeth, angle, color) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.28;

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(-5, -radius - 9, 10, 12);
      ctx.restore();
    }

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawFurnaces(env, beatPulse) {
    const { width } = this;
    if (env.hasDualFurnace) {
      this.drawSingleFurnace(150, 315, 110, 130, env, beatPulse);
      this.drawSingleFurnace(width - 150, 315, 110, 130, env, beatPulse);
    } else {
      this.drawSingleFurnace(width / 2, 295, 150, 155, env, beatPulse);
    }
  }

  drawSingleFurnace(cx, baseY, w, h, env, beatPulse) {
    const { ctx } = this;
    const x = cx - w / 2;
    const y = baseY - h;

    // Outer iron arch
    ctx.fillStyle = env.metalDark;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, [w / 2, w / 2, 6, 6]);
    ctx.fill();
    ctx.strokeStyle = env.metalLight;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner glowing firebox
    const fireW = w * 0.62;
    const fireH = h * 0.58;
    const fx = cx - fireW / 2;
    const fy = baseY - fireH - 8;

    const glow = ctx.createRadialGradient(cx, baseY - fireH * 0.4, 6, cx, baseY - fireH * 0.4, fireW * (0.8 + beatPulse * 0.25));
    glow.addColorStop(0, '#fff3b0');
    glow.addColorStop(0.45, env.furnaceGlow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.roundRect(fx, fy, fireW, fireH, [fireW / 2, fireW / 2, 4, 4]);
    ctx.fill();

    // Epic animated flame tongues
    for (let f = 0; f < 3; f++) {
      const flicker = Math.sin(this.animTime * 9 + f * 2.1) * 6;
      const flameX = fx + fireW * (0.25 + f * 0.25);
      ctx.fillStyle = 'rgba(255, 243, 176, 0.55)';
      ctx.beginPath();
      ctx.moveTo(flameX - 8, baseY - 10);
      ctx.quadraticCurveTo(flameX + flicker, fy + 10, flameX + 8, baseY - 10);
      ctx.fill();
    }

    // Furnace grate bars
    ctx.strokeStyle = env.metalDark;
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i++) {
      const bx = fx + (fireW / 4) * i;
      ctx.beginPath();
      ctx.moveTo(bx, fy + 8);
      ctx.lineTo(bx, baseY - 8);
      ctx.stroke();
    }
  }

  drawChains(env, phase) {
    const { ctx, width } = this;
    const count = env.chainCount;
    const spacing = width / (count + 1);

    for (let i = 1; i <= count; i++) {
      const x = spacing * i;
      const len = 70 + ((i * 37) % 85);
      const sway = Math.sin(this.animTime * 2 + i + phase * Math.PI) * 5;

      ctx.strokeStyle = env.metalLight;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(x, 16);
      ctx.quadraticCurveTo(x + sway * 0.5, 16 + len * 0.5, x + sway, 16 + len);
      ctx.stroke();
      ctx.setLineDash([]);

      // Chain hook/weight
      ctx.fillStyle = env.metalLight;
      ctx.beginPath();
      ctx.arc(x + sway, 16 + len, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSlagChannels(env, beatPulse) {
    const { ctx, width, height } = this;
    const channelY = height - 86;

    // Channel trough
    ctx.fillStyle = '#07080b';
    ctx.fillRect(26, channelY, width - 52, 22);

    // Glowing molten slag
    const slagGrad = ctx.createLinearGradient(0, channelY, 0, channelY + 22);
    slagGrad.addColorStop(0, env.slagColor);
    slagGrad.addColorStop(0.5, env.slagCore);
    slagGrad.addColorStop(1, env.slagColor);

    ctx.fillStyle = slagGrad;
    ctx.globalAlpha = 0.78 + beatPulse * 0.22;
    ctx.fillRect(26, channelY + 4, width - 52, 14);
    ctx.globalAlpha = 1;

    // Animated slag ripples
    ctx.fillStyle = '#fff3b0';
    for (let i = 0; i < 8; i++) {
      const rx = ((i * 130 + this.animTime * 45) % (width - 80)) + 40;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(rx, channelY + 9, 26, 3);
    }
    ctx.globalAlpha = 1;
  }

  drawMetalPlatforms(env, accent, platformOffset = 0, isSynced = true, twoLanes = false, threePlatforms = false) {
    const { ctx, width } = this;
    const basePy = env.platformY;
    const platW = 210;
    const platH = 16;
    const trimColor = isSynced ? '#4ade80' : accent;

    const platforms = [
      { x: 50 + platformOffset * 0.5, y: basePy + platformOffset },
      { x: width - 50 - platW - platformOffset * 0.5, y: basePy - platformOffset },
    ];

    if (threePlatforms) {
      platforms.push({ x: width / 2 - 90 + platformOffset * 0.7, y: 340 - platformOffset * 0.5 });
    }

    if (twoLanes) {
      platforms.push(
        { x: 50 - platformOffset * 0.5, y: 245 - platformOffset * 0.6 },
        { x: width - 50 - platW + platformOffset * 0.5, y: 245 + platformOffset * 0.6 }
      );
    }

    platforms.forEach(({ x: px, y: py }) => {
      ctx.fillStyle = env.metalDark;
      ctx.fillRect(px, py, platW, platH);

      ctx.fillStyle = trimColor;
      ctx.fillRect(px, py, platW, 2.5);

      // Rivets
      ctx.fillStyle = env.metalLight;
      for (let r = px + 14; r < px + platW - 10; r += 28) {
        ctx.beginPath();
        ctx.arc(r, py + 9, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  drawGauge(x, y, w, h, ratio, color, label) {
    const { ctx } = this;
    const clamped = Math.max(0, Math.min(1, ratio));

    ctx.fillStyle = '#98a2b3';
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 6);

    ctx.fillStyle = '#141821';
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * clamped, h);

    ctx.strokeStyle = '#333c4f';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
  }

  drawPlayerCharacter(player, accent) {
    const { ctx } = this;
    const bob = Math.abs(Math.sin(player.walkCycle)) * 4;
    const px = player.x;
    const py = player.y - bob;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(player.gravityAngle || 0);
    ctx.scale(player.facing, 1);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 20 + bob, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body (dark metallic armor)
    ctx.fillStyle = '#2b3240';
    ctx.fillRect(-10, -10, 20, 26);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-10, -10, 20, 26);

    // Visor / Head
    ctx.fillStyle = '#181c24';
    ctx.beginPath();
    ctx.arc(0, -18, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(2, -20, 6, 3);

    // Forge Hammer
    ctx.save();
    ctx.translate(8, -2);
    const swing = player.strikeAnim > 0 ? Math.sin(player.strikeAnim * Math.PI) * 1.4 : -0.35;
    ctx.rotate(swing);
    ctx.fillStyle = '#98a2b3';
    ctx.fillRect(0, -2, 20, 4);
    ctx.fillStyle = accent;
    ctx.fillRect(16, -7, 8, 14);
    ctx.restore();

    ctx.restore();
  }

  drawSlagHazards(hazards) {
    const { ctx, height } = this;
    const channelY = height - 86;

    for (const h of hazards) {
      if (h.stage === 'CLEARED') continue;

      if (h.stage === 'WARNING') {
        const pulse = (Math.sin(this.animTime * 10) + 1) * 0.5;
        ctx.fillStyle = `rgba(245, 158, 11, ${0.25 + pulse * 0.35})`;
        ctx.fillRect(h.x, channelY - 4, h.width, 30);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚠ COOLING', h.x + h.width / 2, channelY - 10);
      } else if (h.stage === 'COOLING') {
        ctx.fillStyle = '#4a3525';
        ctx.fillRect(h.x, channelY + 2, h.width, 18);
        ctx.strokeStyle = '#ff6b2b';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(h.x, channelY + 2, h.width, 18);
        ctx.fillStyle = '#ff9e2c';
        ctx.font = '700 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CRUST FORMING', h.x + h.width / 2, channelY - 10);
      } else if (h.stage === 'HARDENED') {
        ctx.fillStyle = '#1f242d';
        ctx.fillRect(h.x, channelY - 6, h.width, 28);
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 2;
        ctx.strokeRect(h.x, channelY - 6, h.width, 28);
        ctx.fillStyle = '#f87171';
        ctx.font = '700 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HARDENED CRUST', h.x + h.width / 2, channelY - 12);
      }
    }
    ctx.textAlign = 'left';
  }
}
