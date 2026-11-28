/* Zuzu celebration: confetti + announcement card the first time the homepage opens
   in a browser session. A floating confetti button then stays on the homepage (including
   on refreshes); clicking it pops confetti again and opens Zuzu's story.
   To retire it, remove the <script> tag from index.html. */
(function () {
    var STORY = 'news-zuzu-pearson-award.html';
    var KEY = 'besties-zuzu-celebration-seen';
    var seen = false;
    try { seen = !!sessionStorage.getItem(KEY); } catch (e) {}

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var css = '' +
        '.zc-overlay{position:fixed;inset:0;z-index:9998;background:rgba(45,53,97,.55);display:flex;align-items:center;justify-content:center;padding:20px;opacity:0;transition:opacity .35s ease}' +
        '.zc-overlay.zc-show{opacity:1}' +
        '.zc-card{position:relative;width:min(420px,100%);max-height:calc(100vh - 40px);overflow:auto;background:#fff;border-radius:22px;box-shadow:0 24px 60px rgba(0,0,0,.3);text-align:center;transform:scale(.85) translateY(20px);transition:transform .45s cubic-bezier(.2,1.4,.4,1);font-family:Montserrat,sans-serif}' +
        '.zc-overlay.zc-show .zc-card{transform:none}' +
        '.zc-card img{width:100%;height:240px;object-fit:cover;object-position:center 30%;display:block;border-radius:22px 22px 0 0}' +
        '.zc-body{padding:1.4rem 1.5rem 1.6rem}' +
        '.zc-tag{display:inline-block;background:rgba(255,107,157,.12);color:#FF6B9D;font-size:.72rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;padding:.3rem .75rem;border-radius:999px;margin-bottom:.7rem}' +
        '.zc-card h2{font-family:Fredoka,sans-serif;font-size:1.6rem;line-height:1.25;color:#2d3561;margin:0 0 .6rem;background:none;-webkit-text-fill-color:currentColor}' +
        '.zc-card p{color:#555;font-size:.95rem;line-height:1.65;margin:0 0 1.2rem}' +
        '.zc-card p strong{color:#FF6B9D}' +
        '.zc-actions{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center}' +
        '.zc-btn{display:inline-block;padding:12px 24px;border-radius:8px;font-weight:700;text-decoration:none;font-size:.95rem;cursor:pointer;font-family:inherit;border:0}' +
        '.zc-primary{background:linear-gradient(135deg,#FF6B9D 0%,#D5A6E0 100%);color:#fff}' +
        '.zc-ghost{background:#f2f2f5;color:#333}' +
        '.zc-close{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.9);color:#333;font-size:1.4rem;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.15)}' +
        '.zc-close:focus-visible,.zc-btn:focus-visible{outline:3px solid #FF6B9D;outline-offset:2px}' +
        '.zc-canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999}' +
        '.zc-fab{text-decoration:none;position:fixed;right:20px;bottom:20px;z-index:1500;display:flex;align-items:center;gap:.5rem;padding:0 18px 0 6px;height:56px;border:0;border-radius:999px;background:linear-gradient(135deg,#FF6B9D 0%,#D5A6E0 100%);color:#fff;font-family:Montserrat,sans-serif;font-weight:700;font-size:.9rem;cursor:pointer;box-shadow:0 10px 26px rgba(255,107,157,.45);opacity:0;transform:translateY(30px) scale(.8);transition:opacity .4s ease,transform .5s cubic-bezier(.2,1.4,.4,1)}' +
        '.zc-fab.zc-show{opacity:1;transform:none;animation:zcFloat 2.6s ease-in-out .6s infinite}' +
        '.zc-fab-icon{width:44px;height:44px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font-size:1.5rem;animation:zcWiggle 1.8s ease-in-out infinite}' +
        '.zc-fab:hover{box-shadow:0 14px 32px rgba(255,107,157,.6)}' +
        '.zc-fab:focus-visible{outline:3px solid #2d3561;outline-offset:3px}' +
        '.zc-fab.zc-pop{animation:zcPop .45s ease}' +
        '@keyframes zcFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}' +
        '@keyframes zcWiggle{0%,100%{transform:rotate(0)}20%{transform:rotate(-14deg)}40%{transform:rotate(12deg)}60%{transform:rotate(-6deg)}80%{transform:rotate(4deg)}}' +
        '@keyframes zcPop{0%{transform:scale(1)}40%{transform:scale(1.25)}100%{transform:scale(.9)}}' +
        '@media (max-width:640px){.zc-fab{right:14px;bottom:14px;padding:0 14px 0 6px;font-size:.85rem}}' +
        '@media (prefers-reduced-motion:reduce){.zc-fab.zc-show,.zc-fab-icon{animation:none}}';

    function addStyles() {
        if (document.getElementById('zcStyles')) return;
        var style = document.createElement('style');
        style.id = 'zcStyles';
        style.textContent = css;
        document.head.appendChild(style);
    }

    function start() {
        addStyles();
        if (seen) { showFab(); return; }
        try { sessionStorage.setItem(KEY, '1'); } catch (e) {}

        var overlay = document.createElement('div');
        overlay.className = 'zc-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-labelledby', 'zcTitle');
        overlay.innerHTML =
            '<div class="zc-card">' +
                '<button type="button" class="zc-close" aria-label="Close">&times;</button>' +
                '<img src="assets/zuzu-thumb-800.jpg" alt="Zuzu smiling in her Besties polo">' +
                '<div class="zc-body">' +
                    '<div class="zc-tag">🎉 Celebrating</div>' +
                    '<h2 id="zcTitle">Congratulations, Zuzu!</h2>' +
                    '<p>Our Bestie Zuzu achieved the <strong>highest mark in Ghana</strong> in the 2025/26 Pearson English Achievement Test and earned an Outstanding Pearson Learner Award!</p>' +
                    '<div class="zc-actions">' +
                        '<a class="zc-btn zc-primary" href="' + STORY + '">Read Her Story</a>' +
                        '<button type="button" class="zc-btn zc-ghost zc-dismiss">Yay, Zuzu! 🎊</button>' +
                    '</div>' +
                '</div>' +
            '</div>';
        document.body.appendChild(overlay);

        var lastFocus = document.activeElement;
        overlay.offsetWidth;
        setTimeout(function () { overlay.classList.add('zc-show'); }, 30);
        var closeBtn = overlay.querySelector('.zc-close');
        setTimeout(function () { closeBtn.focus({ preventScroll: true }); }, 50);

        var stopConfetti = reduceMotion ? function () {} : confetti();

        function close() {
            overlay.classList.remove('zc-show');
            document.removeEventListener('keydown', onKey);
            stopConfetti();
            setTimeout(function () { overlay.remove(); }, 350);
            if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
            setTimeout(showFab, 500);
        }
        function onKey(e) { if (e.key === 'Escape') close(); }
        document.addEventListener('keydown', onKey);
        closeBtn.addEventListener('click', close);
        overlay.querySelector('.zc-dismiss').addEventListener('click', function () {
            if (!reduceMotion) confetti(true);
            close();
        });
        overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    }

    // Floating confetti button: pops confetti from itself, then opens Zuzu's story.
    function showFab() {
        if (document.querySelector('.zc-fab')) return;
        var fab = document.createElement('a');
        fab.className = 'zc-fab';
        fab.href = STORY;
        fab.setAttribute('aria-label', "Celebrate Zuzu and read her story");
        fab.innerHTML = '<span class="zc-fab-icon" aria-hidden="true">🎉</span><span>Yay, Zuzu!</span>';
        document.body.appendChild(fab);
        fab.offsetWidth; // apply start state before animating in
        setTimeout(function () { fab.classList.add('zc-show'); }, 30);
        fab.addEventListener('click', function (e) {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // let new-tab clicks through
            e.preventDefault();
            fab.classList.remove('zc-show');
            fab.classList.add('zc-pop');
            if (reduceMotion) { location.href = STORY; return; }
            var r = fab.getBoundingClientRect();
            confetti(true, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
            setTimeout(function () { location.href = STORY; }, 1100);
        });
    }

    // Lightweight canvas confetti. Returns a function that stops new pieces.
    function confetti(short, origin) {
        var canvas = document.createElement('canvas');
        canvas.className = 'zc-canvas';
        document.body.appendChild(canvas);
        var ctx = canvas.getContext('2d');
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var W, H;
        function size() {
            W = window.innerWidth; H = window.innerHeight;
            canvas.width = W * dpr; canvas.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        size();
        window.addEventListener('resize', size);

        var colors = ['#FF6B9D', '#D5A6E0', '#FFD23F', '#2d3561', '#4ADE80', '#60A5FA', '#FF8C42'];
        var pieces = [];
        function burst(x, y, n, spread, power) {
            for (var i = 0; i < n; i++) {
                var angle = (-90 + (Math.random() - 0.5) * spread) * Math.PI / 180;
                var speed = power * (0.5 + Math.random() * 0.7);
                pieces.push({
                    x: x, y: y,
                    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                    w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
                    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
                    tilt: Math.random() * Math.PI, vt: 0.05 + Math.random() * 0.1,
                    color: colors[(Math.random() * colors.length) | 0],
                    shape: Math.random() < 0.3 ? 'circle' : 'rect',
                    life: 0
                });
            }
        }

        var small = W < 640;
        var n = small ? 70 : 130;
        if (origin) {
            burst(origin.x, origin.y, small ? 120 : 180, 140, small ? 15 : 19);
        } else {
            burst(W * 0.15, H, n, 50, small ? 16 : 22);
            burst(W * 0.85, H, n, 50, small ? 16 : 22);
        }
        if (!short) {
            setTimeout(function () { burst(W * 0.5, H, n, 70, small ? 18 : 24); }, 450);
        }

        // Gentle rain from the top for a few seconds
        var raining = !short;
        var rainUntil = Date.now() + 3500;

        var running = true, raf;
        function frame() {
            ctx.clearRect(0, 0, W, H);
            if (raining && Date.now() < rainUntil && pieces.length < 500) {
                for (var k = 0; k < 3; k++) {
                    pieces.push({
                        x: Math.random() * W, y: -20, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 2,
                        w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
                        r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
                        tilt: Math.random() * Math.PI, vt: 0.05 + Math.random() * 0.1,
                        color: colors[(Math.random() * colors.length) | 0],
                        shape: Math.random() < 0.3 ? 'circle' : 'rect', life: 0
                    });
                }
            }
            for (var i = pieces.length - 1; i >= 0; i--) {
                var p = pieces[i];
                p.vy += 0.35; p.vx *= 0.985; p.vy *= 0.985;
                p.x += p.vx + Math.sin(p.tilt) * 0.8; p.y += p.vy;
                p.r += p.vr; p.tilt += p.vt; p.life++;
                if (p.y > H + 40 || p.life > 600) { pieces.splice(i, 1); continue; }
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.r);
                ctx.fillStyle = p.color;
                if (p.shape === 'circle') {
                    ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill();
                } else {
                    ctx.scale(1, Math.cos(p.tilt));
                    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                }
                ctx.restore();
            }
            if (pieces.length || (raining && Date.now() < rainUntil)) {
                raf = requestAnimationFrame(frame);
            } else {
                cleanup();
            }
        }
        function cleanup() {
            if (!running) return;
            running = false;
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', size);
            canvas.remove();
        }
        raf = requestAnimationFrame(frame);
        return function stop() { raining = false; };
    }

    // Wait for the homepage splash screen to finish fading before celebrating.
    function whenSplashGone(cb) {
        var root = document.documentElement, waited = 0;
        (function check() {
            if (!root.classList.contains('splash-on') || waited > 6000) return setTimeout(cb, 900);
            waited += 100;
            setTimeout(check, 100);
        })();
    }
    function go() { whenSplashGone(start); }
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go);
})();
