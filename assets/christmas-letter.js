// Christmas letter: an envelope that opens, and a photo card slides out, then flips over to show the message.
// Tapping the card turns it over again.
// Edit the words in LETTER below. It appears on every homepage load until the `until` date;
// adding #letter to the homepage address always opens it.
(function () {
    var LETTER = {
        title: 'Merry Christmas Besties 🎅🏽🎅🏽🎅🏽',
        message: [         // one entry per paragraph
            'As we celebrate this season, may our hearts be filled with love, joy and the spirit of giving❤️',
            'From all of us at Besties, we wish you and your family a beautiful Christmas filled with love, peace and happiness❤️'
        ],
        until: '2026-12-31' // last day it appears by itself (leave '' for no end date)
    };
    var PHOTO_TIME = 3500; // ms the photo shows before the card flips to the message
    var DELAY = 1500;      // ms to wait once the loading screen has gone

    if (typeof HTMLDialogElement !== 'function') return;

    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var dlg, env, card, flipTimer, timers = [];

    // Everything is sized from --w (the envelope width) so the card always matches the envelope.
    var css = '' +
        'dialog.cl-dlg { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; background: none; overflow: hidden; font-family: "Montserrat", sans-serif; }' +
        'dialog.cl-dlg::backdrop { background: rgba(45, 30, 70, 0.72); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); }' +
        '.cl-dlg [hidden] { display: none !important; }' +
        '.cl-stage { position: absolute; inset: 0; display: flex; align-items: center; align-items: safe center; justify-content: center; padding: 16px; overflow: hidden auto; }' +
        '.cl-env { --w: max(250px, min(460px, 88vw, 53vh)); --h: calc(var(--w) * 0.62); --rise: calc(var(--w) * 1.15); --tuck: calc(var(--h) * 0.56); position: relative; flex: none; width: var(--w); height: var(--h); margin-top: 0; perspective: 1100px; animation: clArrive 0.7s cubic-bezier(0.2, 0.9, 0.3, 1.15) both; transition: margin-top 1.1s cubic-bezier(0.3, 0.8, 0.3, 1); }' +
        '@keyframes clArrive { from { opacity: 0; transform: translateY(60px) rotate(-5deg) scale(0.9); } to { opacity: 1; transform: none; } }' +
        '.cl-back { position: absolute; inset: 0; z-index: 1; border-radius: 10px; background: #d94c7f; box-shadow: 0 24px 40px rgba(20, 8, 40, 0.45); }' +
        /* the slot hides the part of the card below the envelope, but lets it rise out of the top */
        '.cl-slot { position: absolute; inset: 0; z-index: 2; clip-path: inset(-300vh -30px 0 -30px round 0 0 10px 10px); }' +
        '.cl-card { position: absolute; top: 0; left: 3%; right: 3%; height: calc(var(--rise) + var(--tuck)); perspective: 1400px; font-size: calc(var(--w) * 0.05); transform: translateY(4%); transition: transform 1.1s cubic-bezier(0.3, 0.8, 0.3, 1); }' +
        '.cl-card:focus { outline: none; }' +
        '.cl-flip { position: absolute; inset: 0; transform-style: preserve-3d; -webkit-transform-style: preserve-3d; transition: transform 0.9s cubic-bezier(0.45, 0.05, 0.3, 1); }' +
        '.cl-card.is-flipped .cl-flip { transform: rotateY(180deg); }' +
        '.cl-face { position: absolute; inset: 0; box-sizing: border-box; padding: 0.8em 0.8em var(--tuck); border-radius: 10px 10px 0 0; background: #fffaf5; backface-visibility: hidden; -webkit-backface-visibility: hidden; }' +
        '.cl-face img { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: 6px; }' +
        '.cl-tip { position: absolute; left: 50%; bottom: calc(var(--tuck) * 0.52); transform: translateX(-50%); padding: 0.35em 1em; border-radius: 999px; background: #ffd84d; color: #5b3a78; font-size: max(12px, 0.8em); font-weight: 700; line-height: 1.4; white-space: nowrap; animation: clNudge 1.6s ease-in-out infinite; }' +
        '@keyframes clNudge { 50% { transform: translateX(-50%) scale(1.07); } }' +
        '.cl-words { transform: rotateY(180deg); display: flex; flex-direction: column; justify-content: center; padding-left: 1.2em; padding-right: 1.2em; text-align: center; }' +
        '.cl-dlg .cl-words h2 { margin: 0 0 0.6em; font-family: "Childlike", "Fredoka", sans-serif; font-size: 1.75em; line-height: 1.2; color: #d63a74; background: none; -webkit-text-fill-color: currentColor; }' +
        '.cl-words h2 span { white-space: nowrap; }' +
        '.cl-dlg .cl-words p { margin: 0 0 0.8em; font-size: 1em; font-weight: 500; line-height: 1.5; color: #45385a; }' +
        '.cl-dlg .cl-turn { position: absolute; inset: 0 0 calc(var(--tuck) * 0.4); width: 100%; padding: 0; border: 0; border-radius: 10px; background: none; cursor: pointer; }' +
        '.cl-dlg .cl-turn:focus { outline: none; } .cl-dlg .cl-turn:focus-visible { outline: 3px solid #ffd84d; outline-offset: -3px; }' +
        '.cl-front { position: absolute; inset: 0; z-index: 3; border-radius: 10px; overflow: hidden; pointer-events: none; }' +
        '.cl-front::before { content: ""; position: absolute; inset: 0; background: #ff86ae; clip-path: polygon(0 0, 50% 54%, 100% 0, 100% 100%, 0 100%); }' +
        '.cl-front::after { content: ""; position: absolute; inset: 0; background: #ff7aa6; clip-path: polygon(0 100%, 50% 46%, 100% 100%); }' +
        '.cl-flap { position: absolute; left: 0; right: 0; top: 0; height: 60%; z-index: 4; transform-origin: 50% 0; transition: transform 0.6s ease-in-out; }' +
        '.cl-flap::before { content: ""; position: absolute; inset: 0; background: #ff5f95; clip-path: polygon(0 0, 100% 0, 50% 100%); }' +
        '.cl-seal { position: absolute; z-index: 5; left: 50%; top: 58%; width: 66px; height: 66px; margin: -33px 0 0 -33px; border-radius: 50%; background: #ffd84d; box-shadow: 0 4px 10px rgba(90, 20, 60, 0.35), inset 0 0 0 5px rgba(255, 255, 255, 0.45); font-size: 1.8rem; line-height: 66px; text-align: center; transition: transform 0.3s ease, opacity 0.3s ease; }' +
        '.cl-env:hover .cl-seal { transform: scale(1.08); }' +
        '.cl-hint { position: absolute; left: -10px; right: -10px; top: calc(100% + 22px); color: #fff; text-align: center; font-size: 1rem; font-weight: 600; transition: opacity 0.2s; }' +
        '.cl-hint b { display: block; font-family: "Childlike", "Fredoka", sans-serif; font-size: 1.4rem; line-height: 1.3; }' +
        '.cl-dlg .cl-open { position: absolute; inset: 0 0 -90px; z-index: 6; width: 100%; padding: 0; border: 0; background: none; cursor: pointer; }' +
        '.cl-dlg .cl-open:focus-visible { outline: none; } .cl-open:focus-visible ~ .cl-hint b { text-decoration: underline; text-underline-offset: 5px; }' +
        '.cl-env.is-open .cl-flap { transform: rotateX(180deg); }' +
        '.cl-env.is-open .cl-seal, .cl-env.is-open .cl-hint { opacity: 0; }' +
        '.cl-env.is-open .cl-seal { transform: scale(0.4); }' +
        '.cl-env.is-out { margin-top: var(--rise); }' +
        '.cl-env.is-out .cl-hint { display: none; }' +
        '.cl-env.is-out .cl-flap { z-index: 1; }' +
        '.cl-env.is-out .cl-card { transform: translateY(calc(var(--rise) * -1)); }' +
        '.cl-dlg .cl-close { position: absolute; z-index: 10; top: max(12px, env(safe-area-inset-top)); right: 12px; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: #fff; color: #5b3a78; box-shadow: 0 4px 14px rgba(20, 8, 40, 0.3); font-size: 1.6rem; line-height: 1; cursor: pointer; }' +
        '.cl-close:focus-visible { outline: 3px solid #ffd84d; outline-offset: 2px; }' +
        '.cl-bits { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 6; }' +
        '.cl-bits i { position: absolute; top: -24px; width: 9px; height: 15px; border-radius: 2px; animation: clFall linear both; }' +
        '@keyframes clFall { to { transform: translate3d(var(--x), 110vh, 0) rotate(var(--r)); } }' +
        '@media (prefers-reduced-motion: reduce) { .cl-dlg * { animation: none !important; transition: none !important; } }';

    function build() {
        var style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);

        dlg = document.createElement('dialog');
        dlg.className = 'cl-dlg';
        dlg.setAttribute('aria-label', 'Christmas letter');
        dlg.innerHTML =
            '<div class="cl-stage"><div class="cl-env">' +
                '<button type="button" class="cl-open" aria-label="You have a Christmas letter. Open it."></button>' +
                '<div class="cl-back"></div>' +
                '<div class="cl-slot"><div class="cl-card" tabindex="-1">' +
                    '<div class="cl-flip">' +
                        '<div class="cl-face"><img src="assets/christmas-letter-photo.webp" width="900" height="1099" alt="Four Besties in Christmas jumpers and tinsel, smiling by the fireplace"><span class="cl-tip" aria-hidden="true">↻ Tap to flip</span></div>' +
                        '<div class="cl-face cl-words"><h2></h2><span class="cl-tip" aria-hidden="true">↻ Tap to flip</span></div>' +
                    '</div>' +
                    '<button type="button" class="cl-turn" aria-label="Turn the card over"></button>' +
                '</div></div>' +
                '<div class="cl-front"></div><div class="cl-flap"></div>' +
                '<div class="cl-seal" aria-hidden="true">🎄</div>' +
                '<div class="cl-hint" aria-hidden="true"><b>You&rsquo;ve got a Christmas letter!</b>Tap the envelope to open it</div>' +
            '</div></div>' +
            '<div class="cl-bits" aria-hidden="true"></div>' +
            '<button type="button" class="cl-close" aria-label="Close">&times;</button>';

        env = dlg.querySelector('.cl-env');
        card = dlg.querySelector('.cl-card');
        var words = dlg.querySelector('.cl-words'), at = LETTER.title.lastIndexOf(' ') + 1;
        // Keep the last word (the row of emojis) together on one line.
        var last = document.createElement('span');
        last.textContent = LETTER.title.slice(at);
        words.firstChild.append(LETTER.title.slice(0, at), last);
        LETTER.message.forEach(function (text) {
            var p = document.createElement('p');
            p.textContent = text;
            words.insertBefore(p, words.lastChild);
        });

        document.body.appendChild(dlg);
        dlg.querySelector('.cl-open').addEventListener('click', openEnvelope);
        dlg.querySelector('.cl-turn').addEventListener('click', function () {
            clearTimeout(flipTimer);
            card.classList.toggle('is-flipped');
        });
        dlg.querySelector('.cl-close').addEventListener('click', function () { dlg.close(); });
        dlg.addEventListener('click', function (e) { if (e.target.classList.contains('cl-stage')) dlg.close(); });
        dlg.addEventListener('close', function () {
            timers.forEach(clearTimeout); timers = [];
            document.documentElement.style.overflow = '';
            if (isLink() && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
        });
    }

    function later(fn, ms) { var t = setTimeout(fn, calm ? 0 : ms); timers.push(t); return t; }

    function openEnvelope() {
        if (env.classList.contains('is-open')) return;
        env.classList.add('is-open');
        later(function () {
            env.classList.add('is-out');
            card.inert = false;
            card.focus({ preventScroll: true });
            dlg.querySelector('.cl-open').hidden = true;
            confetti();
        }, 600);
        flipTimer = later(function () { card.classList.add('is-flipped'); }, 600 + 1100 + PHOTO_TIME);
    }

    function confetti() {
        if (calm) return;
        var box = dlg.querySelector('.cl-bits'), colours = ['#FF6B9D', '#FFD84D', '#D5A6E0', '#87CEEB', '#ffffff'];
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
        var button = dlg.querySelector('.cl-open');
        env.className = 'cl-env';
        card.inert = true;
        card.classList.remove('is-flipped');
        button.hidden = false;
        dlg.querySelector('.cl-bits').textContent = '';
        document.documentElement.style.overflow = 'hidden';
        dlg.showModal();
        button.focus({ preventScroll: true });
    }

    function isLink() { return location.hash.toLowerCase() === '#letter'; }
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
    else if (!expired()) whenClear(DELAY);
    window.addEventListener('hashchange', function () { if (isLink()) show(); });
})();
