(function () {
  'use strict';

  function init(root) {
    if (root.getAttribute('data-share-ready')) return;
    var trigger = root.querySelector('[data-share-trigger]');
    var dialog = root.querySelector('[data-share-dialog]');
    var input = root.querySelector('[data-share-link]');
    var copy = root.querySelector('[data-share-copy]');
    var status = root.querySelector('[data-share-status]');
    if (!trigger || !dialog || !input || !copy || typeof dialog.showModal !== 'function') return;
    root.setAttribute('data-share-ready', 'true');
    trigger.hidden = false;

    function shareData() {
      var url = new URL(root.getAttribute('data-share-url'), window.location.origin);
      url.search = '';
      url.hash = '';
      var variant = new URL(window.location.href).searchParams.get('variant') || root.getAttribute('data-share-variant');
      if (variant && /^\d+$/.test(variant)) url.searchParams.set('variant', variant);
      var title = root.getAttribute('data-share-title') || document.title;
      return { title: title, text: 'Have a look at ' + title + ' from ZIAK.', url: url.href };
    }

    function openOptions(data) {
      var encodedUrl = encodeURIComponent(data.url);
      var encodedText = encodeURIComponent(data.text);
      var links = {
        whatsapp: 'https://wa.me/?text=' + encodeURIComponent(data.text + '\n' + data.url),
        facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + encodedUrl,
        x: 'https://twitter.com/intent/tweet?text=' + encodedText + '&url=' + encodedUrl,
        telegram: 'https://t.me/share/url?url=' + encodedUrl + '&text=' + encodedText,
        linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodedUrl,
        email: 'mailto:?subject=' + encodeURIComponent(data.title) + '&body=' + encodeURIComponent(data.text + '\n\n' + data.url)
      };
      root.querySelectorAll('[data-share-network]').forEach(function (link) {
        link.href = links[link.getAttribute('data-share-network')];
      });
      input.value = data.url;
      status.textContent = '';
      if (!dialog.open) dialog.showModal();
    }

    trigger.addEventListener('click', async function () {
      var data = shareData();
      if (typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare(data))) {
        trigger.disabled = true;
        try {
          await navigator.share(data);
          return;
        } catch (error) {
          if (error && error.name === 'AbortError') return;
        } finally {
          trigger.disabled = false;
        }
      }
      openOptions(data);
    });

    root.querySelector('[data-share-close]').addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('close', function () { trigger.focus({ preventScroll: true }); });
    dialog.addEventListener('click', function (event) {
      if (event.target !== dialog) return;
      var rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });

    copy.addEventListener('click', async function () {
      var copied = false;
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(input.value);
          copied = true;
        }
      } catch (error) { /* Keep a manual-copy fallback available. */ }
      if (!copied) {
        input.focus();
        input.select();
        input.setSelectionRange(0, input.value.length);
        try { copied = typeof document.execCommand === 'function' && document.execCommand('copy'); }
        catch (error) { copied = false; }
      }
      status.textContent = copied ? 'Link copied.' : 'Select and copy the product link above.';
    });
  }

  function boot(scope) {
    scope.querySelectorAll('[data-ziak-product-share]').forEach(init);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { boot(document); });
  else boot(document);
  document.addEventListener('shopify:section:load', function (event) { boot(event.target); });
})();
