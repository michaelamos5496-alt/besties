/* Besties Christmas theme (sitewide): fairy lights and snowfall.
   To switch Christmas off after the season, remove <script src="assets/christmas.js"> from each page. */
(function () {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var onWonderland = /christmas\.html$/.test(location.pathname);

    /* ---------- styles ---------- */
    var css = [
        '.xmas-lights{position:absolute;top:0;left:0;right:0;height:34px;pointer-events:none;z-index:950;overflow:hidden;',
        "background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='20'%3E%3Cpath d='M0 2 Q24 18 48 2' fill='none' stroke='%232f5d3a' stroke-width='2'/%3E%3C/svg%3E\") repeat-x 0 0;}",
        '.xmas-lights i{position:absolute;top:10px;width:9px;height:13px;margin-left:-4.5px;border-radius:50% 50% 50% 50%/40% 40% 60% 60%;background:var(--c);box-shadow:0 2px 10px 1px var(--c);}',
        '.xmas-lights i::before{content:"";position:absolute;top:-3px;left:2px;width:5px;height:4px;border-radius:1px;background:#3b4a3f;}',
        '@keyframes xmasTwinkle{0%,100%{opacity:1;box-shadow:0 2px 12px 2px var(--c)}50%{opacity:.35;box-shadow:0 0 0 0 transparent}}',
        '.xmas-lights.twinkle i{animation:xmasTwinkle 1.6s ease-in-out infinite;}',
        '.xmas-lights.in-nav{top:calc(100% - 3px);left:18px;right:18px;height:30px;}',
        '.xmas-badge{position:fixed;left:16px;bottom:16px;z-index:890;display:inline-flex;align-items:center;gap:6px;padding:10px 16px;border-radius:999px;',
        'background:linear-gradient(135deg,#e8203a 0%,#ff6b9d 100%);color:#fff;font:700 0.85rem/1 "Fredoka","Montserrat",sans-serif;letter-spacing:.02em;text-decoration:none;',
        'box-shadow:0 8px 22px rgba(232,32,58,.35);transition:transform .25s ease,box-shadow .25s ease;}',
        '.xmas-badge:hover{transform:translateY(-3px) scale(1.03);box-shadow:0 12px 26px rgba(232,32,58,.45);}',
        '.xmas-badge:focus-visible{outline:3px solid #2f5d3a;outline-offset:3px;}',
        '@media (max-width:480px){.xmas-badge{left:12px;bottom:12px;padding:9px 13px;font-size:.8rem;}}'
    ].join('\n');
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    /* ---------- fairy lights ---------- */
    var COLORS = ['#ff3b5c', '#ffd84d', '#3ccf6e', '#ff6b9d', '#5aa9ff'];
    var lights = document.createElement('div');
    lights.className = 'xmas-lights' + (reduce ? '' : ' twinkle');
    lights.setAttribute('aria-hidden', 'true');
    function buildLights() {
        lights.innerHTML = '';
        var n = Math.ceil(document.documentElement.clientWidth / 48);
        for (var i = 0; i < n; i++) {
            var b = document.createElement('i');
            b.style.left = (i * 48 + 24) + 'px';
            b.style.setProperty('--c', COLORS[i % COLORS.length]);
            b.style.animationDelay = ((i % 5) * 0.32) + 's';
            lights.appendChild(b);
        }
    }
    buildLights();
    var navBar = document.querySelector('.navbar .nav-dock, .site-bar-inner');
    if (navBar) { lights.classList.add('in-nav'); navBar.appendChild(lights); }
    else document.body.appendChild(lights);
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(buildLights, 150); });

    /* Wonderland button removed for now (the Wonderland page is switched off).
       To bring it back, re-add a link to christmas.html here. */

    /* ---------- snowfall ---------- */
    if (reduce) return;
    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:900;';
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var SNOW = onWonderland
        ? ['rgba(255,255,255,', 'rgba(255,255,255,', 'rgba(255,214,231,', 'rgba(214,232,255,']
        : ['rgba(150,190,240,', 'rgba(255,140,180,', 'rgba(200,170,235,', 'rgba(170,205,245,'];
    var w, h, flakes = [], running = true, last = 0;

    function make(anywhere) {
        var star = Math.random() < 0.28;
        return {
            x: Math.random() * w, y: anywhere ? Math.random() * h : -20,
            r: star ? 5 + Math.random() * 4 : 1.8 + Math.random() * 2.6, star: star,
            vy: 18 + Math.random() * 32, sway: 10 + Math.random() * 22,
            phase: Math.random() * Math.PI * 2, spin: (Math.random() - 0.5) * 0.8, rot: Math.random() * Math.PI,
            a: 0.45 + Math.random() * 0.4, c: SNOW[(Math.random() * SNOW.length) | 0]
        };
    }
    function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = window.innerWidth; h = window.innerHeight;
        canvas.width = w * dpr; canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var n = w < 768 ? 22 : 45;
        while (flakes.length < n) flakes.push(make(true));
        flakes.length = n;
    }
    function drawStar(f) {
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
        ctx.strokeStyle = f.c + f.a + ')'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
        ctx.beginPath();
        for (var i = 0; i < 3; i++) {
            var ang = i * Math.PI / 3, dx = Math.cos(ang) * f.r, dy = Math.sin(ang) * f.r;
            ctx.moveTo(-dx, -dy); ctx.lineTo(dx, dy);
        }
        ctx.stroke(); ctx.restore();
    }
    function frame(t) {
        if (!running) return;
        var dt = last ? Math.min((t - last) / 1000, 0.05) : 0.016;
        last = t;
        ctx.clearRect(0, 0, w, h);
        for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i];
            f.phase += dt * 0.9; f.y += f.vy * dt; f.x += Math.sin(f.phase) * f.sway * dt; f.rot += f.spin * dt;
            if (f.y > h + 20) { flakes[i] = make(false); continue; }
            if (f.star) drawStar(f);
            else { ctx.beginPath(); ctx.fillStyle = f.c + f.a + ')'; ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); }
        }
        requestAnimationFrame(frame);
    }
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) running = false;
        else if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
    });
    window.addEventListener('resize', resize);
    resize();
    requestAnimationFrame(frame);
})();
