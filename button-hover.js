// Subtle hover for buttons: a small, quick lift on enter and an eased settle on leave.
(function () {
    var SELECTOR = [
        '.btn', '.cta-btn', '.hero-cta-btn', '.event-btn', '.featured-btn',
        '.join-cta-btn', '.contact-btn', '.footer-contact-btn',
        '.apply-submit-btn', '.add-to-cart-btn', '.checkout-btn',
        '.nav-dock-apply', '.mobile-menu-item-cta', '.hero-countdown-pill',
        '.modal-btn', '.cart-fab', '.nav-back', '.co-back',
        '.co-wa-link', '.news-tab', '.filter-btn', '.episode-nav',
        '.video-mute-btn', '.qty-btn', '.footer-social-icon', '.send',
        '.hover-pop', '.faq-toggle-btn', '.zc-btn'
    ].join(',');
    var ENTER_DURATION = 0.35;
    var EXIT_SPEED = 1.4;

    if (!window.matchMedia('(hover: hover)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    function init() {
        // The CSS hover rules use transition: all and translateY; keep only the colour
        // transitions so they don't fight the GSAP scale.
        var style = document.createElement('style');
        style.textContent = SELECTOR.split(',').join(',\n') +
            ' { transition-property: background-color, color, border-color, box-shadow, opacity !important; }';
        document.head.appendChild(style);

        function target(el) {
            var btn = el && el.closest ? el.closest(SELECTOR) : null;
            if (!btn || btn.disabled || btn.classList.contains('disabled') ||
                btn.getAttribute('aria-disabled') === 'true') return null;
            return btn;
        }

        document.addEventListener('mouseover', function (e) {
            var btn = target(e.target);
            if (!btn || btn.contains(e.relatedTarget)) return;
            var scale = btn.offsetWidth > 220 ? 1.03 : 1.06;
            gsap.to(btn, { scale: scale, y: 0, duration: ENTER_DURATION, ease: 'back.out(1.6)', overwrite: 'auto' });
        });

        document.addEventListener('mouseout', function (e) {
            var btn = target(e.target);
            if (!btn || btn.contains(e.relatedTarget)) return;
            gsap.to(btn, { scale: 1, y: 0, duration: ENTER_DURATION / EXIT_SPEED, ease: 'power2.out', overwrite: 'auto' });
        });
    }

    if (window.gsap) {
        init();
    } else {
        var s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js';
        s.onload = init;
        document.head.appendChild(s);
    }
})();
