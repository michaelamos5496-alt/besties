/* Besties hearts + comments. Add <div class="eg" data-post="some-id" hidden></div> anywhere to show it.
 * Anyone can reply to a comment (Reply link under each comment), Instagram-style.
 * Admin mode (optional): open any page with #admin at the end of the address (or log in on admin-comments.html) and enter the admin key.
 * The admin then replies and comments as "Besties" with a pink tick, and gets Delete links. */
(function () {
    var API = '/api/engage';
    var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2 0 3.4 1.1 5.1 3 1.7-1.9 3.1-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';
    var BUBBLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.3 7.6L3.5 20.5l1.4-4.4A8.5 8.5 0 1 1 20.5 11.5z"/></svg>';
    var TICK = '<svg class="eg-tick" viewBox="0 0 24 24" role="img" aria-label="official"><circle cx="12" cy="12" r="11"/><path d="M7 12.5l3.2 3.2L17 9"/></svg>';

    var adminKey = '', askedAdmin = false, warned = false;
    try { adminKey = localStorage.getItem('egAdmin') || ''; } catch (e) {}
    if (location.hash === '#admin') {
        var k = prompt('Besties admin key (to reply to comments on this device):', adminKey);
        if (k !== null) { askedAdmin = true; adminKey = k.trim(); try { localStorage.setItem('egAdmin', adminKey); } catch (e) {} }
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    }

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
        var h = body ? { 'Content-Type': 'application/json' } : {};
        if (adminKey) h['x-admin-key'] = adminKey;
        return fetch(API + (method === 'GET' ? '?post=' + encodeURIComponent(post) : ''), {
            method: method, headers: h, body: body ? JSON.stringify(body) : undefined
        }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j; return j; }); });
    }

    function mount(box) {
        var post = box.getAttribute('data-post');
        var uid = 'eg-' + post;
        var state = { hearts: 0, liked: false, comments: [], open: false, admin: false, replyTo: null };
        box.innerHTML =
            '<div class="eg-bar">' +
                '<button type="button" class="eg-btn eg-heart" aria-pressed="false" aria-label="Like">' + HEART + '</button>' +
                '<button type="button" class="eg-btn eg-cbtn" aria-label="Comment" aria-controls="' + uid + '-form">' + BUBBLE + '<span class="eg-ccount"></span></button>' +
            '</div>' +
            '<div class="eg-likes" aria-live="polite"></div>' +
            '<ul class="eg-list" aria-label="Comments"></ul>' +
            '<button type="button" class="eg-more" hidden></button>' +
            '<form class="eg-form" id="' + uid + '-form" novalidate>' +
                '<p class="eg-replying" hidden><span></span><button type="button" class="eg-cancel" aria-label="Cancel reply">&times;</button></p>' +
                '<input class="eg-name" name="name" maxlength="24" autocomplete="given-name" placeholder="First name" aria-label="Your first name" required>' +
                '<input class="eg-text" name="text" maxlength="280" placeholder="Add a comment…" aria-label="Add a comment" required>' +
                '<button type="submit" class="eg-post" disabled>Post</button>' +
                '<p class="eg-msg" role="alert"></p>' +
                '<p class="eg-note">First name only. Please be kind and never share phone numbers, addresses or social handles.</p>' +
            '</form>';
        var heart = box.querySelector('.eg-heart'), likes = box.querySelector('.eg-likes'), list = box.querySelector('.eg-list');
        var more = box.querySelector('.eg-more'), form = box.querySelector('.eg-form'), nameIn = box.querySelector('.eg-name');
        var textIn = box.querySelector('.eg-text'), postBtn = box.querySelector('.eg-post'), msg = box.querySelector('.eg-msg');
        var ccount = box.querySelector('.eg-ccount'), replying = box.querySelector('.eg-replying'), note = box.querySelector('.eg-note');
        try { nameIn.value = localStorage.getItem('egName') || ''; } catch (e) {}

        function find(id) { for (var i = 0; i < state.comments.length; i++) if (state.comments[i].id === id) return state.comments[i]; return null; }

        function render() {
            heart.setAttribute('aria-pressed', state.liked ? 'true' : 'false');
            heart.setAttribute('aria-label', state.liked ? 'Unlike' : 'Like');
            likes.textContent = state.hearts === 1 ? '1 like' : state.hearts + ' likes';
            ccount.textContent = state.comments.length ? state.comments.length : '';
            var shown = state.open ? state.comments.slice().reverse() : state.comments.slice(-2).reverse();
            list.innerHTML = shown.map(function (c) {
                var who = c.official ? '<b class="eg-official">Besties' + TICK + '</b>' : '<b>' + esc(c.name) + '</b>';
                var actions = '<span class="eg-time">' + ago(c.ts) + '</span>' +
                    '<button type="button" class="eg-act eg-reply-btn" data-id="' + c.id + '">Reply</button>' +
                    (c.official ? '' : '<button type="button" class="eg-act eg-report" data-id="' + c.id + '" aria-label="Report comment by ' + esc(c.name) + '">Report</button>') +
                    (state.admin ? '<button type="button" class="eg-act eg-del" data-id="' + c.id + '">Delete</button>' : '');
                var reps = (c.replies || []).map(function (r) {
                    var rwho = r.official ? '<b class="eg-official">Besties' + TICK + '</b>' : '<b>' + esc(r.name) + '</b>';
                    return '<li class="eg-rep"><p>' + rwho + esc(r.text) + '</p>' +
                        '<div class="eg-acts"><span class="eg-time">' + ago(r.ts) + '</span>' +
                        '<button type="button" class="eg-act eg-reply-btn" data-id="' + c.id + '" data-to="' + esc(r.name || 'Besties') + '">Reply</button>' +
                        (r.official ? '' : '<button type="button" class="eg-act eg-report" data-id="' + c.id + '" data-rid="' + r.id + '" aria-label="Report reply by ' + esc(r.name) + '">Report</button>') +
                        (state.admin ? '<button type="button" class="eg-act eg-unreply" data-id="' + c.id + '" data-rid="' + r.id + '">Delete</button>' : '') +
                        '</div></li>';
                }).join('');
                return '<li><p>' + who + esc(c.text) + '</p><div class="eg-acts">' + actions + '</div>' +
                    (reps ? '<ul class="eg-reps">' + reps + '</ul>' : '') + '</li>';
            }).join('');
            var hiddenCount = state.comments.length - shown.length;
            more.hidden = state.comments.length <= 2;
            more.textContent = state.open ? 'Show less' : 'View all ' + state.comments.length + ' comments';
            if (!hiddenCount && !state.open) more.hidden = true;

            box.classList.toggle('eg-is-admin', state.admin);
            nameIn.hidden = state.admin;
            note.textContent = state.admin ? 'You are signed in as Besties admin on this device.' : 'First name only. Please be kind and never share phone numbers, addresses or social handles.';
            if (state.admin) {
                var lo = document.createElement('button'); lo.type = 'button'; lo.className = 'eg-act eg-logout'; lo.textContent = 'Sign out';
                note.appendChild(document.createTextNode(' ')); note.appendChild(lo);
            }
            var rt = state.replyTo && find(state.replyTo), rtName = rt ? (state.replyName || rt.name) : '';
            replying.hidden = !rt;
            if (rt) replying.querySelector('span').textContent = 'Replying to ' + rtName;
            textIn.placeholder = rt ? 'Reply to ' + rtName + '…' : (state.admin ? 'Comment as Besties…' : 'Add a comment…');
            textIn.maxLength = state.admin ? 500 : 280;
            check();
        }
        function check() { postBtn.disabled = !((state.admin || nameIn.value.trim().length >= 2) && textIn.value.trim().length >= 2); }
        nameIn.addEventListener('input', check); textIn.addEventListener('input', check);

        heart.addEventListener('click', function () {
            state.liked = !state.liked; state.hearts += state.liked ? 1 : -1; render();
            heart.classList.remove('pop'); void heart.offsetWidth; if (state.liked) heart.classList.add('pop');
            call('POST', { action: 'heart', post: post }).then(function (r) { state.hearts = r.hearts; state.liked = r.liked; render(); })
                .catch(function () { state.liked = !state.liked; state.hearts += state.liked ? 1 : -1; render(); });
        });
        box.querySelector('.eg-cbtn').addEventListener('click', function () { (state.admin || nameIn.value ? textIn : nameIn).focus(); });
        more.addEventListener('click', function () { state.open = !state.open; render(); });
        replying.querySelector('.eg-cancel').addEventListener('click', function () { state.replyTo = null; state.replyName = ''; render(); textIn.focus(); });
        note.addEventListener('click', function (e) {
            if (!e.target.closest('.eg-logout')) return;
            adminKey = ''; try { localStorage.removeItem('egAdmin'); } catch (e2) {}
            state.admin = false; state.replyTo = null; render();
        });
        list.addEventListener('click', function (e) {
            var b = e.target.closest('.eg-act'); if (!b) return;
            var id = b.getAttribute('data-id');
            if (b.classList.contains('eg-reply-btn')) {
                state.replyTo = id; state.replyName = b.getAttribute('data-to') || ''; render();
                (state.admin || nameIn.value.trim() ? textIn : nameIn).focus(); return;
            }
            if (b.classList.contains('eg-report')) {
                if (!confirm('Report this as unkind or unsafe?')) return;
                call('POST', { action: 'report', post: post, id: id, rid: b.getAttribute('data-rid') || undefined }).then(function () { b.textContent = 'Reported'; b.disabled = true; });
                return;
            }
            if (b.classList.contains('eg-del')) {
                if (!confirm('Delete this comment from the website?')) return;
                call('POST', { action: 'delete', post: post, id: id }).then(function () {
                    state.comments = state.comments.filter(function (c) { return c.id !== id; }); render();
                }).catch(function (err) { alert((err && err.error) || 'Could not delete.'); });
                return;
            }
            if (b.classList.contains('eg-unreply')) {
                if (!confirm('Delete this reply?')) return;
                call('POST', { action: 'unreply', post: post, id: id, rid: b.getAttribute('data-rid') }).then(function (r) {
                    var c = find(id); if (c) c.replies = r.replies; render();
                }).catch(function (err) { alert((err && err.error) || 'Could not delete.'); });
            }
        });
        form.addEventListener('submit', function (e) {
            e.preventDefault(); if (postBtn.disabled) return;
            msg.textContent = ''; postBtn.disabled = true;
            var text = textIn.value.trim(), req;
            if (state.replyTo) req = call('POST', { action: 'reply', post: post, id: state.replyTo, name: nameIn.value.trim(), text: text });
            else if (state.admin) req = call('POST', { action: 'comment', official: true, post: post, text: text });
            else req = call('POST', { action: 'comment', post: post, name: nameIn.value.trim(), text: text });
            req.then(function (r) {
                if (r.replies) { var c = find(state.replyTo); if (c) c.replies = r.replies; state.replyTo = null; state.replyName = ''; }
                else { state.comments.push(r.comment); state.open = state.open || state.comments.length > 2; }
                textIn.value = '';
                if (!state.admin) { try { localStorage.setItem('egName', nameIn.value.trim()); } catch (e2) {} }
                render(); list.scrollTop = 0;
            })
            .catch(function (err) { msg.textContent = (err && err.error) || 'Could not post. Please try again.'; })
            .then(check);
        });

        call('GET', null, post).then(function (r) {
            state.hearts = r.hearts; state.liked = r.liked; state.comments = r.comments || []; state.admin = !!r.admin;
            if (askedAdmin && adminKey && !r.admin && !warned) { warned = true; alert('That admin key was not accepted.'); }
            render(); box.hidden = false;
        }).catch(function () { box.hidden = true; });
    }

    document.querySelectorAll('.eg[data-post]').forEach(mount);
})();
