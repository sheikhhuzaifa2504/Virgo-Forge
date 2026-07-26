// ===== Virgo Forge — site behavior =====

document.addEventListener('DOMContentLoaded', () => {

  /* --- Nav scroll state --- */
  const nav = document.querySelector('.nav');
  const onScroll = () => {
    if (window.scrollY > 30) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
    backToTop && backToTop.classList.toggle('show', window.scrollY > 700);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* --- Mobile nav toggle --- */
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      toggle.classList.toggle('open');
      links.classList.toggle('open');
    });
    links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      toggle.classList.remove('open');
      links.classList.remove('open');
    }));
  }

  /* --- Scroll reveal --- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in'));
  }

  /* --- Animated counters --- */
  const counters = document.querySelectorAll('[data-count]');
  const animateCounter = (el) => {
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const decimals = el.dataset.count.includes('.') ? 1 : 0;
    let start = 0;
    const dur = 1400;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min((now - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = start + (target - start) * eased;
      el.textContent = val.toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (counters.length && 'IntersectionObserver' in window) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) { animateCounter(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.4 });
    counters.forEach(c => cio.observe(c));
  }

  /* --- Back to top --- */
  var backToTop = document.querySelector('.back-to-top');
  if (backToTop) {
    backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  /* --- FAQ accordion --- */
  document.querySelectorAll('.faq-item').forEach(item => {
    const btn = item.querySelector('button');
    const answer = item.querySelector('.answer');
    btn && btn.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(other => {
        if (other !== item) {
          other.classList.remove('open');
          other.querySelector('.answer').style.maxHeight = null;
        }
      });
      item.classList.toggle('open', !isOpen);
      answer.style.maxHeight = !isOpen ? answer.scrollHeight + 'px' : null;
    });
  });

  /* --- Contact form validation + submission --- */
  const form = document.getElementById('contact-form');
  if (form) {
    const statusEl = document.getElementById('form-status');
    const setError = (field, msg) => {
      const wrap = field.closest('.field');
      wrap.classList.toggle('invalid', !!msg);
      const errEl = wrap.querySelector('.err');
      if (errEl) errEl.textContent = msg || '';
    };

    const validators = {
      name: (v) => v.trim().length < 2 ? 'Enter your full name.' : '',
      email: (v) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? 'Enter a valid email address.' : '',
      business: () => '', // optional
      message: (v) => v.trim().length < 10 ? 'Tell us a little more (10+ characters).' : ''
    };

    Object.keys(validators).forEach(name => {
      const field = form.elements[name];
      if (!field) return;
      field.addEventListener('blur', () => setError(field, validators[name](field.value)));
      field.addEventListener('input', () => {
        if (field.closest('.field').classList.contains('invalid')) {
          setError(field, validators[name](field.value));
        }
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      let valid = true;
      Object.keys(validators).forEach(name => {
        const field = form.elements[name];
        if (!field) return;
        const msg = validators[name](field.value);
        setError(field, msg);
        if (msg) valid = false;
      });
      if (!valid) {
        statusEl.className = 'form-status show fail';
        statusEl.textContent = 'Please fix the highlighted fields and try again.';
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalLabel = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending…';
      statusEl.className = 'form-status show';
      statusEl.style.background = 'rgba(77,123,255,0.08)';
      statusEl.style.border = '1px solid rgba(77,123,255,0.25)';
      statusEl.style.color = '#c8d4ff';
      statusEl.textContent = 'Sending your message…';

      try {
        const endpoint = form.getAttribute('action');
        const isPlaceholder = !endpoint || endpoint.includes('YOUR_FORM_ID');

        if (isPlaceholder) {
          // No email backend connected yet — fall back to opening the
          // visitor's mail client so the message is never lost.
          await new Promise(r => setTimeout(r, 500));
          const data = new FormData(form);
          const subject = encodeURIComponent(`New inquiry from ${data.get('name')} (${data.get('business') || 'Virgo Forge site'})`);
          const body = encodeURIComponent(
            `Name: ${data.get('name')}\nEmail: ${data.get('email')}\nBusiness: ${data.get('business')}\n\n${data.get('message')}`
          );
          window.location.href = `mailto:virgoforge@gmail.com?subject=${subject}&body=${body}`;
          statusEl.className = 'form-status show ok';
          statusEl.textContent = "Opening your email client to send this — connect a form backend (see note below) to send silently instead.";
          form.reset();
        } else {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Accept': 'application/json' },
            body: new FormData(form)
          });
          if (res.ok) {
            statusEl.className = 'form-status show ok';
            statusEl.textContent = "Thanks — your message is on its way. We'll reply within one business day.";
            form.reset();
          } else {
            throw new Error('Submission failed');
          }
        }
      } catch (err) {
        statusEl.className = 'form-status show fail';
        statusEl.textContent = "Something went wrong sending your message. Please email virgoforge@gmail.com directly.";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
    });
  }
});
