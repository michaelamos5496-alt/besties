window.BESTIES_CONFIG = {
    // Paystack PUBLIC key (pk_test_... or pk_live_...). Never put a secret key (sk_...) in this file.
    paystackKey: 'pk_test_1f6cb2548ebb782d1f25333b05ad287bb997adb2',
    whatsapp: '233248051774',
    // How shop orders are placed: 'whatsapp' sends the cart to WhatsApp for confirmation.
    // Set to 'paystack' (with a pk_live_ key above) to take card / mobile money payments online instead.
    shopCheckout: 'whatsapp',
    // Paste the deployed Google Apps Script Web App URL from backend/newsletter-apps-script.gs here
    // (Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone).
    // Leave blank to show a "coming soon" message on the community signup form instead.
    newsletterEndpoint: ''
};
