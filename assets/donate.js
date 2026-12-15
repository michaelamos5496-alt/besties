// Gift of Giving dialogs.
// [data-donate] links open a dialog listing what can be donated.
// [data-signup] links open a sign-up dialog that also nudges towards donating.
// Each dialog's main button continues to WhatsApp (the clicked link's own href).
// Without JS, or without <dialog> support, the links simply go straight to WhatsApp.
(function () {
    if (typeof HTMLDialogElement !== 'function') return;

    var DONATE_URL = 'https://wa.me/233248051774?text=Hi%20Besties!%20I%27d%20like%20to%20donate%20to%20A%20Besties%20Christmas%20-%20The%20Gift%20of%20Giving%20for%20the%20children%20at%20House%20of%20Mercy.';

    var ITEMS = [
        ['🥫', 'Groceries', 'Rice, oil, cereal, canned food, drinks'],
        ['👕', 'Clothing', 'Clean clothes and shoes for children'],
        ['🧼', 'Toiletries', 'Soap, toothpaste, diapers, sanitary pads'],
        ['🧸', 'Toys', 'Toys, games, books and stationery'],
        ['💵', 'Cash', 'Any amount helps us buy what is needed most']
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
        '.dn-body > p { color: #666; font-size: 0.95rem; line-height: 1.6; margin: 0 0 1.25rem; }' +
        '.dn-list { list-style: none; margin: 0 0 1.5rem; padding: 0; display: grid; gap: 10px; text-align: left; }' +
        '.dn-list li { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-radius: 12px; background: #fff5f9; }' +
        '.dn-list .dn-ico { font-size: 1.5rem; flex-shrink: 0; }' +
        '.dn-list strong { display: block; color: #2d3561; font-size: 0.95rem; }' +
        '.dn-list span.dn-sub { display: block; color: #777; font-size: 0.82rem; }' +
        '.dn-btns { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }' +
        '.dn-wa { display: inline-block; padding: 12px 26px; border-radius: 8px; background: #25D366; color: #fff; font-weight: 700; text-decoration: none; }' +
        '.dn-wa:hover { background: #1ebc59; }' +
        '.dn-later { padding: 10px 24px; border-radius: 8px; border: 2px solid var(--besties-pink, #FF6B9D); background: none; color: var(--besties-pink, #FF6B9D); font: inherit; font-weight: 700; cursor: pointer; }' +
        '.su-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 0 0 1.25rem; padding: 0; list-style: none; }' +
        '.su-chips li { padding: 6px 12px; border-radius: 999px; background: #f4effa; color: #5b3a78; font-size: 0.82rem; font-weight: 700; }' +
        '.su-chips li.su-price { background: #fff0f5; color: var(--besties-pink, #FF6B9D); }' +
        '.su-give { margin: 0 0 1.5rem; padding: 1rem 1.1rem; border-radius: 14px; background: #fff5f9; border: 1px dashed rgba(255, 107, 157, 0.45); text-align: left; }' +
        '.su-give p { margin: 0 0 0.6rem; color: #555; font-size: 0.9rem; line-height: 1.6; }' +
        '.su-give button { border: 0; background: none; padding: 0; color: var(--besties-pink, #FF6B9D); font: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer; text-decoration: underline; }';

    var dialogs = {};
    var closeBtn = '<button type="button" class="dn-close" aria-label="Close" data-dn-close>&times;</button>';
    var TEMPLATES = {
        donate: '<div class="dn-body">' +
            '<h2 id="dlg-donate-title">Donate to the Gift of Giving 💝</h2>' +
            '<p>Everything we collect goes to the children at <strong>House of Mercy</strong> this Christmas. Here&rsquo;s what you can give:</p>' +
            '<ul class="dn-list">' + ITEMS.map(function (i) {
                return '<li><span class="dn-ico" aria-hidden="true">' + i[0] + '</span><span><strong>' + i[1] + '</strong><span class="dn-sub">' + i[2] + '</span></span></li>';
            }).join('') + '</ul>' +
            '<p>Message us on WhatsApp and we&rsquo;ll arrange drop-off or share how to send cash.</p>' +
            '<div class="dn-btns"><a class="dn-wa" target="_blank" rel="noopener">Donate on WhatsApp</a>' +
            '<button type="button" class="dn-later" data-dn-close>Close</button></div>' +
            '</div>',
        signup: '<div class="dn-body">' +
            '<h2 id="dlg-signup-title">Join A Besties Christmas 🎄</h2>' +
            '<p>Spend this Christmas giving back with the children at <strong>House of Mercy</strong>: gifts, games and a special celebration together.</p>' +
            '<ul class="su-chips"><li class="su-price">GH&#8373;400 per head</li><li>Shirt, transport &amp; feeding</li><li>Date to be announced</li><li>Limited slots</li></ul>' +
            '<div class="su-give"><p>🎁 <strong>Make it extra special:</strong> every Bestie is welcome to bring a little something for the children, like groceries, toiletries, toys or clothes. Can&rsquo;t make it? You can still give.</p>' +
            '<button type="button" data-open-donate>See what you can donate &rarr;</button></div>' +
            '<div class="dn-btns"><a class="dn-wa" target="_blank" rel="noopener">Sign Up on WhatsApp</a>' +
            '<button type="button" class="dn-later" data-dn-close>Close</button></div>' +
            '</div>'
    };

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
            if (e.target.closest('[data-open-donate]')) { d.close(); open('donate', DONATE_URL); return; }
            if (e.target === d || e.target.hasAttribute('data-dn-close') || e.target.closest('.dn-wa')) d.close();
        });
        return dialogs[kind] = d;
    }

    function open(kind, href) {
        var d = get(kind);
        d.querySelector('.dn-wa').href = href;
        d.showModal();
    }

    document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[data-donate], a[data-signup]');
        if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        open(a.hasAttribute('data-donate') ? 'donate' : 'signup', a.href);
    });
})();
