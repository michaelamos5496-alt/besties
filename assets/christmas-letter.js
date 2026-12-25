// Christmas letter pop-up: a sealed envelope that opens to show a letter with photos.
// Edit the words in LETTER below. It pops up once per visit until the `until` date;
// adding #letter to the homepage address always opens it.
(function () {
    var LETTER = {
        title: 'Merry Christmas Besties 🎅🏽🎅🏽🎅🏽',
        message: [         // one entry per paragraph
            'As we celebrate this season, may our hearts be filled with love, joy and the spirit of giving❤️',
            'From all of us at Besties, we wish you and your family a beautiful Christmas filled with love, peace and happiness❤️'
        ],
        until: '2026-12-31' // last day it pops up by itself (leave '' for no end date)
    };
    var DELAY = 1500;      // ms to wait once the loading screen has gone
    var SEEN = 'bestiesChristmasLetterSeen';

    if (typeof HTMLDialogElement !== 'function') return;

    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var dlg, timers = [];

    var css = '' +
        'dialog.bd-dlg { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; background: none; overflow: hidden; font-family: "Montserrat", sans-serif; }' +
        'dialog.bd-dlg::backdrop { background: rgba(45, 30, 70, 0.72); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); }' +
        '.bd-dlg [hidden] { display: none !important; }' +
        '.bd-stage { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 16px; }' +
        /* envelope */
        '.bd-dlg .bd-env { --w: min(400px, 84vw); position: relative; display: block; width: var(--w); height: calc(var(--w) * 0.66); padding: 0; border: 0; background: none; cursor: pointer; perspective: 1100px; font: inherit; filter: drop-shadow(0 24px 40px rgba(20, 8, 40, 0.45)); animation: bdArrive 0.7s cubic-bezier(0.2, 0.9, 0.3, 1.15) both; transition: transform 0.6s ease, opacity 0.5s ease; }' +
        '.bd-dlg .bd-env:focus-visible { outline: none; } .bd-env:focus-visible .bd-hint b { text-decoration: underline; text-underline-offset: 5px; }' +
        '.bd-env span { display: block; }' +
        '.bd-back { position: absolute; inset: 0; z-index: 1; border-radius: 10px; background: #d94c7f; }' +
        '.bd-mini { position: absolute; z-index: 2; left: 6%; right: 6%; top: 6%; height: 88%; border-radius: 8px; background: #fffaf5; overflow: hidden; transition: transform 0.9s cubic-bezier(0.3, 0.8, 0.3, 1); }' +
        '.bd-mini img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 50% 55%; border: 8px solid #fffaf5; box-sizing: border-box; }' +
        '.bd-front { position: absolute; inset: 0; z-index: 3; border-radius: 10px; overflow: hidden; }' +
        '.bd-front::before { content: ""; position: absolute; inset: 0; background: #ff86ae; clip-path: polygon(0 0, 50% 54%, 100% 0, 100% 100%, 0 100%); }' +
        '.bd-front::after { content: ""; position: absolute; inset: 0; background: #ff7aa6; clip-path: polygon(0 100%, 50% 46%, 100% 100%); }' +
        '.bd-flap { position: absolute; left: 0; right: 0; top: 0; height: 60%; z-index: 4; transform-origin: 50% 0; transition: transform 0.6s ease-in-out; }' +
        '.bd-flap::before { content: ""; position: absolute; inset: 0; background: #ff5f95; clip-path: polygon(0 0, 100% 0, 50% 100%); }' +
        '.bd-seal { position: absolute; z-index: 5; left: 50%; top: 58%; width: 66px; height: 66px; margin: -33px 0 0 -33px; border-radius: 50%; background: #ffd84d; color: #5b3a78; box-shadow: 0 4px 10px rgba(90, 20, 60, 0.35), inset 0 0 0 5px rgba(255, 255, 255, 0.45); font-size: 1.8rem; line-height: 66px; text-align: center; transition: transform 0.3s ease, opacity 0.3s ease; }' +
        '.bd-env:hover .bd-seal { transform: scale(1.08); }' +
        '.bd-hint { position: absolute; left: 0; right: 0; top: calc(100% + 22px); color: #fff; text-align: center; font-size: 1rem; font-weight: 600; transition: opacity 0.2s; }' +
        '.bd-hint b { display: block; font-family: "Childlike", "Fredoka", sans-serif; font-size: 1.5rem; line-height: 1.3; }' +
        '.bd-env.is-open .bd-flap { transform: rotateX(180deg); }' +
        '.bd-env.is-open .bd-seal, .bd-env.is-open .bd-hint { opacity: 0; }' +
        '.bd-env.is-open .bd-seal { transform: scale(0.4); }' +
        '.bd-env.is-rising .bd-flap { z-index: 1; }' +
        '.bd-env.is-rising .bd-mini { transform: translateY(-62%); }' +
        '.bd-env.is-gone { transform: translateY(45vh); opacity: 0; }' +
        '@keyframes bdArrive { from { opacity: 0; transform: translateY(60px) rotate(-5deg) scale(0.9); } to { opacity: 1; transform: none; } }' +
        /* letter */
        '.bd-card { position: relative; width: min(860px, 100%); max-height: calc(100dvh - 32px); overflow: auto; border-radius: 18px; background: #fffaf5; box-shadow: 0 30px 80px rgba(20, 8, 40, 0.5); display: grid; grid-template-columns: 42% 1fr; animation: bdCard 0.55s cubic-bezier(0.2, 0.85, 0.3, 1.05) both; }' +
        '.bd-card:focus { outline: none; }' +
        '@keyframes bdCard { from { opacity: 0; transform: translateY(-40px) scale(0.72); } to { opacity: 1; transform: none; } }' +
        '.bd-card img { display: block; width: 100%; height: auto; }' +
        '.bd-card .bd-tall { grid-column: 1; grid-row: 1 / span 2; height: 0; min-height: 100%; object-fit: cover; object-position: 50% 45%; }' +
        '.bd-words { grid-column: 2; padding: 2.4rem 2rem 1.25rem; text-align: center; }' +
        '.bd-card .bd-words h2 { margin: 0 0 1rem; font-family: "Childlike", "Fredoka", sans-serif; font-size: clamp(1.8rem, 5vw, 2.6rem); line-height: 1.1; color: #d63a74; background: none; -webkit-text-fill-color: currentColor; }' +
        '.bd-card .bd-words p { margin: 0 0 0.9rem; color: #45385a; font-size: 1rem; line-height: 1.7; white-space: pre-line; }' +
        '.bd-wide { grid-column: 2; padding: 0 2rem 2rem; }' +
        '.bd-wide img { aspect-ratio: 3 / 2; object-fit: cover; border-radius: 12px; }' +
        '.bd-dlg .bd-close { position: absolute; z-index: 10; top: max(14px, env(safe-area-inset-top)); right: 14px; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: #fff; color: #5b3a78; box-shadow: 0 4px 14px rgba(20, 8, 40, 0.3); font-size: 1.6rem; line-height: 1; cursor: pointer; }' +
        '.bd-close:focus-visible { outline: 3px solid #ffd84d; outline-offset: 2px; }' +
        '@media (max-width: 680px) {' +
            '.bd-card { grid-template-columns: 1fr; }' +
            '.bd-wide, .bd-words, .bd-card .bd-tall { grid-column: 1; grid-row: auto; }' +
            '.bd-wide { order: -1; padding: 0; } .bd-wide img { border-radius: 0; }' +
            '.bd-words { padding: 1.6rem 1.4rem 1.5rem; } .bd-card .bd-tall { order: 2; height: auto; min-height: 0; }' +
        '}' +
        /* confetti */
        '.bd-bits { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 6; }' +
        '.bd-bits i { position: absolute; top: -24px; width: 9px; height: 15px; border-radius: 2px; animation: bdFall linear both; }' +
        '@keyframes bdFall { to { transform: translate3d(var(--x), 110vh, 0) rotate(var(--r)); } }' +
        '@media (prefers-reduced-motion: reduce) { .bd-dlg *, .bd-dlg *::before { animation: none !important; transition: none !important; } }';

    function build() {
        var style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);

        dlg = document.createElement('dialog');
        dlg.className = 'bd-dlg';
        dlg.setAttribute('aria-label', 'Christmas letter');
        dlg.innerHTML =
            '<div class="bd-stage">' +
                '<button type="button" class="bd-env" aria-label="You have a Christmas letter. Open it.">' +
                    '<span class="bd-back"></span>' +
                    '<span class="bd-mini"><img src="assets/christmas-letter-wide.webp" alt=""></span>' +
                    '<span class="bd-front"></span><span class="bd-flap"></span>' +
                    '<span class="bd-seal">🎄</span>' +
                    '<span class="bd-hint"><b>You&rsquo;ve got a Christmas letter!</b>Tap the envelope to open it</span>' +
                '</button>' +
                '<article class="bd-card" tabindex="-1" hidden>' +
                    '<img class="bd-tall" src="assets/christmas-letter-tall.webp" width="1071" height="1500" alt="Four Besties in Christmas jumpers and tinsel, smiling by the fireplace">' +
                    '<div class="bd-words"><h2></h2></div>' +
                    '<div class="bd-wide"><img src="assets/christmas-letter-wide.webp" width="1400" height="934" alt="Four Besties laughing together on a rug surrounded by presents"></div>' +
                '</article>' +
            '</div>' +
            '<div class="bd-bits" aria-hidden="true"></div>' +
            '<button type="button" class="bd-close" aria-label="Close">&times;</button>';

        var words = dlg.querySelector('.bd-words');
        words.firstChild.textContent = LETTER.title;
        LETTER.message.forEach(function (text) {
            var p = document.createElement('p');
            p.textContent = text;
            words.appendChild(p);
        });

        document.body.appendChild(dlg);
        dlg.querySelector('.bd-env').addEventListener('click', openEnvelope);
        dlg.querySelector('.bd-close').addEventListener('click', function () { dlg.close(); });
        dlg.addEventListener('click', function (e) { if (e.target.classList.contains('bd-stage')) dlg.close(); });
        dlg.addEventListener('close', function () {
            timers.forEach(clearTimeout); timers = [];
            document.documentElement.style.overflow = '';
            if (isLink() && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
        });
    }

    function later(fn, ms) { timers.push(setTimeout(fn, calm ? 0 : ms)); }

    function openEnvelope() {
        var env = dlg.querySelector('.bd-env');
        if (env.classList.contains('is-open')) return;
        env.classList.add('is-open');
        later(function () { env.classList.add('is-rising'); }, 600);
        later(function () { env.classList.add('is-gone'); }, 1600);
        later(function () {
            var card = dlg.querySelector('.bd-card');
            env.hidden = true;
            card.hidden = false;
            card.scrollTop = 0;
            card.focus({ preventScroll: true });
            confetti();
        }, 1950);
    }

    function confetti() {
        if (calm) return;
        var box = dlg.querySelector('.bd-bits'), colours = ['#FF6B9D', '#FFD84D', '#D5A6E0', '#87CEEB', '#ffffff'];
        for (var i = 0; i < 60; i++) {
            var bit = document.createElement('i');
            bit.style.cssText = 'left:' + Math.random() * 100 + '%;background:' + colours[i % 5] +
                ';animation-duration:' + (2.4 + Math.random() * 2.2) + 's;animation-delay:' + Math.random() * 0.9 +
                's;--x:' + (Math.random() * 160 - 80) + 'px;--r:' + (Math.random() * 1400 - 700) + 'deg';
            box.appendChild(bit);
        }
        later(function () { box.textContent = ''; }, 6000);
    }

    function show() {
        if (!dlg) build();
        if (dlg.open) return;
        var env = dlg.querySelector('.bd-env');
        env.className = 'bd-env';
        env.hidden = false;
        dlg.querySelector('.bd-card').hidden = true;
        dlg.querySelector('.bd-bits').textContent = '';
        document.documentElement.style.overflow = 'hidden';
        dlg.showModal();
        env.focus({ preventScroll: true });
        try { sessionStorage.setItem(SEEN, '1'); } catch (e) {}
    }

    function isLink() { return location.hash.toLowerCase() === '#letter'; }
    function seen() { try { return sessionStorage.getItem(SEEN); } catch (e) { return null; } }
    function expired() { return LETTER.until && Date.now() > new Date(LETTER.until + 'T23:59:59').getTime(); }

    // Wait for the loading screen, and never cover another open dialog.
    function whenClear(delay) {
        if (document.documentElement.classList.contains('splash-on') || document.querySelector('dialog[open]')) {
            setTimeout(function () { whenClear(delay); }, 300);
        } else {
            setTimeout(function () { if (document.querySelector('dialog[open]')) whenClear(delay); else show(); }, delay);
        }
    }

    if (isLink()) whenClear(300);
    else if (!expired() && !seen()) whenClear(DELAY);
    window.addEventListener('hashchange', function () { if (isLink()) show(); });
})();
