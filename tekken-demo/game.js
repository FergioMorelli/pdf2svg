const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const W = canvas.width;
const H = canvas.height;
const FLOOR = H - 80;
const GRAVITY = 0.6;
const JUMP_FORCE = -14;

// ─── Sprite drawing helpers ───────────────────────────────────────────────────

function drawFighter(x, y, facingRight, state, color, animFrame) {
  ctx.save();
  if (!facingRight) {
    ctx.translate(x * 2, 0);
    ctx.scale(-1, 1);
  }

  const px = x;
  const py = y;
  const phase = Math.floor(animFrame / 6) % 2; // walk cycle

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(px + 20, FLOOR + 5, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // ─ Legs ─
  ctx.strokeStyle = color.leg;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';

  if (state === 'walk') {
    const l1 = phase ? 20 : -5;
    const l2 = phase ? -5 : 20;
    ctx.beginPath(); ctx.moveTo(px + 20, py + 55); ctx.lineTo(px + 15 + l1, py + 85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 20, py + 55); ctx.lineTo(px + 15 + l2, py + 85); ctx.stroke();
  } else if (state === 'kick') {
    ctx.beginPath(); ctx.moveTo(px + 20, py + 55); ctx.lineTo(px + 10, py + 85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 20, py + 55); ctx.lineTo(px + 55, py + 70); ctx.stroke();
    // foot
    ctx.fillStyle = color.leg;
    ctx.beginPath(); ctx.ellipse(px + 60, py + 72, 10, 6, -0.3, 0, Math.PI * 2); ctx.fill();
  } else if (state === 'jump' || state === 'jumpAttack') {
    ctx.beginPath(); ctx.moveTo(px + 20, py + 55); ctx.lineTo(px + 5, py + 75); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 20, py + 55); ctx.lineTo(px + 35, py + 75); ctx.stroke();
  } else if (state === 'block') {
    ctx.beginPath(); ctx.moveTo(px + 20, py + 55); ctx.lineTo(px + 12, py + 85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 20, py + 55); ctx.lineTo(px + 28, py + 85); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(px + 20, py + 55); ctx.lineTo(px + 10, py + 85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 20, py + 55); ctx.lineTo(px + 30, py + 85); ctx.stroke();
  }

  // ─ Body ─
  ctx.fillStyle = color.body;
  ctx.beginPath();
  ctx.roundRect(px + 5, py + 25, 30, 32, 5);
  ctx.fill();

  // ─ Arms ─
  ctx.strokeStyle = color.arm;
  ctx.lineWidth = 7;

  if (state === 'punch') {
    ctx.beginPath(); ctx.moveTo(px + 20, py + 32); ctx.lineTo(px + 55, py + 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 20, py + 32); ctx.lineTo(px + 5,  py + 50); ctx.stroke();
    ctx.fillStyle = color.arm;
    ctx.beginPath(); ctx.arc(px + 58, py + 30, 7, 0, Math.PI * 2); ctx.fill();
  } else if (state === 'block') {
    ctx.beginPath(); ctx.moveTo(px + 20, py + 32); ctx.lineTo(px + 5, py + 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 20, py + 32); ctx.lineTo(px + 35, py + 18); ctx.stroke();
  } else if (state === 'jumpAttack') {
    ctx.beginPath(); ctx.moveTo(px + 20, py + 32); ctx.lineTo(px + 50, py + 50); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 20, py + 32); ctx.lineTo(px + 5,  py + 50); ctx.stroke();
    ctx.fillStyle = color.arm;
    ctx.beginPath(); ctx.arc(px + 53, py + 52, 7, 0, Math.PI * 2); ctx.fill();
  } else {
    const swing = phase * 10;
    ctx.beginPath(); ctx.moveTo(px + 20, py + 32); ctx.lineTo(px + 2,  py + 50 - swing); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 20, py + 32); ctx.lineTo(px + 38, py + 50 + swing); ctx.stroke();
  }

  // ─ Head ─
  ctx.fillStyle = color.skin;
  ctx.beginPath();
  ctx.arc(px + 20, py + 16, 14, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = color.hair;
  ctx.beginPath();
  ctx.ellipse(px + 20, py + 6, 13, 8, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(px + 14, py + 15, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 26, py + 15, 3, 0, Math.PI * 2); ctx.fill();

  // Mouth based on state
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1.5;
  if (state === 'hurt') {
    ctx.beginPath(); ctx.arc(px + 20, py + 22, 4, 0, Math.PI); ctx.stroke();
  } else if (state === 'punch' || state === 'kick') {
    ctx.beginPath(); ctx.moveTo(px + 15, py + 21); ctx.lineTo(px + 25, py + 21); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(px + 20, py + 22, 4, Math.PI, Math.PI * 2); ctx.stroke();
  }

  ctx.restore();
}

// ─── Particle system ──────────────────────────────────────────────────────────

const particles = [];

function spawnHitParticles(x, y, color) {
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.5;
    const speed = 2 + Math.random() * 4;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      life: 1,
      color,
      size: 4 + Math.random() * 4,
    });
  }
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.2;
    p.life -= 0.04;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function drawParticles() {
  particles.forEach(p => {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

// ─── Fighter class ────────────────────────────────────────────────────────────

class Fighter {
  constructor(x, facingRight, keys, colorTheme, name) {
    this.x = x;
    this.y = FLOOR;
    this.vy = 0;
    this.hp = 100;
    this.maxHp = 100;
    this.facingRight = facingRight;
    this.keys = keys;
    this.color = colorTheme;
    this.name = name;

    this.state = 'idle';
    this.stateTimer = 0;
    this.animFrame = 0;
    this.invincible = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.onGround = true;

    this.width = 60;
    this.height = 90;
  }

  get cx() { return this.x + 20; }
  get cy() { return this.y + 45; }

  attackBox() {
    if (this.state === 'punch') {
      return this.facingRight
        ? { x: this.x + 30, y: this.y + 20, w: 40, h: 20 }
        : { x: this.x - 30, y: this.y + 20, w: 40, h: 20 };
    }
    if (this.state === 'kick') {
      return this.facingRight
        ? { x: this.x + 30, y: this.y + 50, w: 50, h: 20 }
        : { x: this.x - 50, y: this.y + 50, w: 50, h: 20 };
    }
    if (this.state === 'jumpAttack') {
      return this.facingRight
        ? { x: this.x + 20, y: this.y + 40, w: 45, h: 20 }
        : { x: this.x - 25, y: this.y + 40, w: 45, h: 20 };
    }
    return null;
  }

  hitBox() {
    return { x: this.x, y: this.y, w: 40, h: 90 };
  }

  update(keys) {
    this.animFrame++;
    if (this.stateTimer > 0) this.stateTimer--;
    if (this.invincible > 0) this.invincible--;
    if (this.comboTimer > 0) this.comboTimer--; else this.comboCount = 0;

    const blocked = this.stateTimer > 0 && (this.state === 'punch' || this.state === 'kick' || this.state === 'hurt' || this.state === 'jumpAttack');

    // Gravity
    this.vy += GRAVITY;
    this.y += this.vy;
    if (this.y >= FLOOR) {
      this.y = FLOOR;
      this.vy = 0;
      this.onGround = true;
      if (this.state === 'jump' || this.state === 'jumpAttack') {
        this.state = 'idle';
        this.stateTimer = 0;
      }
    } else {
      this.onGround = false;
    }

    if (blocked) return;

    // Movement
    if (keys[this.keys.left]) {
      this.x -= 4;
      if (this.onGround) this.state = 'walk';
    } else if (keys[this.keys.right]) {
      this.x += 4;
      if (this.onGround) this.state = 'walk';
    } else {
      if (this.onGround && this.state === 'walk') this.state = 'idle';
    }

    // Jump
    if (keys[this.keys.jump] && this.onGround) {
      this.vy = JUMP_FORCE;
      this.onGround = false;
      this.state = 'jump';
    }

    // Attacks
    if (keys[this.keys.punch]) {
      keys[this.keys.punch] = false;
      if (!this.onGround) {
        this.state = 'jumpAttack'; this.stateTimer = 16;
      } else {
        this.state = 'punch'; this.stateTimer = 18;
      }
    } else if (keys[this.keys.kick]) {
      keys[this.keys.kick] = false;
      this.state = 'kick'; this.stateTimer = 20;
    }

    // Block
    if (keys[this.keys.block] && this.onGround) {
      this.state = 'block';
    } else if (this.state === 'block') {
      this.state = 'idle';
    }

    // Bounds
    this.x = Math.max(10, Math.min(W - 70, this.x));
  }

  receiveHit(damage, hitX, hitY, isBlock) {
    if (this.invincible > 0) return;
    if (isBlock) {
      damage = Math.floor(damage * 0.15);
      spawnHitParticles(hitX, hitY, '#88ccff');
    } else {
      this.comboCount++;
      this.comboTimer = 90;
      spawnHitParticles(hitX, hitY, '#ff6600');
      this.state = 'hurt';
      this.stateTimer = 14;
    }
    this.hp = Math.max(0, this.hp - damage);
    this.invincible = 20;
  }

  draw() {
    drawFighter(this.x, this.y - 90, this.facingRight, this.state, this.color, this.animFrame);
  }
}

// ─── Stage background ─────────────────────────────────────────────────────────

function drawBackground() {
  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0d0020');
  sky.addColorStop(0.6, '#1a0035');
  sky.addColorStop(1, '#0a0a0a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Moon
  ctx.fillStyle = '#fffde7';
  ctx.beginPath(); ctx.arc(W - 100, 60, 35, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0035';
  ctx.beginPath(); ctx.arc(W - 87, 52, 30, 0, Math.PI * 2); ctx.fill();

  // Distant buildings
  ctx.fillStyle = '#180030';
  [[50,180],[140,200],[220,160],[310,195],[420,170],[560,200],[650,155],[750,190],[820,165]].forEach(([bx,bh]) => {
    ctx.fillRect(bx, H - bh - 80, 60, bh);
    // windows
    ctx.fillStyle = '#ff8c00';
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        if (Math.sin(bx * row + col) > 0.2) {
          ctx.fillRect(bx + 8 + col * 16, H - bh - 75 + row * 20, 8, 10);
        }
      }
    }
    ctx.fillStyle = '#180030';
  });

  // Floor
  const floorGrad = ctx.createLinearGradient(0, FLOOR, 0, H);
  floorGrad.addColorStop(0, '#2a0050');
  floorGrad.addColorStop(1, '#0a0015');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, FLOOR, W, H - FLOOR);

  // Floor tiles
  ctx.strokeStyle = '#4a0080';
  ctx.lineWidth = 1;
  for (let i = 0; i < W; i += 60) {
    ctx.beginPath(); ctx.moveTo(i, FLOOR); ctx.lineTo(i + 30, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i + 60, FLOOR); ctx.lineTo(i + 30, H); ctx.stroke();
  }

  // Floor glow
  const glow = ctx.createLinearGradient(0, FLOOR - 10, 0, FLOOR + 20);
  glow.addColorStop(0, 'rgba(180,0,255,0.0)');
  glow.addColorStop(0.5, 'rgba(180,0,255,0.3)');
  glow.addColorStop(1, 'rgba(180,0,255,0.0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, FLOOR - 10, W, 30);
}

// ─── HUD ──────────────────────────────────────────────────────────────────────

function drawHUD(p1, p2, round, timer) {
  // P1 HP
  ctx.fillStyle = '#111';
  ctx.fillRect(20, 18, 300, 22);
  const p1w = (p1.hp / p1.maxHp) * 300;
  const hpGrad1 = ctx.createLinearGradient(20, 0, 320, 0);
  hpGrad1.addColorStop(0, '#00ff88');
  hpGrad1.addColorStop(p1.hp / p1.maxHp > 0.5 ? 1 : p1.hp / p1.maxHp * 2, '#ffcc00');
  if (p1.hp / p1.maxHp < 0.3) hpGrad1.addColorStop(1, '#ff2200');
  ctx.fillStyle = hpGrad1;
  ctx.fillRect(20, 18, p1w, 22);
  ctx.strokeStyle = '#ff4400';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 18, 300, 22);

  // P2 HP (right-aligned)
  ctx.fillStyle = '#111';
  ctx.fillRect(W - 320, 18, 300, 22);
  const p2w = (p2.hp / p2.maxHp) * 300;
  const hpGrad2 = ctx.createLinearGradient(W - 20, 0, W - 320, 0);
  hpGrad2.addColorStop(0, '#00ff88');
  hpGrad2.addColorStop(p2.hp / p2.maxHp > 0.5 ? 1 : p2.hp / p2.maxHp * 2, '#ffcc00');
  if (p2.hp / p2.maxHp < 0.3) hpGrad2.addColorStop(1, '#ff2200');
  ctx.fillStyle = hpGrad2;
  ctx.fillRect(W - 20 - p2w, 18, p2w, 22);
  ctx.strokeStyle = '#ff4400';
  ctx.lineWidth = 2;
  ctx.strokeRect(W - 320, 18, 300, 22);

  // Names
  ctx.font = 'bold 13px Arial';
  ctx.fillStyle = '#ffcc00';
  ctx.fillText(p1.name, 22, 14);
  ctx.textAlign = 'right';
  ctx.fillText(p2.name, W - 22, 14);
  ctx.textAlign = 'left';

  // Round indicator
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px Arial Black';
  ctx.fillStyle = '#ff4400';
  ctx.fillText(`ROUND ${round}`, W / 2, 14);

  // Timer
  const sec = Math.ceil(timer / 60);
  ctx.font = 'bold 32px Arial Black';
  ctx.fillStyle = sec <= 10 ? '#ff2200' : '#ffffff';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 3;
  ctx.strokeText(sec, W / 2, 50);
  ctx.fillText(sec, W / 2, 50);
  ctx.textAlign = 'left';

  // Combo counters
  if (p1.comboCount >= 2) {
    ctx.font = 'bold 20px Arial Black';
    ctx.fillStyle = '#ffcc00';
    ctx.fillText(`${p1.comboCount} HIT!`, 25, 65);
  }
  if (p2.comboCount >= 2) {
    ctx.textAlign = 'right';
    ctx.font = 'bold 20px Arial Black';
    ctx.fillStyle = '#ffcc00';
    ctx.fillText(`${p2.comboCount} HIT!`, W - 25, 65);
    ctx.textAlign = 'left';
  }
}

// ─── Game state machine ───────────────────────────────────────────────────────

const STATE = { INTRO: 0, FIGHT: 1, KO: 2, ROUND_WIN: 3, GAME_OVER: 4 };

let gameState = STATE.INTRO;
let round = 1;
let roundTimer = 60 * 60; // 60 seconds at 60fps
let koTimer = 0;
let winnerName = '';
let p1Wins = 0;
let p2Wins = 0;
let flashTimer = 0;

const PLAYER_COLORS = {
  p1: {
    body: '#cc2200', arm: '#aa1500', leg: '#881100',
    skin: '#ffcc99', hair: '#222222',
  },
  p2: {
    body: '#0044cc', arm: '#0033aa', leg: '#002288',
    skin: '#ffcc99', hair: '#ffaa00',
  },
};

let p1, p2;

function initRound() {
  p1 = new Fighter(120, true,
    { left: 'a', right: 'd', jump: 'w', punch: 'f', kick: 'g', block: 'r' },
    PLAYER_COLORS.p1, 'KAZ');
  p2 = new Fighter(W - 180, false,
    { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', punch: 'k', kick: 'l', block: 'p' },
    PLAYER_COLORS.p2, 'JIN');
}

initRound();

// ─── Input ────────────────────────────────────────────────────────────────────

const keys = {};
document.addEventListener('keydown', e => {
  if (!keys[e.key]) keys[e.key] = true;
  e.preventDefault();
});
document.addEventListener('keyup', e => { keys[e.key] = false; });

// ─── Collision helper ─────────────────────────────────────────────────────────

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// ─── Text rendering helpers ───────────────────────────────────────────────────

function drawCenteredText(text, y, size, color, shadow = true) {
  ctx.textAlign = 'center';
  ctx.font = `bold ${size}px Arial Black`;
  if (shadow) {
    ctx.fillStyle = '#000';
    ctx.fillText(text, W / 2 + 3, y + 3);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, W / 2, y);
  ctx.textAlign = 'left';
}

function drawFlashText(text, y, size, color1, color2) {
  const t = (Math.sin(Date.now() / 200) + 1) / 2;
  const r = Math.floor(parseInt(color1.slice(1, 3), 16) * t + parseInt(color2.slice(1, 3), 16) * (1 - t));
  const g = Math.floor(parseInt(color1.slice(3, 5), 16) * t + parseInt(color2.slice(3, 5), 16) * (1 - t));
  const b = Math.floor(parseInt(color1.slice(5, 7), 16) * t + parseInt(color2.slice(5, 7), 16) * (1 - t));
  const col = `rgb(${r},${g},${b})`;
  drawCenteredText(text, y, size, col);
}

// ─── Main loop ────────────────────────────────────────────────────────────────

function checkHits() {
  // p1 attacks p2
  const p1atk = p1.attackBox();
  if (p1atk && rectsOverlap(p1atk, p2.hitBox())) {
    const blocking = p2.state === 'block';
    const dmg = p1.state === 'punch' ? 8 : p1.state === 'kick' ? 12 : 10;
    p2.receiveHit(dmg, p1atk.x + p1atk.w / 2, p1atk.y + p1atk.h / 2, blocking);
    p1.state = 'idle'; p1.stateTimer = 0;
  }
  // p2 attacks p1
  const p2atk = p2.attackBox();
  if (p2atk && rectsOverlap(p2atk, p1.hitBox())) {
    const blocking = p1.state === 'block';
    const dmg = p2.state === 'punch' ? 8 : p2.state === 'kick' ? 12 : 10;
    p1.receiveHit(dmg, p2atk.x + p2atk.w / 2, p2atk.y + p2atk.h / 2, blocking);
    p2.state = 'idle'; p2.stateTimer = 0;
  }
}

function autoFace() {
  p1.facingRight = p1.x < p2.x;
  p2.facingRight = p2.x < p1.x;
}

function loop() {
  ctx.clearRect(0, 0, W, H);
  drawBackground();

  if (gameState === STATE.INTRO) {
    drawCenteredText('TEKKEN JS', H / 2 - 60, 72, '#ff4400');
    drawCenteredText('DEMO', H / 2, 40, '#ffcc00');
    drawFlashText('Presiona ENTER para pelear', H / 2 + 60, 22, '#ffffff', '#ff6600');
    drawCenteredText(`P1: ${p1Wins} victorias   P2: ${p2Wins} victorias`, H / 2 + 110, 18, '#aaa');
    if (keys['Enter']) { keys['Enter'] = false; gameState = STATE.FIGHT; initRound(); roundTimer = 60 * 60; }
  }

  else if (gameState === STATE.FIGHT) {
    p1.update(keys);
    p2.update(keys);
    autoFace();
    checkHits();
    updateParticles();

    roundTimer--;

    p1.draw();
    p2.draw();
    drawParticles();
    drawHUD(p1, p2, round, roundTimer);

    // Flash on hit
    if (p1.state === 'hurt' || p2.state === 'hurt') flashTimer = 3;
    if (flashTimer > 0) {
      ctx.fillStyle = `rgba(255,255,255,${flashTimer * 0.05})`;
      ctx.fillRect(0, 0, W, H);
      flashTimer--;
    }

    if (p1.hp <= 0 || p2.hp <= 0 || roundTimer <= 0) {
      if (p1.hp <= 0 || (roundTimer <= 0 && p2.hp < p1.hp)) {
        winnerName = p2.name; p2Wins++;
      } else if (p2.hp <= 0 || (roundTimer <= 0 && p1.hp < p2.hp)) {
        winnerName = p1.name; p1Wins++;
      } else {
        winnerName = 'EMPATE';
      }
      koTimer = 180;
      gameState = STATE.KO;
    }
  }

  else if (gameState === STATE.KO) {
    p1.draw();
    p2.draw();
    drawParticles();
    drawHUD(p1, p2, round, 0);

    koTimer--;

    if (koTimer > 120) {
      const scale = 1 + (180 - koTimer) * 0.05;
      ctx.save();
      ctx.translate(W / 2, H / 2 - 40);
      ctx.scale(scale, scale);
      ctx.textAlign = 'center';
      ctx.font = 'bold 80px Arial Black';
      ctx.fillStyle = '#000';
      ctx.fillText('K.O.!!', 3, 3);
      ctx.fillStyle = roundTimer <= 0 ? '#ffaa00' : '#ff2200';
      ctx.fillText('K.O.!!', 0, 0);
      ctx.restore();
      ctx.textAlign = 'left';
    } else {
      drawCenteredText(winnerName === 'EMPATE' ? 'EMPATE!' : `${winnerName} GANA!`, H / 2 - 20, 44, '#ffcc00');
      drawFlashText('Presiona ENTER para continuar', H / 2 + 40, 20, '#ffffff', '#ff6600');
    }

    if (koTimer <= 0 && keys['Enter']) {
      keys['Enter'] = false;
      round++;
      if (p1Wins >= 2 || p2Wins >= 2) { gameState = STATE.GAME_OVER; }
      else { gameState = STATE.FIGHT; initRound(); roundTimer = 60 * 60; }
    }
  }

  else if (gameState === STATE.GAME_OVER) {
    drawCenteredText('GAME OVER', H / 2 - 80, 64, '#ff2200');
    drawCenteredText(`${winnerName === 'EMPATE' ? 'EMPATE FINAL' : winnerName + ' ES EL CAMPEÓN!'}`, H / 2 - 10, 36, '#ffcc00');
    drawCenteredText(`${p1.name}: ${p1Wins}   ${p2.name}: ${p2Wins}`, H / 2 + 40, 24, '#aaaaff');
    drawFlashText('Presiona ENTER para reiniciar', H / 2 + 100, 22, '#ffffff', '#ff6600');
    if (keys['Enter']) {
      keys['Enter'] = false;
      round = 1; p1Wins = 0; p2Wins = 0;
      gameState = STATE.INTRO; initRound();
    }
  }

  requestAnimationFrame(loop);
}

loop();
