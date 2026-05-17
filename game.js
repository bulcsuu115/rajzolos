


const { Engine, Render, Runner, Bodies, Body, Composite, Events, Mouse, Vector, Query } = Matter;


class SoundManager {
    constructor() {
        this.ctx = null;
        this.enabled = false;
    }
    init() {}
    play(freq, dur, type = 'sine', vol = 0.15) {}
    draw() {}
    place() {}
    collision(v) {}
    win() {}
    click() {}
}



function simplifyPath(pts, tol) {
    if (pts.length <= 2) return pts.slice();
    let mx = 0, mi = 0;
    const s = pts[0], e = pts[pts.length - 1];
    const dx = e.x - s.x, dy = e.y - s.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    for (let i = 1; i < pts.length - 1; i++) {
        let d;
        if (len < 0.001) {
            d = Math.hypot(pts[i].x - s.x, pts[i].y - s.y);
        } else {
            d = Math.abs(dy * pts[i].x - dx * pts[i].y + e.x * s.y - e.y * s.x) / len;
        }
        if (d > mx) { mx = d; mi = i; }
    }
    if (mx > tol) {
        const l = simplifyPath(pts.slice(0, mi + 1), tol);
        const r = simplifyPath(pts.slice(mi), tol);
        return l.slice(0, -1).concat(r);
    }
    return [s, e];
}


function createBodyFromPath(points, Bodies) {
    const simplified = simplifyPath(points, 4);
    if (simplified.length < 2) return null;
    const parts = [];
    for (let i = 0; i < simplified.length - 1; i++) {
        const p1 = simplified[i], p2 = simplified[i + 1];
        const dx = p2.x - p1.x, dy = p2.y - p1.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len < 2) continue;
        const angle = Math.atan2(dy, dx);
        const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
        parts.push(Bodies.rectangle(mx, my, len + 2, 7, { angle }));
    }
    if (parts.length === 0) return null;
    const body = Body.create({
        parts, friction: 0.1, restitution: 0.2, density: 0.008,
        label: 'drawn', render: { type: 'drawn' }
    });
    return body;
}


class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.sound = new SoundManager();
        this.engine = null;
        this.state = 'menu';
        this.currentLevel = 0;
        this.levelData = null;
        this.drawingPoints = [];
        this.isDrawing = false;
        this.drawnBodies = [];
        this.ink = 100;
        this.maxInk = 100;
        this.timer = 0;
        this.won = false;
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.VW = 800;
        this.VH = 600;
        this.lastTime = 0;
        this.winDelay = 0;
        this.particles = [];
        this.saveData = this.loadSave();
        this.setupCanvas();
        this.setupInput();
        this.buildLevelGrid();
        this.bgImage = new Image();
        this.bgImage.src = 'image.png';
        this.loop = this.loop.bind(this);
        requestAnimationFrame(this.loop);
    }


    loadSave() {
        try {
            const d = JSON.parse(localStorage.getItem('rajzolj_save'));
            if (d && d.unlocked) return d;
        } catch(e) {}
        return { unlocked: 1, stars: {} };
    }
    save() {
        localStorage.setItem('rajzolj_save', JSON.stringify(this.saveData));
    }


    setupCanvas() {
        const resize = () => {
            const w = window.innerWidth, h = window.innerHeight;
            this.canvas.width = w; this.canvas.height = h;
            const sx = w / this.VW, sy = h / this.VH;
            this.scale = Math.min(sx, sy);
            this.offsetX = (w - this.VW * this.scale) / 2;
            this.offsetY = (h - this.VH * this.scale) / 2;
        };
        window.addEventListener('resize', resize);
        resize();
    }


    toVirtual(cx, cy) {
        return {
            x: (cx - this.offsetX) / this.scale,
            y: (cy - this.offsetY) / this.scale
        };
    }

    isPointInsideStatic(pt) {
        if (!this.engine) return false;
        const statics = Composite.allBodies(this.engine.world).filter(b => b.isStatic && !b.isSensor);
        const hit = Query.point(statics, pt);
        return hit.length > 0;
    }

    isPointInsideNoDrawZone(pt) {
        if (!this.levelData || !this.levelData.noDrawZones) return false;
        return this.levelData.noDrawZones.some(zone => {
            return pt.x >= zone.x && pt.x <= zone.x + zone.w &&
                   pt.y >= zone.y && pt.y <= zone.y + zone.h;
        });
    }


    setupInput() {
        const getPos = (e) => {
            const r = this.canvas.getBoundingClientRect();
            if (e.touches) {
                return { x: e.touches[0].clientX - r.left, y: e.touches[0].clientY - r.top };
            }
            return { x: e.clientX - r.left, y: e.clientY - r.top };
        };

        const onDown = (e) => {
            e.preventDefault();
            this.sound.init();
            if (this.state !== 'playing' || this.won) return;
            const pos = getPos(e);
            const vp = this.toVirtual(pos.x, pos.y);

            if (vp.x < 0 || vp.x > this.VW || vp.y < 0 || vp.y > this.VH) return;
            if (this.isPointInsideStatic(vp) || this.isPointInsideNoDrawZone(vp)) return;
            if (this.ink <= 1) return;
            this.isDrawing = true;
            this.drawingPoints = [vp];
        };

        const onMove = (e) => {
            e.preventDefault();
            if (!this.isDrawing || this.state !== 'playing') return;
            const pos = getPos(e);
            const vp = this.toVirtual(pos.x, pos.y);
            if (this.isPointInsideStatic(vp) || this.isPointInsideNoDrawZone(vp)) {
                this.isDrawing = false;
                this.finishDrawing();
                return;
            }
            const last = this.drawingPoints[this.drawingPoints.length - 1];
            const dist = Math.hypot(vp.x - last.x, vp.y - last.y);
            if (dist < 3) return;

            const inkCost = dist * 0.06;
            if (this.ink - inkCost < 0) {
                this.isDrawing = false;
                this.finishDrawing();
                return;
            }
            this.ink -= inkCost;
            this.drawingPoints.push(vp);
            this.sound.draw();
        };

        const onUp = (e) => {
            if (e) e.preventDefault();
            if (!this.isDrawing) return;
            this.isDrawing = false;
            this.finishDrawing();
        };

        this.canvas.addEventListener('mousedown', onDown);
        this.canvas.addEventListener('mousemove', onMove);
        this.canvas.addEventListener('mouseup', onUp);
        this.canvas.addEventListener('mouseleave', onUp);
        this.canvas.addEventListener('touchstart', onDown, { passive: false });
        this.canvas.addEventListener('touchmove', onMove, { passive: false });
        this.canvas.addEventListener('touchend', onUp, { passive: false });
    }


    finishDrawing() {
        if (this.drawingPoints.length < 3) { this.drawingPoints = []; return; }
        const body = createBodyFromPath(this.drawingPoints, Bodies);
        if (body) {
            Composite.add(this.engine.world, body);
            this.drawnBodies.push(body);
            this.sound.place();
        }
        this.drawingPoints = [];
    }


    undoLastDraw() {
        if (this.drawnBodies.length === 0) return;
        const body = this.drawnBodies.pop();
        Composite.remove(this.engine.world, body);
        this.ink = Math.min(this.maxInk, this.ink + 15);
        this.sound.click();
    }


    buildLevelGrid() {
        const grid = document.getElementById('level-grid');
        grid.innerHTML = '';
        LEVELS.forEach((lv, i) => {
            const card = document.createElement('div');
            card.className = 'level-card' + (i + 1 > this.saveData.unlocked ? ' locked' : '');
            const stars = this.saveData.stars[lv.id] || 0;
            if (i + 1 <= this.saveData.unlocked) {
                card.innerHTML = `
                    <span class="level-num">${lv.id}</span>
                    <span class="level-stars">${'★'.repeat(stars).split('').map(s=>`<span class="earned">${s}</span>`).join('')}${'★'.repeat(3-stars).split('').map(s=>`<span class="empty">${s}</span>`).join('')}</span>
                `;
                card.onclick = () => { this.sound.click(); this.startLevel(i); };
            } else {
                card.innerHTML = '<span class="lock-icon">🔒</span>';
            }
            grid.appendChild(card);
        });
    }


    showScreen(id) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.querySelectorAll('.overlay').forEach(o => o.classList.remove('active'));
        const el = document.getElementById(id);
        if (el) el.classList.add('active');
    }
    showMainMenu() {
        this.state = 'menu';
        this.showScreen('main-menu');
    }
    showLevelSelect() {
        this.state = 'levelselect';
        this.buildLevelGrid();
        this.showScreen('level-select');
    }
    showPauseMenu() {
        if (this.state !== 'playing') return;
        this.state = 'paused';
        document.getElementById('pause-menu').classList.add('active');
    }
    resumeGame() {
        this.state = 'playing';
        document.getElementById('pause-menu').classList.remove('active');
        this.lastTime = performance.now();
    }


    toggleSound() {
        this.sound.enabled = !this.sound.enabled;
        document.getElementById('sound-icon').textContent = this.sound.enabled ? '🔊' : '🔇';
    }


    startLevel(index) {
        this.currentLevel = index;
        const levelDef = LEVELS[index];
        this.state = 'playing';
        this.won = false;
        this.timer = 0;
        this.ink = this.maxInk;
        this.drawnBodies = [];
        this.drawingPoints = [];
        this.isDrawing = false;
        this.winDelay = 0;
        this.particles = [];


        if (this.engine) Engine.clear(this.engine);
        this.engine = Engine.create({ gravity: { x: 0, y: 1.2 } });


        this.levelData = levelDef.create(Bodies, this.VW, this.VH);
        Composite.add(this.engine.world, this.levelData.bodies);


        Events.on(this.engine, 'collisionStart', (e) => {
            e.pairs.forEach(p => {
                const v = Math.hypot(
                    (p.bodyA.velocity?.x || 0) - (p.bodyB.velocity?.x || 0),
                    (p.bodyA.velocity?.y || 0) - (p.bodyB.velocity?.y || 0)
                );
                this.sound.collision(v);
            });
        });


        document.getElementById('hud-level-name').textContent = `${levelDef.id}. ${levelDef.name}`;
        document.getElementById('hud-objective').textContent = levelDef.objective;

        this.showScreen('game-view');
        this.lastTime = performance.now();
    }

    restartLevel() {
        document.querySelectorAll('.overlay').forEach(o => o.classList.remove('active'));
        this.startLevel(this.currentLevel);
    }

    nextLevel() {
        if (this.currentLevel + 1 < LEVELS.length) {
            document.querySelectorAll('.overlay').forEach(o => o.classList.remove('active'));
            this.startLevel(this.currentLevel + 1);
        } else {
            this.showLevelSelect();
        }
    }


    checkWinCondition(dt) {
        if (!this.levelData || this.won) return;
        const ld = this.levelData;
        let won = false;

        if (ld.winType === 'goal' || ld.winType === 'multi_goal') {
            if (ld.checkWin) {
                won = ld.checkWin();
            } else if (ld.ball && ld.goal) {
                const d = Math.hypot(
                    ld.ball.position.x - ld.goal.position.x,
                    ld.ball.position.y - ld.goal.position.y
                );
                won = d < 35;
            }
        } else if (ld.checkWin) {
            won = ld.checkWin(dt);
        }

        if (won) this.triggerWin();
    }

    triggerWin() {
        this.won = true;
        this.sound.win();

        const lv = LEVELS[this.currentLevel];
        let timeStars = 1, inkStars = 1;
        if (this.timer < lv.starTime[0]) timeStars = 3;
        else if (this.timer < lv.starTime[1]) timeStars = 2;
        const inkPct = (this.ink / this.maxInk) * 100;
        if (inkPct > lv.starInk[0]) inkStars = 3;
        else if (inkPct > lv.starInk[1]) inkStars = 2;
        const stars = Math.min(timeStars, inkStars);


        const prev = this.saveData.stars[lv.id] || 0;
        if (stars > prev) this.saveData.stars[lv.id] = stars;
        if (this.currentLevel + 2 > this.saveData.unlocked) {
            this.saveData.unlocked = Math.min(this.currentLevel + 2, LEVELS.length);
        }
        this.save();


        for (let i = 0; i < 40; i++) {
            this.particles.push({
                x: this.VW / 2, y: this.VH / 2,
                vx: (Math.random() - 0.5) * 12,
                vy: (Math.random() - 0.5) * 12 - 4,
                life: 1, color: ['#f1c40f','#e74c3c','#2ecc71','#3498db'][i % 4],
                size: 3 + Math.random() * 5
            });
        }


        setTimeout(() => {

            for (let i = 1; i <= 3; i++) {
                const el = document.getElementById('star-' + i);
                el.className = 'star' + (i <= stars ? ' earned' : '');
            }
            document.getElementById('stat-time').textContent = this.timer.toFixed(1) + 's';
            document.getElementById('stat-ink').textContent = Math.round(inkPct) + '%';

            document.getElementById('btn-next-level').style.display =
                this.currentLevel + 1 < LEVELS.length ? '' : 'none';
            document.getElementById('level-complete').classList.add('active');
        }, 800);
    }


    loop(now) {
        requestAnimationFrame(this.loop);
        const dt = Math.min((now - (this.lastTime || now)) / 1000, 0.05);
        this.lastTime = now;

        if (this.state === 'playing' && this.engine) {
            if (!this.won) this.timer += dt;
            Engine.update(this.engine, dt * 1000);
            this.checkWinCondition(dt);

            if (!this.isDrawing && this.ink < this.maxInk) {
                this.ink = Math.min(this.maxInk, this.ink + dt * 1.5);
            }

            document.getElementById('ink-fill').style.width = (this.ink / this.maxInk * 100) + '%';
            document.getElementById('timer-value').textContent = this.timer.toFixed(1) + 's';

            this.particles = this.particles.filter(p => {
                p.x += p.vx; p.y += p.vy; p.vy += 0.2;
                p.life -= dt * 1.5;
                return p.life > 0;
            });
        }

        this.render();
    }


    render() {
        const ctx = this.ctx;
        const W = this.canvas.width, H = this.canvas.height;
        ctx.clearRect(0, 0, W, H);

        if (this.state !== 'playing' && this.state !== 'paused' && this.state !== 'complete') return;
        if (!this.engine) return;


        if (this.bgImage.complete && this.bgImage.naturalWidth !== 0) {
            ctx.drawImage(this.bgImage, 0, 0, W, H);

            ctx.fillStyle = 'rgba(13, 13, 24, 0.4)';
            ctx.fillRect(0, 0, W, H);
        } else {
            ctx.fillStyle = '#0d0d18';
            ctx.fillRect(0, 0, W, H);
        }


        ctx.save();
        ctx.translate(this.offsetX, this.offsetY);
        ctx.scale(this.scale, this.scale);


        ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        ctx.lineWidth = 0.5;
        for (let x = 0; x < this.VW; x += 40) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.VH); ctx.stroke();
        }
        for (let y = 0; y < this.VH; y += 40) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.VW, y); ctx.stroke();
        }


        if (this.levelData && this.levelData.winType === 'lift' && this.levelData.liftTargetY) {
            ctx.save();
            ctx.strokeStyle = 'rgba(46,204,113,0.4)';
            ctx.lineWidth = 2;
            ctx.setLineDash([10, 6]);
            ctx.beginPath();
            ctx.moveTo(0, this.levelData.liftTargetY);
            ctx.lineTo(this.VW, this.levelData.liftTargetY);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = 'rgba(46,204,113,0.15)';
            ctx.fillRect(0, 0, this.VW, this.levelData.liftTargetY);
            ctx.font = '14px Outfit';
            ctx.fillStyle = 'rgba(46,204,113,0.6)';
            ctx.fillText('▲ CÉL VONAL', 20, this.levelData.liftTargetY - 8);
            ctx.restore();
        }


        if (this.levelData && this.levelData.noDrawZones) {
            ctx.save();
            this.levelData.noDrawZones.forEach(zone => {

                ctx.fillStyle = 'rgba(231, 76, 60, 0.08)';
                ctx.fillRect(zone.x, zone.y, zone.w, zone.h);


                ctx.strokeStyle = 'rgba(231, 76, 60, 0.4)';
                ctx.lineWidth = 1.5;
                ctx.setLineDash([8, 5]);
                ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
                ctx.setLineDash([]);


                ctx.fillStyle = 'rgba(231, 76, 60, 0.6)';
                ctx.font = '600 11px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('🔴 TILTOTT ZÓNA', zone.x + zone.w / 2, zone.y + zone.h / 2);
            });
            ctx.restore();
        }


        const allBodies = Composite.allBodies(this.engine.world);
        for (const body of allBodies) {
            this.renderBody(ctx, body);
        }


        if (this.drawingPoints.length > 1) {
            ctx.strokeStyle = '#e67e22';
            ctx.lineWidth = 7;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.globalAlpha = 0.7;
            ctx.beginPath();
            ctx.moveTo(this.drawingPoints[0].x, this.drawingPoints[0].y);
            for (let i = 1; i < this.drawingPoints.length; i++) {
                ctx.lineTo(this.drawingPoints[i].x, this.drawingPoints[i].y);
            }
            ctx.stroke();
            ctx.globalAlpha = 1;
        }


        this.particles.forEach(p => {
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1;

        ctx.restore();
    }


    renderBody(ctx, body) {
        const rt = body.render?.type;
        if (rt === 'hidden') return;


        if (body.circleRadius && body.circleRadius > 2) {
            const x = body.position.x, y = body.position.y, r = body.circleRadius;
            if (rt === 'ball' || rt === 'ball2') {
                const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
                if (rt === 'ball2') {
                    grad.addColorStop(0, '#9b59b6');
                    grad.addColorStop(1, '#6c3483');
                } else {
                    grad.addColorStop(0, '#f39c12');
                    grad.addColorStop(1, '#d35400');
                }
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(x, y, r, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = 'rgba(255,255,255,0.3)';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
            return;
        }


        if (rt === 'goal') {
            ctx.fillStyle = 'rgba(46,204,113,0.25)';
            ctx.strokeStyle = '#2ecc71';
            ctx.lineWidth = 2;
            const v = body.vertices;
            ctx.beginPath();
            ctx.moveTo(v[0].x, v[0].y);
            for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            const pulse = 0.5 + Math.sin(performance.now() * 0.004) * 0.3;
            ctx.shadowColor = '#2ecc71';
            ctx.shadowBlur = 15 * pulse;
            ctx.stroke();
            ctx.shadowBlur = 0;
            return;
        }


        if (rt === 'button') {
            ctx.fillStyle = 'rgba(231,76,60,0.4)';
            ctx.strokeStyle = '#e74c3c';
            ctx.lineWidth = 2;
            const v = body.vertices;
            ctx.beginPath();
            ctx.moveTo(v[0].x, v[0].y);
            for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            const pulse = 0.5 + Math.sin(performance.now() * 0.005) * 0.3;
            ctx.shadowColor = '#e74c3c';
            ctx.shadowBlur = 12 * pulse;
            ctx.stroke();
            ctx.shadowBlur = 0;
            return;
        }


        if (body.label === 'drawn') {
            ctx.fillStyle = '#e67e22';
            ctx.strokeStyle = '#d35400';
            ctx.lineWidth = 1;
            for (let i = body.parts.length > 1 ? 1 : 0; i < body.parts.length; i++) {
                const v = body.parts[i].vertices;
                ctx.beginPath();
                ctx.moveTo(v[0].x, v[0].y);
                for (let j = 1; j < v.length; j++) ctx.lineTo(v[j].x, v[j].y);
                ctx.closePath();
                ctx.fill();
            }
            return;
        }


        if (rt === 'target') {
            ctx.fillStyle = '#8e44ad';
            ctx.strokeStyle = '#9b59b6';
            ctx.lineWidth = 1.5;
            const v = body.vertices;
            ctx.beginPath();
            ctx.moveTo(v[0].x, v[0].y);
            for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            return;
        }


        if (body.isSensor) return;


        if (body.isStatic) {

            ctx.fillStyle = '#2c3e50';
            ctx.strokeStyle = '#34495e';
            ctx.lineWidth = 1.5;
            const v = body.vertices;
            ctx.beginPath();
            ctx.moveTo(v[0].x, v[0].y);
            for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            return;
        }


        ctx.fillStyle = '#7f8c8d';
        ctx.strokeStyle = '#95a5a6';
        ctx.lineWidth = 1;
        const v = body.vertices;
        ctx.beginPath();
        ctx.moveTo(v[0].x, v[0].y);
        for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
    }
}


const game = new Game();
