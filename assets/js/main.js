// ATC SkyWorks — main.js
(function () {
  // Hero video: nudge autoplay (some mobile browsers need an explicit play call).
  var heroVideo = document.querySelector('.hero-video');
  if (heroVideo) {
    var tryPlay = function () {
      var p = heroVideo.play();
      if (p && p.catch) p.catch(function () {});
    };
    tryPlay();
    document.addEventListener('touchstart', tryPlay, { once: true });
    document.addEventListener('click', tryPlay, { once: true });
  }

  // Masked headline video: once the clip can play and CSS masks are supported,
  // show the live flight footage inside the headline word "Intelligence".
  // If anything is unsupported, the poster-filled word stays as the fallback.
  var maskWrap = document.querySelector('.mask-wrap');
  var maskVideo = document.querySelector('.mask-video');
  var masksOk = false;
  try {
    masksOk = window.CSS && (CSS.supports('mask-image', 'url("x")') || CSS.supports('-webkit-mask-image', 'url("x")'));
  } catch (e) { masksOk = false; }
  if (maskWrap && maskVideo && masksOk && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var maskReady = function () {
      if (heroVideo && isFinite(heroVideo.currentTime)) {
        try { maskVideo.currentTime = heroVideo.currentTime; } catch (e) {}
      }
      var p = maskVideo.play();
      if (p && p.catch) p.catch(function () {});
      maskWrap.classList.add('video-on');
    };
    if (maskVideo.readyState >= 3) maskReady();
    else maskVideo.addEventListener('canplay', maskReady, { once: true });
  }

  // Footer year
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Mobile nav
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Portfolio filters
  var buttons = document.querySelectorAll('.filters button[data-filter]');
  var items = document.querySelectorAll('.pf-item[data-cat]');
  if (buttons.length && items.length) {
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-filter');
        buttons.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        items.forEach(function (item) {
          item.style.display = (f === 'all' || item.getAttribute('data-cat') === f) ? '' : 'none';
        });
      });
    });
  }

  // Portfolio lightbox: click a photo for a full-screen preview.
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = lb.querySelector('img');
    var lbTitle = lb.querySelector('.lb-cap strong');
    var lbText = lb.querySelector('.lb-cap span');
    var lbCount = lb.querySelector('.lb-count');
    var lbItems = document.querySelectorAll('.pf-item');
    var current = [];
    var idx = 0;
    function visibleItems() {
      return Array.prototype.filter.call(lbItems, function (it) { return it.style.display !== 'none'; });
    }
    function show(i) {
      idx = (i + current.length) % current.length;
      var item = current[idx];
      var img = item.querySelector('img.photo');
      lbImg.src = img.src;
      lbImg.alt = img.alt || '';
      var h = item.querySelector('.pf-body h3');
      var p = item.querySelector('.pf-body p');
      lbTitle.textContent = h ? h.textContent : '';
      lbText.textContent = p ? p.textContent : '';
      lbCount.textContent = (idx + 1) + ' / ' + current.length;
    }
    lbItems.forEach(function (item) {
      var img = item.querySelector('img.photo');
      if (!img) return;
      img.addEventListener('click', function () {
        current = visibleItems();
        show(current.indexOf(item));
        lb.classList.add('open');
        document.body.style.overflow = 'hidden';
      });
    });
    function close() { lb.classList.remove('open'); document.body.style.overflow = ''; }
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', function (e) { e.stopPropagation(); show(idx - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function (e) { e.stopPropagation(); show(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  // Quote form: submit in-page to the hosted form handler (FormSubmit),
  // which delivers the request to info@atcskyworks.com. No mail app needed.
  // Without JavaScript the form falls back to a normal POST to the same
  // handler (see the form's action attribute in contact.html).
  var form = document.getElementById('quote-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = document.getElementById('form-status');
      var btn = document.getElementById('quote-submit');
      var d = new FormData(form);
      function show(kind, msg) {
        if (!status) return;
        status.hidden = false;
        status.className = 'form-status ' + kind;
        status.textContent = msg;
      }
      if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
      show('sending', 'Sending your request…');
      fetch('https://formsubmit.co/ajax/info@atcskyworks.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          name: d.get('name') || '',
          email: d.get('email') || '',
          phone: d.get('phone') || '',
          service: d.get('service') || '',
          location: d.get('location') || '',
          timeline: d.get('timeline') || '',
          details: d.get('details') || '',
          _subject: 'New quote request — ATC SkyWorks website',
          _template: 'table',
          _captcha: 'false',
          _honey: d.get('_honey') || ''
        })
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (data) {
        // FormSubmit answers HTTP 200 with success:"false" when the form
        // endpoint is not yet activated or a submission is rejected.
        if (!data || String(data.success) !== 'true') {
          throw new Error((data && data.message) || 'Submission rejected');
        }
        form.reset();
        show('success', 'Thank you — your request has been sent. We will review it and reply by email shortly. If it is urgent, call us at (678) 939-3088.');
      }).catch(function () {
        show('error', 'Something went wrong and your request was not sent. Please try again, email us at info@atcskyworks.com, or call (678) 939-3088.');
      }).finally(function () {
        if (btn) { btn.disabled = false; btn.textContent = 'Send Request'; }
      });
    });
  }
})();
