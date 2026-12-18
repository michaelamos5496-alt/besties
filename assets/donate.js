// Gift of Giving dialogs.
// [data-donate] links open a donate dialog with two ways to give:
//   - Cash: paid online with Paystack (card or mobile money), using the public key in assets/config.js.
//   - Items: continues to WhatsApp so drop-off or pick-up can be arranged.
// [data-signup] links open a sign-up dialog that also nudges towards donating.
// Without JS, or without <dialog> support, the links simply go straight to WhatsApp.
(function () {
    if (typeof HTMLDialogElement !== 'function') return;

    var CFG = window.BESTIES_CONFIG || {};
    var PAYSTACK_KEY = CFG.paystackKey || '';
    var PAY_READY = /^pk_(test|live)_/.test(PAYSTACK_KEY);
    var TEST_MODE = /^pk_test_/.test(PAYSTACK_KEY);
    var WA = 'https://wa.me/' + (CFG.whatsapp || '233248051774') + '?text=';
    var ITEMS_URL = WA + encodeURIComponent('Hi Besties! I\'d like to donate items to A Besties Christmas - The Gift of Giving for the children at House of Mercy.');
    var CASH_WA_URL = WA + encodeURIComponent('Hi Besties! I\'d like to send a cash donation to A Besties Christmas - The Gift of Giving for the children at House of Mercy.');
    var AMOUNTS = [50, 100, 200, 500];
    var GOAL = Math.max(0, Number(CFG.cashGoal) || 0);
    var RAISED = Math.max(0, Number(CFG.cashRaised) || 0);

    var ITEMS = [
        ['🥫', 'Groceries', 'Rice, oil, cereal, canned food, drinks'],
        ['👕', 'Clothing', 'Clean clothes and shoes for children'],
        ['🧼', 'Toiletries', 'Soap, toothpaste, diapers, sanitary pads'],
        ['🧸', 'Toys', 'Toys, games, books and stationery']
    ];

    var css = '' +
        'dialog.gog-dlg { position: fixed; inset: 0; margin: auto; height: fit-content; width: min(520px, calc(100% - 32px)); max-height: calc(100dvh - 32px); overflow: auto; padding: 0; border: 0; border-radius: 20px; background: #fff; box-shadow: 0 30px 80px rgba(45, 53, 97, 0.35); font-family: "Montserrat", sans-serif; }' +
        'dialog.gog-dlg::backdrop { background: rgba(45, 30, 70, 0.55); backdrop-filter: blur(3px); -webkit-backdrop-filter: blur(3px); }' +
        'dialog.gog-dlg[open] { animation: donateIn 0.3s ease-out; }' +
        '@keyframes donateIn { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }' +
        '@media (prefers-reduced-motion: reduce) { dialog.gog-dlg[open] { animation: none; } }' +
        '.dn-body { padding: 2rem 1.75rem 1.75rem; text-align: center; }' +
        '.dn-close { position: absolute; top: 10px; right: 10px; width: 38px; height: 38px; border: 0; border-radius: 50%; background: rgba(0,0,0,0.06); color: #333; font-size: 1.4rem; line-height: 1; cursor: pointer; }' +
        '.dn-close:hover { background: var(--besties-pink, #FF6B9D); color: #fff; }' +
        '.dn-body h2 { font-size: clamp(1.3rem, 4vw, 1.6rem); color: #2d3561; margin: 0 0 0.5rem; background: none; -webkit-text-fill-color: unset; -webkit-background-clip: unset; background-clip: unset; }' +
        '.dn-body p { color: #666; font-size: 0.95rem; line-height: 1.6; margin: 0 0 1.25rem; }' +
        '.dn-list { list-style: none; margin: 0 0 1.25rem; padding: 0; display: grid; gap: 10px; text-align: left; }' +
        '.dn-list li { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-radius: 12px; background: #fff5f9; }' +
        '.dn-list .dn-ico { font-size: 1.5rem; flex-shrink: 0; }' +
        '.dn-list strong { display: block; color: #2d3561; font-size: 0.95rem; }' +
        '.dn-list span.dn-sub { display: block; color: #777; font-size: 0.82rem; }' +
        '.dn-btns { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }' +
        '.dn-wa { display: inline-block; padding: 12px 26px; border-radius: 8px; background: #25D366; color: #fff; font-weight: 700; text-decoration: none; }' +
        '.dn-wa:hover { background: #1ebc59; }' +
        '.dn-later { padding: 10px 24px; border-radius: 8px; border: 2px solid var(--besties-pink, #FF6B9D); background: none; color: var(--besties-pink, #FF6B9D); font: inherit; font-weight: 700; cursor: pointer; }' +
        /* cash / items switch */
        '.dn-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 0 0 1.25rem; padding: 5px; border-radius: 14px; background: #f4effa; }' +
        '.dn-tab { padding: 10px 8px; border: 0; border-radius: 10px; background: none; color: #5b3a78; font: inherit; font-size: 0.92rem; font-weight: 700; cursor: pointer; }' +
        '.dn-tab[aria-selected="true"] { background: #fff; color: var(--besties-pink, #FF6B9D); box-shadow: 0 4px 14px rgba(91, 58, 120, 0.15); }' +
        '.dn-panel[hidden] { display: none; }' +
        /* cash form */
        '.dn-amts { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 0 0 10px; }' +
        '.dn-amt { padding: 10px 4px; border: 2px solid #f0dbe6; border-radius: 10px; background: #fff; color: #2d3561; font: inherit; font-weight: 700; cursor: pointer; }' +
        '.dn-amt[aria-pressed="true"] { border-color: var(--besties-pink, #FF6B9D); background: #fff0f5; color: var(--besties-pink, #FF6B9D); }' +
        '.dn-form { display: grid; gap: 10px; text-align: left; margin: 0 0 1rem; }' +
        '.dn-form label { display: block; color: #2d3561; font-size: 0.82rem; font-weight: 700; }' +
        '.dn-form label span.dn-opt { color: #999; font-weight: 500; }' +
        '.dn-form input { display: block; margin-top: 4px; width: 100%; box-sizing: border-box; padding: 11px 12px; border: 2px solid #eee; border-radius: 10px; font: inherit; font-size: 0.95rem; color: #333; }' +
        '.dn-form input:focus { outline: none; border-color: var(--besties-pink, #FF6B9D); }' +
        '.dn-form input[aria-invalid="true"] { border-color: #e5484d; }' +
        '.dn-pay { padding: 13px 28px; border: 0; border-radius: 8px; background: linear-gradient(135deg, var(--besties-purple, #9B59B6) 0%, var(--besties-pink, #FF6B9D) 100%); color: #fff; font: inherit; font-weight: 700; cursor: pointer; }' +
        '.dn-pay:disabled { opacity: 0.6; cursor: wait; }' +
        '.dn-err { color: #e5484d !important; font-size: 0.85rem !important; font-weight: 600; margin: 0 0 0.75rem !important; }' +
        '.dn-err:empty { display: none; }' +
        '.dn-note { font-size: 0.8rem !important; color: #888 !important; margin: 0.9rem 0 0 !important; }' +
        '.dn-test { display: inline-block; margin: 0 0 1rem; padding: 4px 10px; border-radius: 999px; background: #fff4d6; color: #8a5a00; font-size: 0.75rem; font-weight: 700; }' +
        '.dn-thanks .dn-big { font-size: 3rem; line-height: 1; margin: 0 0 0.5rem; }' +
        '.dn-ref { display: inline-block; margin: 0 0 1.25rem; padding: 6px 12px; border-radius: 8px; background: #f4effa; color: #5b3a78; font-size: 0.82rem; font-weight: 700; word-break: break-all; }' +
        '.dn-goal { margin: 0 0 1.25rem; padding: 0.9rem 1rem; border-radius: 14px; background: #fff5f9; text-align: left; }' +
        '.dn-goal-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin: 0 0 8px; font-size: 0.85rem; color: #666; }' +
        '.dn-goal-top strong { color: #2d3561; font-size: 1.05rem; }' +
        '.dn-goal-bar { height: 10px; border-radius: 999px; background: #f0e3ec; overflow: hidden; }' +
        '.dn-goal-fill { height: 100%; min-width: 4px; border-radius: inherit; background: linear-gradient(90deg, var(--besties-purple, #9B59B6), var(--besties-pink, #FF6B9D)); }' +
        '.dn-body p.dn-goal-sub { margin: 8px 0 0 !important; font-size: 0.8rem !important; color: #888 !important; }' +
        '@media (max-width: 400px) { .dn-amts { grid-template-columns: repeat(2, 1fr); } }' +
        /* sign-up */
        '.su-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 0 0 1.25rem; padding: 0; list-style: none; }' +
        '.su-chips li { padding: 6px 12px; border-radius: 999px; background: #f4effa; color: #5b3a78; font-size: 0.82rem; font-weight: 700; }' +
        '.su-chips li.su-price { background: #fff0f5; color: var(--besties-pink, #FF6B9D); }' +
        '.su-give { margin: 0 0 1.5rem; padding: 1rem 1.1rem; border-radius: 14px; background: #fff5f9; border: 1px dashed rgba(255, 107, 157, 0.45); text-align: left; }' +
        '.su-give p { margin: 0 0 0.6rem; color: #555; font-size: 0.9rem; line-height: 1.6; }' +
        '.su-give button { border: 0; background: none; padding: 0; color: var(--besties-pink, #FF6B9D); font: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer; text-decoration: underline; }';

    function cedis(n) { return 'GH&#8373;' + Math.round(n).toLocaleString('en-GB'); }
    // The bar shows online Paystack donations (counted by /api/raised) plus
    // CFG.cashRaised, any cash given by hand that you add in config.js.
    var online = 0;
    function goalInner() {
        var total = RAISED + online;
        var pct = Math.min(100, Math.round(total / GOAL * 100));
        return '<div class="dn-goal-top"><span><strong>' + cedis(total) + '</strong> raised</span><span>Goal: ' + cedis(GOAL) + '</span></div>' +
            '<div class="dn-goal-bar" role="progressbar" aria-label="Cash raised towards the goal" aria-valuemin="0" aria-valuemax="' + GOAL + '" aria-valuenow="' + Math.round(total) + '" aria-valuetext="' + Math.round(total) + ' of ' + GOAL + ' cedis raised"><div class="dn-goal-fill" style="width:' + pct + '%"></div></div>' +
            '<p class="dn-goal-sub">' + (total <= 0 ? 'Nothing raised yet. Be the first to give! 💝'
                : total >= GOAL ? 'Goal reached! Thank you. Every extra cedi still helps. 🎉'
                : pct + '% of the way there. ' + cedis(GOAL - total) + ' to go.') + '</p>';
    }
    var goalBox = GOAL ? '<div class="dn-goal">' + goalInner() + '</div>' : '';
    function drawGoal() {
        var box = GOAL && dialogs.donate && dialogs.donate.querySelector('.dn-goal');
        if (box) box.innerHTML = goalInner();
    }
    var lastFetch = 0;
    function refreshRaised() {
        if (!GOAL || !window.fetch || Date.now() - lastFetch < 30000) return;
        lastFetch = Date.now();
        fetch('/api/raised').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
            if (j && typeof j.raised === 'number' && j.raised >= online) { online = j.raised; drawGoal(); }
        }).catch(function () {});
    }

    var cashPanel = goalBox + (PAY_READY
        ? '<p>Give any amount and we&rsquo;ll use it to buy what the children need most.</p>' +
          (TEST_MODE ? '<span class="dn-test">Test mode: no real money is charged</span>' : '') +
          '<div class="dn-amts" role="group" aria-label="Choose an amount">' + AMOUNTS.map(function (a) {
              return '<button type="button" class="dn-amt" data-amt="' + a + '" aria-pressed="' + (a === 100) + '">GH&#8373;' + a + '</button>';
          }).join('') + '</div>' +
          '<div class="dn-form">' +
            '<label>Or enter your own amount (GH&#8373;)<input type="number" inputmode="decimal" min="1" step="any" data-f="amount" value="100"></label>' +
            '<label>Your name<input type="text" autocomplete="name" data-f="name"></label>' +
            '<label>Email <span class="dn-opt">(for your receipt)</span><input type="email" autocomplete="email" data-f="email"></label>' +
            '<label>Phone <span class="dn-opt">(optional)</span><input type="tel" autocomplete="tel" data-f="phone"></label>' +
          '</div>' +
          '<p class="dn-err" role="alert"></p>' +
          '<div class="dn-btns"><button type="button" class="dn-pay">Donate GH&#8373;100</button></div>' +
          '<p class="dn-note">🔒 Secure payment by Paystack: card or mobile money.<br>The payment will show as <strong>CART2CHAT</strong>, our payment account.</p>'
        : '<p>Online cash donations are opening soon. For now, message us on WhatsApp and we&rsquo;ll share how to send cash.</p>' +
          '<div class="dn-btns"><a class="dn-wa" href="' + CASH_WA_URL + '" target="_blank" rel="noopener">Send cash via WhatsApp</a></div>');

    var dialogs = {};
    var closeBtn = '<button type="button" class="dn-close" aria-label="Close" data-dn-close>&times;</button>';
    var TEMPLATES = {
        donate: '<div class="dn-body dn-main">' +
            '<h2 id="dlg-donate-title">Donate to the Gift of Giving 💝</h2>' +
            '<p>Everything we collect goes to the children at <strong>House of Mercy</strong> this Christmas.</p>' +
            '<div class="dn-tabs" role="tablist" aria-label="How would you like to give?">' +
              '<button type="button" class="dn-tab" role="tab" id="dn-tab-cash" aria-controls="dn-panel-cash" aria-selected="true" data-tab="cash">💵 Give cash</button>' +
              '<button type="button" class="dn-tab" role="tab" id="dn-tab-items" aria-controls="dn-panel-items" aria-selected="false" data-tab="items" tabindex="-1">🎁 Give items</button>' +
            '</div>' +
            '<div class="dn-panel" role="tabpanel" id="dn-panel-cash" aria-labelledby="dn-tab-cash">' + cashPanel + '</div>' +
            '<div class="dn-panel" role="tabpanel" id="dn-panel-items" aria-labelledby="dn-tab-items" hidden>' +
              '<p>Here&rsquo;s what the children need:</p>' +
              '<ul class="dn-list">' + ITEMS.map(function (i) {
                  return '<li><span class="dn-ico" aria-hidden="true">' + i[0] + '</span><span><strong>' + i[1] + '</strong><span class="dn-sub">' + i[2] + '</span></span></li>';
              }).join('') + '</ul>' +
              '<p>Message us on WhatsApp and we&rsquo;ll arrange drop-off or pick-up.</p>' +
              '<div class="dn-btns"><a class="dn-wa" href="' + ITEMS_URL + '" target="_blank" rel="noopener">Donate items on WhatsApp</a></div>' +
            '</div>' +
            '</div>' +
            '<div class="dn-body dn-thanks" hidden>' +
              '<div class="dn-big" aria-hidden="true">💖</div>' +
              '<h2 class="dn-thanks-title">Thank you!</h2>' +
              '<p>Your donation has gone through. It will help make Christmas special for the children at <strong>House of Mercy</strong>.</p>' +
              '<span class="dn-ref"></span>' +
              '<p class="dn-note" style="margin: -0.5rem 0 1.25rem !important;">On your receipt or statement it will appear as <strong>CART2CHAT</strong>.</p>' +
              '<div class="dn-btns"><button type="button" class="dn-later" data-dn-close>Close</button></div>' +
            '</div>',
        signup: '<div class="dn-body">' +
            '<h2 id="dlg-signup-title">Join A Besties Christmas 🎄</h2>' +
            '<p>Spend this Christmas giving back with the children at <strong>House of Mercy</strong>: gifts, games and a special celebration together.</p>' +
            '<ul class="su-chips"><li class="su-price">GH&#8373;400 per head</li><li>Shirt, transport &amp; feeding</li><li>Sat 26 December</li><li>Limited slots</li></ul>' +
            '<div class="su-give"><p>🎁 <strong>Make it extra special:</strong> every Bestie is welcome to bring a little something for the children, like groceries, toiletries, toys or clothes. Can&rsquo;t make it? You can still give.</p>' +
            '<button type="button" data-open-donate>See how you can donate &rarr;</button></div>' +
            '<div class="dn-btns"><a class="dn-wa" target="_blank" rel="noopener">Sign Up on WhatsApp</a>' +
            '<button type="button" class="dn-later" data-dn-close>Close</button></div>' +
            '</div>'
    };

    /* ---- Paystack ---- */
    var paystackLoading = null;
    function loadPaystack() {
        if (window.PaystackPop) return Promise.resolve();
        if (!paystackLoading) {
            paystackLoading = new Promise(function (resolve, reject) {
                var sc = document.createElement('script');
                sc.src = 'https://js.paystack.co/v2/inline.js';
                sc.onload = resolve;
                sc.onerror = function () { paystackLoading = null; reject(new Error('load')); };
                document.head.appendChild(sc);
            });
        }
        return paystackLoading;
    }

    function money(n) {
        return 'GH₵' + (Math.round(n * 100) % 100 ? n.toFixed(2) : String(Math.round(n)));
    }

    function setupDonate(d) {
        var tabs = d.querySelectorAll('.dn-tab');
        function selectTab(name, focus) {
            tabs.forEach(function (t) {
                var on = t.getAttribute('data-tab') === name;
                t.setAttribute('aria-selected', on);
                t.tabIndex = on ? 0 : -1;
                d.querySelector('#' + t.getAttribute('aria-controls')).hidden = !on;
                if (on && focus) t.focus();
            });
        }
        tabs.forEach(function (t) {
            t.addEventListener('click', function () { selectTab(t.getAttribute('data-tab')); });
            t.addEventListener('keydown', function (e) {
                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                    e.preventDefault();
                    selectTab(t.getAttribute('data-tab') === 'cash' ? 'items' : 'cash', true);
                }
            });
        });
        d._selectTab = selectTab;

        if (!PAY_READY) return;
        var f = function (k) { return d.querySelector('[data-f="' + k + '"]'); };
        var amtBtns = d.querySelectorAll('.dn-amt');
        var payBtn = d.querySelector('.dn-pay');
        var err = d.querySelector('.dn-err');

        function amount() { return parseFloat(f('amount').value) || 0; }
        function refresh() {
            var a = amount();
            amtBtns.forEach(function (b) { b.setAttribute('aria-pressed', Number(b.getAttribute('data-amt')) === a); });
            payBtn.textContent = a > 0 ? 'Donate ' + money(a) : 'Donate';
        }
        amtBtns.forEach(function (b) {
            b.addEventListener('click', function () {
                f('amount').value = b.getAttribute('data-amt');
                f('amount').removeAttribute('aria-invalid');
                refresh();
            });
        });
        f('amount').addEventListener('input', refresh);
        ['amount', 'name', 'email'].forEach(function (k) {
            f(k).addEventListener('input', function () { f(k).removeAttribute('aria-invalid'); err.textContent = ''; });
        });

        payBtn.addEventListener('click', function () {
            var a = amount();
            var name = f('name').value.trim();
            var email = f('email').value.trim();
            var phone = f('phone').value.trim();
            var bad = null;
            if (!(a >= 1)) bad = bad || ['amount', 'Please enter an amount of at least GH₵1.'];
            if (!name) bad = bad || ['name', 'Please enter your name.'];
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) bad = bad || ['email', 'Please enter a valid email so Paystack can send your receipt.'];
            if (bad) {
                f(bad[0]).setAttribute('aria-invalid', 'true');
                f(bad[0]).focus();
                err.textContent = bad[1];
                return;
            }
            err.textContent = '';
            var ref = 'GOG-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();
            var parts = name.split(/\s+/);
            payBtn.disabled = true;
            payBtn.textContent = 'Opening payment...';
            function reset() { payBtn.disabled = false; refresh(); }
            loadPaystack().then(function () {
                var opts = {
                    key: PAYSTACK_KEY,
                    email: email,
                    amount: Math.round(a * 100),
                    currency: 'GHS',
                    reference: ref,
                    firstName: parts[0],
                    lastName: parts.slice(1).join(' '),
                    metadata: {
                        campaign: 'Gift of Giving 2026',
                        custom_fields: [
                            { display_name: 'Donation', variable_name: 'donation', value: 'A Besties Christmas - The Gift of Giving (House of Mercy)' },
                            { display_name: 'Donor name', variable_name: 'donor_name', value: name },
                            { display_name: 'Phone', variable_name: 'phone', value: phone || '-' }
                        ]
                    },
                    onSuccess: function (tx) {
                        reset();
                        // Count it straight away; the server total catches up within a minute.
                        online += a; drawGoal(); lastFetch = Date.now();
                        d.querySelector('.dn-main').hidden = true;
                        d.querySelector('.dn-thanks').hidden = false;
                        d.querySelector('.dn-thanks-title').textContent = 'Thank you, ' + parts[0] + '!';
                        d.querySelector('.dn-ref').textContent = money(a) + ' · Ref: ' + ((tx && tx.reference) || ref);
                        if (!d.open) d.showModal();
                    },
                    onCancel: function () { failed('Payment cancelled. You have not been charged.'); },
                    onError: function () { failed('Payment could not be started. Please try again.'); }
                };
                // Paystack refuses an empty phone value, so only send one when given.
                if (phone) opts.phone = phone;
                // Paystack's window sits on top; close ours so it doesn't trap focus behind it.
                d.close();
                try { new window.PaystackPop().newTransaction(opts); }
                catch (e) { failed('Payment could not be started. Please try again.'); }
            }, function () {
                failed('Could not load the payment window. Please check your connection and try again.');
            });
            function failed(msg) {
                reset();
                if (!d.open) d.showModal();
                err.textContent = msg;
            }
        });
    }

    function get(kind) {
        if (dialogs[kind]) return dialogs[kind];
        if (!document.getElementById('gogDlgStyle')) {
            var style = document.createElement('style');
            style.id = 'gogDlgStyle';
            style.textContent = css;
            document.head.appendChild(style);
        }
        var d = document.createElement('dialog');
        d.className = 'gog-dlg';
        d.setAttribute('aria-labelledby', 'dlg-' + kind + '-title');
        d.innerHTML = closeBtn + TEMPLATES[kind];
        document.body.appendChild(d);
        d.addEventListener('click', function (e) {
            if (e.target.closest('[data-open-donate]')) { d.close(); open('donate'); return; }
            if (e.target === d || e.target.hasAttribute('data-dn-close') || e.target.closest('.dn-wa')) d.close();
        });
        if (kind === 'donate') setupDonate(d);
        return dialogs[kind] = d;
    }

    function open(kind, href) {
        var d = get(kind);
        if (kind === 'donate') {
            // Start fresh each time: form view, cash tab first.
            d.querySelector('.dn-main').hidden = false;
            d.querySelector('.dn-thanks').hidden = true;
            d._selectTab('cash');
            if (PAY_READY) d.querySelector('.dn-err').textContent = '';
        } else {
            d.querySelector('.dn-wa').href = href;
        }
        d.showModal();
        if (kind === 'donate' && PAY_READY) loadPaystack().catch(function () {});
        if (kind === 'donate') refreshRaised();
    }

    document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[data-donate], a[data-signup]');
        if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        open(a.hasAttribute('data-donate') ? 'donate' : 'signup', a.href);
    });

    // Shareable link: any page with this script opens the donate box when its address ends in #donate
    // (bestiesafrica.com/donate redirects to one). The #donate is removed again when the box closes.
    function fromHash() {
        if (location.hash.toLowerCase() !== '#donate') return;
        var d = get('donate');
        if (d.open) return;
        open('donate');
        d.addEventListener('close', function () {
            if (location.hash.toLowerCase() === '#donate' && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
        }, { once: true });
    }
    fromHash();
    window.addEventListener('hashchange', fromHash);
})();
