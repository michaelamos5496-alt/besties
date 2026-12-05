/* Besties shared top bar: highlights the current page, opens the phone menu, hides on scroll down. */
(function () {
    var bar = document.querySelector('.site-bar');
    if (!bar) return;

    /* current page */
    var file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (file.indexOf('.') === -1) file += '.html';
    var target = file;
    if (/^news[-.]/.test(file)) target = 'news.html';
    if (file === 'shop.html') target = 'shop-coming-soon.html';
    bar.querySelectorAll('.site-links a').forEach(function (a) {
        if (a.getAttribute('href') === target) { a.classList.add('active'); a.setAttribute('aria-current', 'page'); }
    });

    /* phone menu */
    var btn = bar.querySelector('.site-menu-btn');
    function setOpen(open) {
        bar.classList.toggle('open', open);
        if (btn) { btn.setAttribute('aria-expanded', open ? 'true' : 'false'); btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); }
    }
    if (btn) btn.addEventListener('click', function () { setOpen(!bar.classList.contains('open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    document.addEventListener('click', function (e) { if (!bar.contains(e.target)) setOpen(false); });

    /* tuck away on scroll down, return on scroll up */
    var lastY = window.scrollY;
    window.addEventListener('scroll', function () {
        var y = window.scrollY;
        if (bar.classList.contains('open')) { lastY = y; return; }
        if (y > lastY && y > 140) bar.classList.add('hidden');
        else if (y < lastY) bar.classList.remove('hidden');
        lastY = y;
    }, { passive: true });
})();
