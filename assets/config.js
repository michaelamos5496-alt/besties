window.BESTIES_CONFIG = {
    // Paystack PUBLIC key (pk_test_... or pk_live_...). Never put a secret key (sk_...) in this file.
    paystackKey: 'pk_live_0efe5fbbcd703b948a77b111fc2783af5d886404',
    whatsapp: '233248051774',
    // Gift of Giving cash target (GH₵, numbers only, no commas).
    // Paystack donations are counted automatically by /api/raised (needs PAYSTACK_SECRET_KEY in Vercel).
    // cashRaised is ONLY for money given outside Paystack (cash in hand, MoMo sent directly): it is added on top.
    cashGoal: 10000,
    cashRaised: 0,
    // How shop orders are placed: 'whatsapp' sends the cart to WhatsApp for confirmation.
    // Set to 'paystack' (with a pk_live_ key above) to take card / mobile money payments online instead.
    shopCheckout: 'whatsapp',
    // Paste the deployed Google Apps Script Web App URL from backend/newsletter-apps-script.gs here
    // (Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone).
    // Leave blank to show a "coming soon" message on the community signup form instead.
    newsletterEndpoint: ''
};
