// --------------------------------------------------
// ROCK RUSH - COMPLETE GAME SCRIPT (LANDSCAPE MODE: 750x450)
// --------------------------------------------------

// ==================================================
// 1. SETUP & CANVAS INITIALIZATION
// ==================================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game States: 'MENU', 'PLAYING', 'PAUSED', 'GAME_OVER'
let gameState = 'MENU';

// Score Tracking
let score = 0;
let highScore = 0;

try {
    const savedHighScore = localStorage.getItem('rockRushHighScore');
    if (savedHighScore !== null) {
        highScore = parseInt(savedHighScore, 10) || 0;
    }
} catch (e) {
    console.log('localStorage unavailable:', e);
}

// ==================================================
// 2. AUDIO SYSTEM (WEB AUDIO API)
// ==================================================
let audioCtx = null;

function getAudioContext() {
    if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
            audioCtx = new AudioContextClass();
        }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    return audioCtx;
}

function playClickSound() {
    try {
        const actx = getAudioContext();
        if (!actx) return;
        const osc = actx.createOscillator();
        const gain = actx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, actx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, actx.currentTime + 0.05);
        gain.gain.setValueAtTime(0.15, actx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, actx.currentTime + 0.05);
        osc.connect(gain);
        gain.connect(actx.destination);
        osc.start();
        osc.stop(actx.currentTime + 0.05);
    } catch (e) {}
}

function playStartSound() {
    try {
        const actx = getAudioContext();
        if (!actx) return;
        const now = actx.currentTime;
        const notes = [261.63, 329.63, 392.00, 523.25];
        notes.forEach((freq, idx) => {
            const osc = actx.createOscillator();
            const gain = actx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.15, now + idx * 0.06);
            gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.06 + 0.1);
            osc.connect(gain);
            gain.connect(actx.destination);
            osc.start(now + idx * 0.06);
            osc.stop(now + idx * 0.06 + 0.1);
        });
    } catch (e) {}
}

function playScoreSound() {
    try {
        const actx = getAudioContext();
        if (!actx) return;
        const now = actx.currentTime;
        const osc = actx.createOscillator();
        const gain = actx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        gain.connect(actx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
    } catch (e) {}
}

function playHitSound() {
    try {
        const actx = getAudioContext();
        if (!actx) return;
        const now = actx.currentTime;
        const osc = actx.createOscillator();
        const gain = actx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(30, now + 0.3);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.connect(gain);
        gain.connect(actx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
    } catch (e) {}
}

// ==================================================
// 3. GAME OBJECTS & VARIABLES
// ==================================================
const player = {
    x: canvas.width / 2 - 20, // 355px
    y: canvas.height - 55,    // 395px
    width: 40,
    height: 40,
    speed: 8
};

const keys = {
    left: false,
    right: false
};

let rocks = [];
let spawnTimer = 0;

let particles = [];
let stars = [];
let screenShakeTimer = 0;
let scorePopScale = 1.0;
let playerEyeBlink = 0;

// Starfield setup
function initStars() {
    stars = [];
    for (let i = 0; i < 70; i++) {
        stars.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: Math.random() * 2 + 0.5,
            speed: Math.random() * 0.8 + 0.2,
            alpha: Math.random() * 0.7 + 0.3
        });
    }
}
initStars();

// UI Buttons Configuration (Landscape Centered)
const startButton = {
    x: canvas.width / 2 - 120,
    y: 235,
    width: 240,
    height: 50,
    text: 'START GAME'
};

const playAgainButton = {
    x: canvas.width / 2 - 120,
    y: 225,
    width: 240,
    height: 46,
    text: 'PLAY AGAIN'
};

const mainMenuButton = {
    x: canvas.width / 2 - 120,
    y: 285,
    width: 240,
    height: 46,
    text: 'MAIN MENU'
};

// ==================================================
// 4. HELPER DRAWING FUNCTIONS
// ==================================================

// Draw Rounded Rectangle Helper
function drawRoundedRect(x, y, width, height, radius, fillStyle, strokeStyle) {
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(x, y, width, height, radius);
    } else {
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }
    if (fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
    }
    if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = 2;
        ctx.stroke();
    }
    ctx.restore();
}

// Path helper for rounded rect
function drawRoundedRectPath(x, y, width, height, radius) {
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(x, y, width, height, radius);
    } else {
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }
}

// ==================================================
// 5. VISUAL DESIGN: CUTE ARCADE PLAYER CHARACTER
// ==================================================
function drawPlayer() {
    const px = player.x;
    const py = player.y;
    const pw = player.width;  // 40
    const ph = player.height; // 40

    ctx.save();

    // 1. Subtle Shadow Underneath
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(px + pw / 2, py + ph + 4, pw * 0.45, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Soft Cyan Outer Glow Aura
    ctx.save();
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(0, 240, 255, 0.15)';
    drawRoundedRectPath(px - 2, py - 2, pw + 4, ph + 4, 12);
    ctx.fill();
    ctx.restore();

    // 3. Main Player Body (Vibrant Blue-Cyan Gradient)
    const bodyGrad = ctx.createLinearGradient(px, py, px, py + ph);
    bodyGrad.addColorStop(0, '#00f0ff');  // Electric cyan top
    bodyGrad.addColorStop(0.5, '#0088ff'); // Mid cyan-blue
    bodyGrad.addColorStop(1, '#0044cc');  // Deep arcade blue bottom

    ctx.save();
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 10;
    drawRoundedRectPath(px, py, pw, ph, 10);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Crisp Cyan Outline
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // 4. Glossy Highlight across the top
    const highlightGrad = ctx.createLinearGradient(px, py, px, py + ph * 0.4);
    highlightGrad.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
    highlightGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.save();
    drawRoundedRectPath(px + 3, py + 3, pw - 6, ph * 0.35, 6);
    ctx.fillStyle = highlightGrad;
    ctx.fill();
    ctx.restore();

    // 5. Cute Antenna on Top Center
    ctx.save();
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + pw / 2, py);
    ctx.lineTo(px + pw / 2, py - 6);
    ctx.stroke();
    // Glowing Antenna Tip
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(px + pw / 2, py - 6, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 6. Cute Visor Screen & Expressive Eyes
    const visorX = px + 5;
    const visorY = py + 10;
    const visorW = pw - 10;
    const visorH = 18;

    // Dark Glassy Visor Background
    ctx.save();
    drawRoundedRectPath(visorX, visorY, visorW, visorH, 6);
    ctx.fillStyle = '#060d1a';
    ctx.fill();
    ctx.strokeStyle = '#00d2ff';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Expressive Eyes inside Visor
    playerEyeBlink = (playerEyeBlink + 1) % 180;
    const isBlinking = playerEyeBlink > 172;

    const eyeY = visorY + visorH / 2;
    const leftEyeX = visorX + visorW * 0.32;
    const rightEyeX = visorX + visorW * 0.68;

    ctx.fillStyle = '#00f0ff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 8;

    if (isBlinking) {
        // Blinking eye lines
        ctx.beginPath();
        ctx.rect(leftEyeX - 3, eyeY - 1, 6, 2);
        ctx.rect(rightEyeX - 3, eyeY - 1, 6, 2);
        ctx.fill();
    } else {
        // Cute glowing circle eyes with pupil highlights
        ctx.beginPath();
        ctx.arc(leftEyeX, eyeY, 4, 0, Math.PI * 2);
        ctx.arc(rightEyeX, eyeY, 4, 0, Math.PI * 2);
        ctx.fill();

        // White Pupil Glint
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(leftEyeX - 1.5, eyeY - 1.5, 1.5, 0, Math.PI * 2);
        ctx.arc(rightEyeX - 1.5, eyeY - 1.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    // 7. Side Ear Caps
    ctx.save();
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = 1;
    // Left ear cap
    ctx.fillRect(px - 2, py + 14, 3, 10);
    ctx.strokeRect(px - 2, py + 14, 3, 10);
    // Right ear cap
    ctx.fillRect(px + pw - 1, py + 14, 3, 10);
    ctx.strokeRect(px + pw - 1, py + 14, 3, 10);
    ctx.restore();

    ctx.restore();
}

// ==================================================
// 6. VISUAL DESIGN: UPGRADED ASTEROIDS / FALLING ROCKS
// ==================================================

// Rock visual themes
const ROCK_THEMES = [
    {
        name: 'Volcanic Fire',
        mainGradient: ['#3a201b', '#180d0a'],
        crackColor: '#ff4500',
        glowColor: '#ff2200',
        particleColors: ['#ff4500', '#ff8c00', '#ffd700']
    },
    {
        name: 'Cyber Toxic',
        mainGradient: ['#1c3323', '#0a160d'],
        crackColor: '#00ff66',
        glowColor: '#00cc44',
        particleColors: ['#00ff66', '#39ff14', '#a3ff00']
    },
    {
        name: 'Plasma Cosmic',
        mainGradient: ['#301a36', '#140817'],
        crackColor: '#ff007f',
        glowColor: '#d500f9',
        particleColors: ['#ff007f', '#e040fb', '#7c4dff']
    },
    {
        name: 'Cryo Frost',
        mainGradient: ['#182d3b', '#0a141c'],
        crackColor: '#00e5ff',
        glowColor: '#00b0ff',
        particleColors: ['#00e5ff', '#80d8ff', '#ffffff']
    }
];

function assignRockVisual(rock) {
    const themeIndex = Math.floor(Math.random() * ROCK_THEMES.length);
    rock.theme = ROCK_THEMES[themeIndex];
    
    // Pre-generate crater details for this rock
    rock.craters = [];
    const numCraters = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < numCraters; i++) {
        const dist = Math.random() * (rock.radius * 0.5);
        const angle = Math.random() * Math.PI * 2;
        rock.craters.push({
            cx: Math.cos(angle) * dist,
            cy: Math.sin(angle) * dist,
            r: Math.random() * (rock.radius * 0.22) + 3
        });
    }
    
    // Pre-generate inner crack lines
    rock.crackBranches = [];
    const numCracks = Math.floor(Math.random() * 3) + 2;
    for (let i = 0; i < numCracks; i++) {
        const startAngle = Math.random() * Math.PI * 2;
        const midDist = rock.radius * (0.3 + Math.random() * 0.3);
        const endAngle = startAngle + (Math.random() - 0.5) * 1.2;
        const endDist = rock.radius * (0.7 + Math.random() * 0.2);
        
        rock.crackBranches.push({
            x1: 0,
            y1: 0,
            x2: Math.cos(startAngle) * midDist,
            y2: Math.sin(startAngle) * midDist,
            x3: Math.cos(endAngle) * endDist,
            y3: Math.sin(endAngle) * endDist
        });
    }
}

function spawnRock() {
    const minRadius = 18;
    const maxRadius = 36;
    const radius = Math.random() * (maxRadius - minRadius) + minRadius;
    const x = Math.random() * (canvas.width - radius * 2) + radius;
    const y = -radius - 10;

    const baseSpeed = Math.random() * 2.5 + 3.0;
    const speed = baseSpeed + Math.min(score * 0.08, 4.5);

    const numPoints = Math.floor(Math.random() * 3) + 7;
    const offsetAngles = [];
    for (let i = 0; i < numPoints; i++) {
        offsetAngles.push((Math.PI * 2 / numPoints) * i);
    }
    const vertexDistances = [];
    for (let i = 0; i < numPoints; i++) {
        vertexDistances.push(radius * (0.8 + Math.random() * 0.4));
    }

    const rock = {
        x,
        y,
        radius,
        speed,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.04,
        numPoints,
        offsetAngles,
        vertexDistances
    };

    assignRockVisual(rock);
    rocks.push(rock);
}

function drawRock(rock) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rotation);

    const theme = rock.theme || ROCK_THEMES[0];

    // 1. Soft Outer Theme Glow
    ctx.save();
    ctx.shadowColor = theme.glowColor;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    for (let i = 0; i < rock.numPoints; i++) {
        const angle = rock.offsetAngles[i];
        const dist = rock.vertexDistances[i];
        const vx = Math.cos(angle) * dist;
        const vy = Math.sin(angle) * dist;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fillStyle = theme.mainGradient[0];
    ctx.fill();
    ctx.restore();

    // 2. 3D Radial Shading for Asteroid Base Body
    ctx.beginPath();
    for (let i = 0; i < rock.numPoints; i++) {
        const angle = rock.offsetAngles[i];
        const dist = rock.vertexDistances[i];
        const vx = Math.cos(angle) * dist;
        const vy = Math.sin(angle) * dist;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
    }
    ctx.closePath();

    const radGrad = ctx.createRadialGradient(
        -rock.radius * 0.3, -rock.radius * 0.3, rock.radius * 0.1,
        0, 0, rock.radius * 1.2
    );
    radGrad.addColorStop(0, theme.mainGradient[0]);
    radGrad.addColorStop(1, theme.mainGradient[1]);
    ctx.fillStyle = radGrad;
    ctx.fill();

    // Dark Border Outline
    ctx.strokeStyle = '#050911';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 3. Draw Craters
    if (rock.craters) {
        rock.craters.forEach(crater => {
            ctx.save();
            ctx.beginPath();
            ctx.arc(crater.cx, crater.cy, crater.r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.fill();
            ctx.strokeStyle = theme.mainGradient[0];
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.restore();
        });
    }

    // 4. Draw Glowing Internal Cracks/Veins
    if (rock.crackBranches) {
        ctx.save();
        ctx.shadowColor = theme.glowColor;
        ctx.shadowBlur = 8;
        ctx.strokeStyle = theme.crackColor;
        ctx.lineWidth = 2;
        ctx.beginPath();

        rock.crackBranches.forEach(b => {
            ctx.moveTo(b.x1, b.y1);
            ctx.lineTo(b.x2, b.y2);
            ctx.lineTo(b.x3, b.y3);
        });
        ctx.stroke();
        ctx.restore();
    }

    ctx.restore();
}

function drawRocks() {
    rocks.forEach(rock => {
        drawRock(rock);
    });
}

// ==================================================
// 7. PARTICLES & PARTICLES SYSTEM
// ==================================================

function addPlayerTrail() {
    particles.push({
        x: player.x + player.width / 2 + (Math.random() - 0.5) * 12,
        y: player.y + player.height - 4,
        vx: (Math.random() - 0.5) * 1.2,
        vy: Math.random() * 2 + 1.5,
        size: Math.random() * 4 + 2,
        color: Math.random() > 0.3 ? '#00f0ff' : '#a5f3fc',
        life: 0.8,
        decay: Math.random() * 0.04 + 0.03
    });
}

function createExplosion(x, y, theme) {
    const palette = (theme && theme.particleColors) ? theme.particleColors : ['#ff4500', '#ff8c00', '#ffd700'];
    for (let i = 0; i < 30; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 7 + 2;
        particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: Math.random() * 5 + 2,
            color: palette[Math.floor(Math.random() * palette.length)],
            life: 1.0,
            decay: Math.random() * 0.035 + 0.02
        });
    }
}

function updateAndDrawParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;

        if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
        }

        ctx.save();
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    ctx.globalAlpha = 1.0;
}

// ==================================================
// 8. HUD & ENVIRONMENT DRAWING
// ==================================================

function drawBackground() {
    // Deep Space Radial Background
    const bgGrad = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, 50,
        canvas.width / 2, canvas.height / 2, canvas.width * 0.7
    );
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(1, '#070a14');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Starfield Animation
    ctx.fillStyle = '#ffffff';
    stars.forEach(star => {
        if (gameState === 'PLAYING') {
            star.y += star.speed;
            if (star.y > canvas.height) {
                star.y = 0;
                star.x = Math.random() * canvas.width;
            }
        }
        ctx.globalAlpha = star.alpha;
        ctx.fillRect(star.x, star.y, star.size, star.size);
    });
    ctx.globalAlpha = 1.0;
}

function drawHUD() {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left';
    
    ctx.save();
    if (scorePopScale > 1.0) {
        ctx.scale(scorePopScale, scorePopScale);
        scorePopScale -= 0.02;
    }
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 8;
    ctx.fillText(`SCORE: ${score}`, 25, 35);
    ctx.restore();

    ctx.textAlign = 'right';
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`BEST: ${highScore}`, canvas.width - 25, 35);
}

// ==================================================
// 9. COLLISION DETECTION
// ==================================================
function checkCollisions() {
    for (let i = 0; i < rocks.length; i++) {
        const rock = rocks[i];

        const closestX = Math.max(player.x, Math.min(rock.x, player.x + player.width));
        const closestY = Math.max(player.y, Math.min(rock.y, player.y + player.height));

        const distanceX = rock.x - closestX;
        const distanceY = rock.y - closestY;
        const distanceSquared = (distanceX * distanceX) + (distanceY * distanceY);

        const collisionRadius = rock.radius * 0.85;

        if (distanceSquared < collisionRadius * collisionRadius) {
            playHitSound();
            createExplosion(player.x + 20, player.y + 20, rock.theme);
            screenShakeTimer = 15;
            triggerGameOver();
            break;
        }
    }
}

// ==================================================
// 10. SCREEN DRAWING FUNCTIONS
// ==================================================

function drawMenu() {
    drawBackground();

    ctx.save();
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ROCK RUSH', canvas.width / 2, 110);
    ctx.restore();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Dodge the rocks. Survive as long as you can!', canvas.width / 2, 150);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`HIGH SCORE: ${highScore}`, canvas.width / 2, 195);

    // START GAME Button
    drawRoundedRect(startButton.x, startButton.y, startButton.width, startButton.height, 12, '#3b82f6', '#60a5fa');

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(startButton.text, canvas.width / 2, startButton.y + 32);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '15px sans-serif';
    ctx.fillText('Controls: ← → or A/D  |  Press P to Pause', canvas.width / 2, 335);
}

function drawPauseScreen() {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', canvas.width / 2, 200);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px sans-serif';
    ctx.fillText('Press P to Resume', canvas.width / 2, 250);
}

function drawGameOverScreen() {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, 105);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`Score: ${score}`, canvas.width / 2, 155);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`Best: ${highScore}`, canvas.width / 2, 190);

    // PLAY AGAIN Button
    drawRoundedRect(playAgainButton.x, playAgainButton.y, playAgainButton.width, playAgainButton.height, 12, '#22c55e', '#4ade80');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(playAgainButton.text, canvas.width / 2, playAgainButton.y + 29);

    // MAIN MENU Button
    drawRoundedRect(mainMenuButton.x, mainMenuButton.y, mainMenuButton.width, mainMenuButton.height, 12, '#3b82f6', '#60a5fa');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(mainMenuButton.text, canvas.width / 2, mainMenuButton.y + 29);
}

// ==================================================
// 11. GAME STATE TRANSITIONS
// ==================================================

function startGame() {
    getAudioContext();
    playStartSound();

    gameState = 'PLAYING';
    score = 0;
    rocks = [];
    particles = [];
    spawnTimer = 0;

    player.x = canvas.width / 2 - player.width / 2;
    canvas.style.cursor = 'default';
}

function triggerGameOver() {
    gameState = 'GAME_OVER';

    if (score > highScore) {
        highScore = score;
        try {
            localStorage.setItem('rockRushHighScore', highScore);
        } catch (e) {}
    }
}

function togglePause() {
    if (gameState === 'PLAYING') {
        gameState = 'PAUSED';
    } else if (gameState === 'PAUSED') {
        gameState = 'PLAYING';
    }
}

// ==================================================
// 12. UPDATE LOGIC
// ==================================================

function update() {
    if (gameState !== 'PLAYING') return;

    if (keys.left) player.x -= player.speed;
    if (keys.right) player.x += player.speed;

    // Keep player within canvas bounds
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > canvas.width) player.x = canvas.width - player.width;

    // Add trail effect while moving
    if (keys.left || keys.right) {
        addPlayerTrail();
    }

    spawnTimer++;
    const currentSpawnInterval = Math.max(20, 55 - Math.floor(score * 0.7));

    if (spawnTimer >= currentSpawnInterval) {
        spawnRock();
        if (score > 15 && Math.random() < 0.25) {
            spawnRock();
        }
        spawnTimer = 0;
    }

    // Update rocks (fall & rotate)
    for (let i = rocks.length - 1; i >= 0; i--) {
        const rock = rocks[i];
        rock.y += rock.speed;
        rock.rotation += rock.rotationSpeed;

        if (rock.y - rock.radius > canvas.height) {
            rocks.splice(i, 1);
            score++;
            scorePopScale = 1.25;
            playScoreSound();
            if (score > highScore) {
                highScore = score;
                try {
                    localStorage.setItem('rockRushHighScore', highScore);
                } catch (e) {}
            }
        }
    }

    checkCollisions();
}

// ==================================================
// 13. RENDER LOGIC
// ==================================================
function draw() {
    ctx.save();

    // Screen Shake Effect
    if (screenShakeTimer > 0) {
        const offsetX = (Math.random() - 0.5) * 12;
        const offsetY = (Math.random() - 0.5) * 12;
        ctx.translate(offsetX, offsetY);
        screenShakeTimer--;
    }

    if (gameState === 'MENU') {
        drawMenu();
    } else if (gameState === 'PLAYING' || gameState === 'PAUSED' || gameState === 'GAME_OVER') {
        drawBackground();
        drawPlayer();
        drawRocks();
        updateAndDrawParticles();
        drawHUD();

        if (gameState === 'PAUSED') {
            drawPauseScreen();
        } else if (gameState === 'GAME_OVER') {
            drawGameOverScreen();
        }
    }

    ctx.restore();
}

// ==================================================
// 14. MAIN GAME LOOP
// ==================================================
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// ==================================================
// 15. EVENT LISTENERS
// ==================================================

window.addEventListener('keydown', function(event) {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        keys.left = true;
    }
    if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        keys.right = true;
    }
    if (event.key === 'p' || event.key === 'P') {
        togglePause();
    }
});

window.addEventListener('keyup', function(event) {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        keys.left = false;
    }
    if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        keys.right = false;
    }
});

canvas.addEventListener('click', function(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const mouseX = (event.clientX - rect.left) * scaleX;
    const mouseY = (event.clientY - rect.top) * scaleY;

    if (gameState === 'MENU') {
        if (
            mouseX >= startButton.x &&
            mouseX <= startButton.x + startButton.width &&
            mouseY >= startButton.y &&
            mouseY <= startButton.y + startButton.height
        ) {
            playClickSound();
            startGame();
        }
    } else if (gameState === 'GAME_OVER') {
        if (
            mouseX >= playAgainButton.x &&
            mouseX <= playAgainButton.x + playAgainButton.width &&
            mouseY >= playAgainButton.y &&
            mouseY <= playAgainButton.y + playAgainButton.height
        ) {
            playClickSound();
            startGame();
        }
        else if (
            mouseX >= mainMenuButton.x &&
            mouseX <= mainMenuButton.x + mainMenuButton.width &&
            mouseY >= mainMenuButton.y &&
            mouseY <= mainMenuButton.y + mainMenuButton.height
        ) {
            playClickSound();
            gameState = 'MENU';
        }
    }
});

canvas.addEventListener('mousemove', function(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const mouseX = (event.clientX - rect.left) * scaleX;
    const mouseY = (event.clientY - rect.top) * scaleY;

    let hovering = false;
    if (gameState === 'MENU') {
        if (
            mouseX >= startButton.x &&
            mouseX <= startButton.x + startButton.width &&
            mouseY >= startButton.y &&
            mouseY <= startButton.y + startButton.height
        ) {
            hovering = true;
        }
    } else if (gameState === 'GAME_OVER') {
        if (
            (mouseX >= playAgainButton.x && mouseX <= playAgainButton.x + playAgainButton.width && mouseY >= playAgainButton.y && mouseY <= playAgainButton.y + playAgainButton.height) ||
            (mouseX >= mainMenuButton.x && mouseX <= mainMenuButton.x + mainMenuButton.width && mouseY >= mainMenuButton.y && mouseY <= mainMenuButton.y + mainMenuButton.height)
        ) {
            hovering = true;
        }
    }

    canvas.style.cursor = hovering ? 'pointer' : 'default';
});

const btnLeft = document.getElementById('btnLeft');
const btnRight = document.getElementById('btnRight');

if (btnLeft && btnRight) {
    ['touchstart', 'mousedown'].forEach(evtType => {
        btnLeft.addEventListener(evtType, function(e) {
            e.preventDefault();
            keys.left = true;
        });
    });
    ['touchend', 'mouseup', 'mouseleave'].forEach(evtType => {
        btnLeft.addEventListener(evtType, function(e) {
            e.preventDefault();
            keys.left = false;
        });
    });

    ['touchstart', 'mousedown'].forEach(evtType => {
        btnRight.addEventListener(evtType, function(e) {
            e.preventDefault();
            keys.right = true;
        });
    });
    ['touchend', 'mouseup', 'mouseleave'].forEach(evtType => {
        btnRight.addEventListener(evtType, function(e) {
            e.preventDefault();
            keys.right = false;
        });
    });
}

// Start Main Loop
requestAnimationFrame(gameLoop);
