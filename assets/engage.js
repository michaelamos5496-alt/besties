/* Besties hearts + comments. Add <div class="eg" data-post="some-id" hidden></div> anywhere to show it. */
(function () {
    var API = '/api/engage';
    var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2 0 3.4 1.1 5.1 3 1.7-1.9 3.1-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';
    var BUBBLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.3 7.6L3.5 20.5l1.4-4.4A8.5 8.5 0 1 1 20.5 11.5z"/></svg>';

    var TICK = '<svg class="eg-tick" viewBox="0 0 24 24" role="img" aria-label="official"><circle cx="12" cy="12" r="11"/><path d="M7 12.5l3.2 3.2L17 9"/></svg>';

    function ago(ts) {
        var s = Math.max(1, Math.round((Date.now() - ts) / 1000));
        if (s < 60) return 'now';
        var m = Math.round(s / 60); if (m < 60) return m + 'm';
        var h = Math.round(m / 60); if (h < 24) return h + 'h';
        var d = Math.round(h / 24); if (d < 7) return d + 'd';
        return Math.round(d / 7) + 'w';
    }
    function esc(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
    function call(method, body, post) {
        return fetch(API + (method === 'GET' ? '?post=' + encodeURIComponent(post) : ''), {
            method: method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined
        }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j; return j; }); });
    }

    function mount(box) {
        var post = box.getAttribute('data-post');
        var uid = 'eg-' + post;
        var state = { hearts: 0, liked: false, comments: [], open: false };
        box.innerHTML =
            '<div class="eg-bar">' +
                '<button type="button" class="eg-btn eg-heart" aria-pressed="false" aria-label="Like">' + HEART + '</button>' +
                '<button type="button" class="eg-btn eg-cbtn" aria-label="Comment" aria-controls="' + uid + '-form">' + BUBBLE + '<span class="eg-ccount"></span></button>' +
            '</div>' +
            '<div class="eg-likes" aria-live="polite"></div>' +
            '<ul class="eg-list" aria-label="Comments"></ul>' +
            '<button type="button" class="eg-more" hidden></button>' +
            '<form class="eg-form" id="' + uid + '-form" novalidate>' +
                '<input class="eg-name" name="name" maxlength="24" autocomplete="given-name" placeholder="First name" aria-label="Your first name" required>' +
                '<input class="eg-text" name="text" maxlength="280" placeholder="Add a comment…" aria-label="Add a comment" required>' +
                '<button type="submit" class="eg-post" disabled>Post</button>' +
                '<p class="eg-msg" role="alert"></p>' +
                '<p class="eg-note">First name only. Please be kind and never share phone numbers, addresses or social handles.</p>' +
            '</form>';
        var heart = box.querySelector('.eg-heart'), likes = box.querySelector('.eg-likes'), list = box.querySelector('.eg-list');
        var more = box.querySelector('.eg-more'), form = box.querySelector('.eg-form'), nameIn = box.querySelector('.eg-name');
        var textIn = box.querySelector('.eg-text'), postBtn = box.querySelector('.eg-post'), msg = box.querySelector('.eg-msg');
        var ccount = box.querySelector('.eg-ccount');
        try { nameIn.value = localStorage.getItem('egName') || ''; } catch (e) {}

        function render() {
            heart.setAttribute('aria-pressed', state.liked ? 'true' : 'false');
            heart.setAttribute('aria-label', state.liked ? 'Unlike' : 'Like');
            likes.textContent = state.hearts === 1 ? '1 like' : state.hearts + ' likes';
            ccount.textContent = state.comments.length ? state.comments.length : '';
            var shown = state.open ? state.comments.slice().reverse() : state.comments.slice(-2).reverse();
            list.innerHTML = shown.map(function (c) {
                return '<li><p><b>' + esc(c.name) + '</b>' + esc(c.text) + '<span class="eg-time">' + ago(c.ts) + '</span></p>' +
                    '<button type="button" class="eg-report" data-id="' + c.id + '" aria-label="Report comment by ' + esc(c.name) + '">Report</button>' +
                    (c.reply ? '<p class="eg-reply"><b>Besties' + TICK + '</b>' + esc(c.reply.text) + '<span class="eg-time">' + ago(c.reply.ts) + '</span></p>' : '') + '</li>';
            }).join('');
            var hiddenCount = state.comments.length - shown.length;
            more.hidden = state.comments.length <= 2;
            more.textContent = state.open ? 'Show less' : 'View all ' + state.comments.length + ' comments';
            if (!hiddenCount && !state.open) more.hidden = true;
        }
        function check() { postBtn.disabled = !(nameIn.value.trim().length >= 2 && textIn.value.trim().length >= 2); }
        nameIn.addEventListener('input', check); textIn.addEventListener('input', check);

        heart.addEventListener('click', function () {
            state.liked = !state.liked; state.hearts += state.liked ? 1 : -1; render();
            heart.classList.remove('pop'); void heart.offsetWidth; if (state.liked) heart.classList.add('pop');
            call('POST', { action: 'heart', post: post }).then(function (r) { state.hearts = r.hearts; state.liked = r.liked; render(); })
                .catch(function () { state.liked = !state.liked; state.hearts += state.liked ? 1 : -1; render(); });
        });
        box.querySelector('.eg-cbtn').addEventListener('click', function () { (nameIn.value ? textIn : nameIn).focus(); });
        more.addEventListener('click', function () { state.open = !state.open; render(); });
        list.addEventListener('click', function (e) {
            var b = e.target.closest('.eg-report'); if (!b) return;
            if (!confirm('Report this comment as unkind or unsafe?')) return;
            call('POST', { action: 'report', post: post, id: b.getAttribute('data-id') }).then(function () { b.textContent = 'Reported'; b.disabled = true; });
        });
        form.addEventListener('submit', function (e) {
            e.preventDefault(); if (postBtn.disabled) return;
            msg.textContent = ''; postBtn.disabled = true;
            call('POST', { action: 'comment', post: post, name: nameIn.value.trim(), text: textIn.value.trim() })
                .then(function (r) {
                    state.comments.push(r.comment); state.open = state.open || state.comments.length > 2; textIn.value = '';
                    try { localStorage.setItem('egName', nameIn.value.trim()); } catch (e2) {}
                    render(); list.scrollTop = 0;
                })
                .catch(function (err) { msg.textContent = (err && err.error) || 'Could not post. Please try again.'; })
                .then(check);
        });

        call('GET', null, post).then(function (r) {
            state.hearts = r.hearts; state.liked = r.liked; state.comments = r.comments || [];
            render(); box.hidden = false;
        }).catch(function () { box.hidden = true; });
    }

    document.querySelectorAll('.eg[data-post]').forEach(mount);
})();
