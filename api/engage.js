/*
 * Besties hearts + comments API (Vercel serverless function).
 * Storage: Redis. Needs ONE of these in Vercel env vars:
 *   REDIS_URL (Redis Cloud, direct connection)  or
 *   KV_REST_API_URL + KV_REST_API_TOKEN / UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN (Upstash REST)
 *   ADMIN_KEY   a long secret phrase, used only by admin-comments.html to delete comments
 *
 * GET  /api/engage?post=ID                     -> { hearts, liked, comments:[{id,name,text,ts}] }
 * POST /api/engage  {action:'heart', post}      -> toggles this visitor's heart
 * POST /api/engage  {action:'comment', post, name, text}
 * POST /api/engage  {action:'report', post, id} -> hides a comment after 3 reports
 * POST /api/engage  {action:'delete', post, id} with header x-admin-key
 * POST /api/engage  {action:'reply', post, id, name, text} -> adds a reply under comment id (same filters as comments)
 *                    with header x-admin-key the reply is an official Besties reply (no name needed)
 * POST /api/engage  {action:'report', post, id, rid}   -> report a reply (hidden after 3 reports)
 * POST /api/engage  {action:'unreply', post, id, rid}  with header x-admin-key -> removes that reply
 * POST /api/engage  {action:'comment', post, text, official:true} with header x-admin-key -> top-level comment as Besties
 * GET  /api/engage?admin=1&post=ID             with header x-admin-key -> all comments incl. hidden
 */
const crypto = require('crypto');

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const REDIS_URL = process.env.REDIS_URL || process.env.KV_URL || '';
const ADMIN_KEY = process.env.ADMIN_KEY || '';
const CONFIGURED = !!((URL_ && TOKEN) || REDIS_URL);

const MAX_COMMENTS = 200;      // kept per post
const SHOW_COMMENTS = 100;     // returned per post
const REPORTS_TO_HIDE = 3;

/* Direct Redis connection (Redis Cloud via REDIS_URL), reused between requests */
let clientPromise = null;
function getClient() {
    if (!clientPromise) {
        const { createClient } = require('redis');
        const c = createClient({ url: REDIS_URL, socket: { connectTimeout: 5000, reconnectStrategy: false } });
        c.on('error', function () { clientPromise = null; });
        clientPromise = c.connect().then(function () { return c; }).catch(function (e) { clientPromise = null; throw e; });
    }
    return clientPromise;
}

async function redis(cmds) {
    if (URL_ && TOKEN) {
        const r = await fetch(URL_ + '/pipeline', {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
            body: JSON.stringify(cmds)
        });
        if (!r.ok) throw new Error('storage ' + r.status);
        const out = await r.json();
        return out.map(function (x) { if (x.error) throw new Error(x.error); return x.result; });
    }
    const c = await getClient();
    const results = [];
    for (const cmd of cmds) results.push(await c.sendCommand(cmd.map(String)));
    return results;
}

function visitorId(req) {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    const ua = String(req.headers['user-agent'] || '');
    return crypto.createHash('sha256').update(ip + '|' + ua + '|besties').digest('hex').slice(0, 24);
}

const POST_RE = /^[a-z0-9-]{2,60}$/;

/* Words that are never allowed (kept short and broad; matched as whole words, case-insensitive). */
const BAD = ['fuck', 'fucking', 'shit', 'bitch', 'bastard', 'asshole', 'dick', 'pussy', 'cunt', 'slut', 'whore', 'nigger', 'nigga',
    'faggot', 'retard', 'sex', 'sexy', 'porn', 'nude', 'nudes', 'naked', 'kill yourself', 'kys', 'stupid', 'idiot', 'ugly', 'fat', 'hate you',
    'kwasea', 'aboa', 'gyimi', 'etwe', 'kote'];
const badRe = new RegExp('(^|[^a-z])(' + BAD.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'); }).join('|') + ')([^a-z]|$)', 'i');

function problem(name, text) {
    if (!name || name.length < 2 || name.length > 24) return 'Please add your first name (2 to 24 letters).';
    if (!/^[\p{L}][\p{L} '\-]*$/u.test(name)) return 'Please use letters only for your name.';
    if (!text || text.length < 2) return 'Please write a message.';
    if (text.length > 280) return 'Please keep your message under 280 characters.';
    const flat = text.replace(/[\s.\-()]/g, '');
    if (/\d{7,}/.test(flat) || /\+?\d[\d\s\-()]{7,}\d/.test(text)) return 'For your safety, please don\u2019t share phone numbers.';
    if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text)) return 'For your safety, please don\u2019t share email addresses.';
    if (/(https?:\/\/|www\.|\.(com|net|org|gh|io|co|me|ly)\b)/i.test(text)) return 'Links aren\u2019t allowed in comments.';
    if (/(@[a-z0-9_.]{3,}|snap(chat)?|insta(gram)?|tiktok|whatsapp me|dm me|text me|call me|my number|my address|live at)/i.test(text)) return 'For your safety, please don\u2019t share social handles or contact details.';
    if (badRe.test(text) || badRe.test(name)) return 'Please keep comments kind. That message can\u2019t be posted.';
    if (/(.)\1{9,}/.test(text)) return 'That message looks like spam.';
    return '';
}

function clean(s) { return String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim(); }

module.exports = async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (!CONFIGURED) return res.status(503).json({ error: 'Comments are not set up yet.' });

    try {
        const isAdmin = ADMIN_KEY.length >= 12 && req.headers['x-admin-key'] === ADMIN_KEY;

        if (req.method === 'GET') {
            const post = String(req.query.post || '');
            if (!POST_RE.test(post)) return res.status(400).json({ error: 'Bad post.' });
            const vid = visitorId(req);
            const [hearts, liked, raw, hidden, rep] = await redis([
                ['SCARD', 'hearts:' + post],
                ['SISMEMBER', 'hearts:' + post, vid],
                ['LRANGE', 'comments:' + post, 0, isAdmin && req.query.admin ? MAX_COMMENTS - 1 : SHOW_COMMENTS - 1],
                ['SMEMBERS', 'hidden:' + post],
                ['HGETALL', 'replies:' + post]
            ]);
            const hid = new Set(hidden || []);
            const replies = {};
            if (Array.isArray(rep)) { for (let i = 0; i + 1 < rep.length; i += 2) replies[rep[i]] = rep[i + 1]; }
            else if (rep && typeof rep === 'object') Object.assign(replies, rep);
            let comments = (raw || []).map(function (j) { try { return JSON.parse(j); } catch (e) { return null; } }).filter(Boolean);
            comments.forEach(function (c) { if (replies[c.id]) { try { c.replies = JSON.parse(replies[c.id]); } catch (e) {} } });
            if (isAdmin && req.query.admin) comments = comments.map(function (c) { c.hidden = hid.has(c.id); (c.replies || []).forEach(function (r) { r.hidden = hid.has(r.id); }); return c; });
            else comments = comments.filter(function (c) { return !hid.has(c.id); }).map(function (c) {
                if (c.replies) c.replies = c.replies.filter(function (r) { return !hid.has(r.id); });
                return c;
            });
            return res.status(200).json({ hearts: hearts || 0, liked: !!liked, admin: isAdmin, comments: comments.reverse() });
        }

        if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
        const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
        const post = String(body.post || '');
        if (!POST_RE.test(post)) return res.status(400).json({ error: 'Bad post.' });
        const vid = visitorId(req);

        if (body.action === 'heart') {
            const [isIn] = await redis([['SISMEMBER', 'hearts:' + post, vid]]);
            const [, count] = await redis([[isIn ? 'SREM' : 'SADD', 'hearts:' + post, vid], ['SCARD', 'hearts:' + post]]);
            return res.status(200).json({ hearts: count, liked: !isIn });
        }

        if (body.action === 'comment' && body.official) {
            if (!isAdmin) return res.status(403).json({ error: 'Not allowed.' });
            const text = clean(body.text).slice(0, 500);
            if (!text) return res.status(422).json({ error: 'Please write a message.' });
            const c = { id: crypto.randomBytes(6).toString('hex'), name: 'Besties', official: true, text: text, ts: Date.now() };
            await redis([['LPUSH', 'comments:' + post, JSON.stringify(c)], ['LTRIM', 'comments:' + post, 0, MAX_COMMENTS - 1]]);
            return res.status(201).json({ comment: c });
        }

        if (body.action === 'comment') {
            const name = clean(body.name).slice(0, 40);
            const text = clean(body.text).slice(0, 400);
            const why = problem(name, text);
            if (why) return res.status(422).json({ error: why });
            // rate limit: 3 comments per 10 minutes per visitor
            const [n] = await redis([['INCR', 'rl:' + vid], ['EXPIRE', 'rl:' + vid, 600, 'NX']]);
            if (n > 3) return res.status(429).json({ error: 'You\u2019re commenting very fast. Please wait a few minutes.' });
            const c = { id: crypto.randomBytes(6).toString('hex'), name: name, text: text, ts: Date.now() };
            await redis([['LPUSH', 'comments:' + post, JSON.stringify(c)], ['LTRIM', 'comments:' + post, 0, MAX_COMMENTS - 1]]);
            return res.status(201).json({ comment: c });
        }

        if (body.action === 'report') {
            const id = String(body.rid || body.id || '');
            if (!/^[a-f0-9]{12}$/.test(id)) return res.status(400).json({ error: 'Bad comment.' });
            const [added] = await redis([['SADD', 'reporters:' + id, vid], ['EXPIRE', 'reporters:' + id, 60 * 60 * 24 * 90]]);
            if (added) {
                const [count] = await redis([['SCARD', 'reporters:' + id]]);
                if (count >= REPORTS_TO_HIDE) await redis([['SADD', 'hidden:' + post, id]]);
            }
            return res.status(200).json({ ok: true });
        }

        if (body.action === 'delete' || body.action === 'restore') {
            if (!isAdmin) return res.status(403).json({ error: 'Not allowed.' });
            const id = String(body.id || '');
            if (!/^[a-f0-9]{12}$/.test(id)) return res.status(400).json({ error: 'Bad comment.' });
            await redis([[body.action === 'delete' ? 'SADD' : 'SREM', 'hidden:' + post, id]]);
            return res.status(200).json({ ok: true });
        }

        if (body.action === 'reply' || body.action === 'unreply') {
            if (body.action === 'unreply' && !isAdmin) return res.status(403).json({ error: 'Not allowed.' });
            const id = String(body.id || '');
            if (!/^[a-f0-9]{12}$/.test(id)) return res.status(400).json({ error: 'Bad comment.' });
            const [cur] = await redis([['HGET', 'replies:' + post, id]]);
            let list = [];
            try { list = JSON.parse(cur || '[]'); } catch (e) {}
            if (!Array.isArray(list)) list = [];
            let reply = null;
            if (body.action === 'reply') {
                if (isAdmin && body.official !== false) {
                    const text = clean(body.text).slice(0, 500);
                    if (!text) return res.status(422).json({ error: 'Please write a reply.' });
                    reply = { id: crypto.randomBytes(6).toString('hex'), name: 'Besties', official: true, text: text, ts: Date.now() };
                } else {
                    const name = clean(body.name).slice(0, 40);
                    const text = clean(body.text).slice(0, 400);
                    const why = problem(name, text);
                    if (why) return res.status(422).json({ error: why });
                    const [n] = await redis([['INCR', 'rl:' + vid], ['EXPIRE', 'rl:' + vid, 600, 'NX']]);
                    if (n > 3) return res.status(429).json({ error: 'You\u2019re commenting very fast. Please wait a few minutes.' });
                    reply = { id: crypto.randomBytes(6).toString('hex'), name: name, text: text, ts: Date.now() };
                }
                list.push(reply); list = list.slice(-50);
            } else {
                list = list.filter(function (r) { return r.id !== String(body.rid || ''); });
            }
            await redis([list.length ? ['HSET', 'replies:' + post, id, JSON.stringify(list)] : ['HDEL', 'replies:' + post, id]]);
            const [hiddenNow] = await redis([['SMEMBERS', 'hidden:' + post]]);
            const hidNow = new Set(hiddenNow || []);
            return res.status(200).json({ ok: true, reply: reply, replies: list.filter(function (r) { return !hidNow.has(r.id); }) });
        }

        return res.status(400).json({ error: 'Unknown action.' });
    } catch (e) {
        return res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
};
