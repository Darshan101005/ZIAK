// Paste this entire file into ONE Shopify custom pixel named ZIAK Marketplace Clicks.
// Do not add it to theme.liquid. Google & YouTube continues to handle normal ecommerce tracking.
(function () {
  'use strict';
  if (window.__ziakMarketplaceGa4Pixel) return;
  window.__ziakMarketplaceGa4Pixel = true;

  const measurementId = 'G-28G7JR3X0K';
  let analyticsAllowed = Boolean(init.customerPrivacy && init.customerPrivacy.analyticsProcessingAllowed);
  let tagStarted = false;
  let configuration;
  const seenEvents = new Set();

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('consent', 'default', {
    analytics_storage: analyticsAllowed ? 'granted' : 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  });

  const privacyApi = (typeof customerPrivacy !== 'undefined' && customerPrivacy) || (typeof api !== 'undefined' && api.customerPrivacy);
  if (privacyApi && typeof privacyApi.subscribe === 'function') {
    privacyApi.subscribe('visitorConsentCollected', function (event) {
      analyticsAllowed = Boolean(event.customerPrivacy && event.customerPrivacy.analyticsProcessingAllowed);
      gtag('consent', 'update', { analytics_storage: analyticsAllowed ? 'granted' : 'denied' });
    });
  }

  async function configure() {
    // Use the existing site's GA client cookie when available, rather than inventing a person identifier.
    const config = { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false };
    try {
      const cookie = await browser.cookie.get('_ga');
      const match = typeof cookie === 'string' && cookie.match(/^GA\d+\.\d+\.(\d+\.\d+)$/);
      if (match) config.client_id = match[1];
    } catch (error) { /* The Google tag can manage an analytics client ID if the existing cookie is unavailable. */ }
    if (!analyticsAllowed) return false;
    if (!tagStarted) {
      tagStarted = true;
      gtag('js', new Date());
      gtag('config', measurementId, config);
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
      document.head.appendChild(script);
    }
    return true;
  }

  analytics.subscribe('ziak:marketplace_click', async function (event) {
    if (!analyticsAllowed) return;
    const data = event.customData || {};
    if (data.marketplace !== 'amazon' && data.marketplace !== 'flipkart') return;
    if (!['product', 'collection', 'footer'].includes(data.placement)) return;
    let destination;
    let page;
    try {
      destination = new URL(data.link_url);
      const hosts = data.marketplace === 'amazon' ? ['amzn.in', 'amazon.in', 'www.amazon.in'] : ['dl.flipkart.com', 'flipkart.com', 'www.flipkart.com'];
      if (destination.protocol !== 'https:' || !hosts.includes(destination.hostname)) return;
      page = new URL(event.context.document.location.href);
      if (page.hostname !== 'ziakshop.com' && page.hostname !== 'www.ziakshop.com') return;
    } catch (error) { return; }
    if (event.id && seenEvents.has(event.id)) return;
    if (event.id) {
      seenEvents.add(event.id);
      if (seenEvents.size > 1000) seenEvents.delete(seenEvents.values().next().value);
    }
    try {
      if (!configuration) configuration = configure();
      const ready = await configuration;
      if (!ready) { configuration = null; return; }
      if (!analyticsAllowed) return;
      gtag('event', 'marketplace_click', {
        send_to: measurementId,
        marketplace: data.marketplace,
        product_handle: String(data.product_handle || 'all-products').slice(0, 100),
        product_name: String(data.product_name || 'All ZIAK products').slice(0, 100),
        product_id: String(data.product_id || '').slice(0, 100),
        product_color: String(data.product_color || '').slice(0, 100),
        placement: data.placement,
        link_url: destination.href,
        page_location: page.origin + page.pathname,
        page_path: page.pathname
      });
    } catch (error) { configuration = null; }
  });
})();
