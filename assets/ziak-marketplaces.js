/*
 * Publish marketplace clicks to Shopify Customer Events.
 * A dedicated click-only custom pixel forwards ziak:marketplace_click to GA4.
 * Google & YouTube remains responsible for normal page views and ecommerce events.
 */
(function () {
  'use strict';
  if (window.__ziakMarketplaceTracking) return;
  window.__ziakMarketplaceTracking = true;

  function track(event) {
    if (event.defaultPrevented || (event.type === 'click' && event.button !== 0) || (event.type === 'auxclick' && event.button !== 1)) return;
    var target = event.target;
    var link = target && typeof target.closest === 'function' ? target.closest('a[data-ziak-marketplace]') : null;
    if (!link) return;
    var marketplace = link.getAttribute('data-ziak-marketplace');
    if (marketplace !== 'amazon' && marketplace !== 'flipkart') return;
    var destination;
    try { destination = new URL(link.href, window.location.origin); } catch (error) { return; }
    var allowed = marketplace === 'amazon' ? ['amzn.in', 'amazon.in', 'www.amazon.in'] : ['dl.flipkart.com', 'flipkart.com', 'www.flipkart.com'];
    if (destination.protocol !== 'https:' || allowed.indexOf(destination.hostname) === -1) return;
    var detail = {
      marketplace: marketplace,
      product_handle: link.getAttribute('data-marketplace-product') || 'all-products',
      product_name: link.getAttribute('data-marketplace-product-name') || 'All ZIAK products',
      product_id: link.getAttribute('data-marketplace-product-id') || '',
      product_color: link.getAttribute('data-marketplace-color') || '',
      placement: link.getAttribute('data-marketplace-placement') || 'unknown',
      link_url: destination.href,
      page_path: window.location.pathname
    };

    // Keep the local integration hook; it never interrupts navigation.
    document.dispatchEvent(new CustomEvent('ziak:marketplace:click', { detail: detail }));

    // Customer Events crosses Shopify's pixel sandbox boundary; storefront dataLayer does not.
    try {
      var privacy = window.Shopify && window.Shopify.customerPrivacy;
      if (privacy && typeof privacy.analyticsProcessingAllowed === 'function' && !privacy.analyticsProcessingAllowed()) return;
      var analytics = window.Shopify && window.Shopify.analytics;
      if (analytics && typeof analytics.publish === 'function') {
        Promise.resolve(analytics.publish('ziak:marketplace_click', detail)).catch(function () {});
      }
    } catch (error) { /* A blocked analytics integration must never block the marketplace link. */ }
  }
  document.addEventListener('click', track);
  document.addEventListener('auxclick', track);
})();
