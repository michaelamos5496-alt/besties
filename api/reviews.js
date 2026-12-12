/*
 * Besties Google reviews (Vercel serverless function), straight from Google Places API (New).
 * Vercel env vars:
 *   GOOGLE_PLACES_API_KEY  key from Google Cloud with "Places API (New)" enabled (required)
 *   GOOGLE_PLACE_ID        the Besties Google Business place ID (recommended)
 *   GOOGLE_PLACE_QUERY     used only if GOOGLE_PLACE_ID is missing, to look the place up by name
 *
 * GET /api/reviews -> { name, rating, total, url, reviewUrl, reviews:[{author, authorUrl, photo, rating, text, when}] }
 * Google returns at most 5 reviews, the ones it ranks most relevant.
 * Responses are cached at Vercel's edge for 6 hours, so Google is called a few times a day at most.
 */
const KEY = process.env.GOOGLE_PLACES_API_KEY || '';
const PLACE_ID = process.env.GOOGLE_PLACE_ID || '';
const QUERY = process.env.GOOGLE_PLACE_QUERY || 'Besties Africa Ghana';
const REVIEW_URL = 'https://g.page/r/CU672mHuBEjDEAI/review';

async function findPlaceId() {
    const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': KEY, 'X-Goog-FieldMask': 'places.id' },
        body: JSON.stringify({ textQuery: QUERY })
    });
    if (!r.ok) throw new Error('search ' + r.status);
    const j = await r.json();
    if (!j.places || !j.places.length) throw new Error('place not found');
    return j.places[0].id;
}

module.exports = async function handler(req, res) {
    if (!KEY) {
        res.setHeader('Cache-Control', 'no-store');
        return res.status(503).json({ error: 'not configured' });
    }
    try {
        const id = PLACE_ID || await findPlaceId();
        const r = await fetch('https://places.googleapis.com/v1/places/' + encodeURIComponent(id), {
            headers: {
                'X-Goog-Api-Key': KEY,
                'X-Goog-FieldMask': 'displayName,rating,userRatingCount,googleMapsUri,reviews'
            }
        });
        if (!r.ok) throw new Error('details ' + r.status);
        const p = await r.json();
        const reviews = (p.reviews || []).map(function (v) {
            const a = v.authorAttribution || {};
            return {
                author: a.displayName || 'Google user',
                authorUrl: a.uri || '',
                photo: a.photoUri || '',
                rating: v.rating || 0,
                text: (v.originalText && v.originalText.text) || (v.text && v.text.text) || '',
                when: v.relativePublishTimeDescription || ''
            };
        });
        res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
        return res.status(200).json({
            name: (p.displayName && p.displayName.text) || 'Besties',
            placeId: id,
            rating: p.rating || 0,
            total: p.userRatingCount || 0,
            url: p.googleMapsUri || '',
            reviewUrl: REVIEW_URL,
            reviews: reviews
        });
    } catch (e) {
        res.setHeader('Cache-Control', 'public, s-maxage=300');
        return res.status(502).json({ error: 'google unavailable' });
    }
};
