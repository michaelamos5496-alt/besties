/*
 * Gift of Giving cash total (Vercel serverless function).
 * Adds up successful Paystack payments made through the donate dialog, so the
 * progress bar fills in by itself.
 *
 * Needs in Vercel env vars:
 *   PAYSTACK_SECRET_KEY   the live secret key (sk_live_...) from Paystack > Settings > API Keys.
 *                         Server-side only: never put it in assets/config.js or any page.
 *
 * GET /api/raised -> { raised, count }   raised is in GH₵ (whole payments, before Paystack fees)
 *
 * Only payments whose metadata.campaign is CAMPAIGN count, so shop orders or
 * other payments on the same Paystack account are left out.
 */
const SECRET = process.env.PAYSTACK_SECRET_KEY || '';
const CAMPAIGN = 'Gift of Giving 2026';
const FROM = '2026-12-01T00:00:00.000Z';   // payments before this date are ignored
const PER_PAGE = 100;
const MAX_PAGES = 30;
const CACHE_MS = 60 * 1000;

let cache = null;   // { at, body } reused between requests on a warm instance

function campaignOf(meta) {
    if (typeof meta === 'string') { try { meta = JSON.parse(meta); } catch (e) { return ''; } }
    return (meta && meta.campaign) || '';
}

async function total() {
    let pesewas = 0, count = 0;
    for (let page = 1; page <= MAX_PAGES; page++) {
        const url = 'https://api.paystack.co/transaction?status=success&perPage=' + PER_PAGE +
            '&page=' + page + '&from=' + encodeURIComponent(FROM);
        const r = await fetch(url, { headers: { Authorization: 'Bearer ' + SECRET } });
        if (!r.ok) throw new Error('paystack ' + r.status);
        const j = await r.json();
        const list = (j && j.data) || [];
        for (const tx of list) {
            if (tx.status !== 'success' || tx.currency !== 'GHS') continue;
            if (campaignOf(tx.metadata) !== CAMPAIGN) continue;
            pesewas += Number(tx.amount) || 0;
            count++;
        }
        const pages = (j.meta && Number(j.meta.pageCount)) || 1;
        if (page >= pages || list.length < PER_PAGE) break;
    }
    return { raised: Math.round(pesewas) / 100, count: count };
}

module.exports = async function (req, res) {
    res.setHeader('Content-Type', 'application/json');
    if (req.method !== 'GET') { res.statusCode = 405; return res.end('{"error":"method"}'); }
    if (!/^sk_(live|test)_/.test(SECRET)) { res.statusCode = 503; return res.end('{"error":"not configured"}'); }
    try {
        if (!cache || Date.now() - cache.at > CACHE_MS) cache = { at: Date.now(), body: JSON.stringify(await total()) };
        res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
        res.end(cache.body);
    } catch (e) {
        res.statusCode = 502;
        res.setHeader('Cache-Control', 'no-store');
        res.end('{"error":"unavailable"}');
    }
};
