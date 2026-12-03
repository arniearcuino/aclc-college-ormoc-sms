/**
 * Motion & Animation Controller
 * Uses GSAP (GPU-composited transform & opacity only) with graceful CSS/DOM fallbacks.
 */
(function (global) {
  'use strict';

  const ACLC = (global.ACLC = global.ACLC || {});

  function prefersReducedMotion() {
    return typeof global.matchMedia === 'function' &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function hasGsap() {
    return typeof global.gsap !== 'undefined' && !prefersReducedMotion();
  }

  let toastTimer = null;

  ACLC.motion = {
    animateOverviewEntrance: function () {
      if (!hasGsap()) return;
      const gsap = global.gsap;

      const tl = gsap.timeline({ defaults: { ease: 'power3.out', clearProps: 'transform,opacity' } });
      tl.from('.hero-stagger', { y: 12, opacity: 0, duration: 0.35, stagger: 0.06 })
        .from('.kpi-card', { y: 14, opacity: 0, duration: 0.32, stagger: 0.05 }, '-=0.2')
        .from('.surface-stagger', { y: 12, opacity: 0, duration: 0.32, stagger: 0.06 }, '-=0.18');
    },

    animatePanelSwitch: function (panelEl) {
      if (!panelEl) return;
      if (hasGsap()) {
        global.gsap.killTweensOf(panelEl);
        global.gsap.fromTo(
          panelEl,
          { y: 10, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.24, ease: 'power2.out', clearProps: 'transform,opacity' }
        );
      } else {
        panelEl.classList.remove('anim-panel-enter');
        void panelEl.offsetWidth;
        panelEl.classList.add('anim-panel-enter');
      }
    },

    animateBars: function (container) {
      if (!container || !hasGsap()) return;
      const stacks = container.querySelectorAll('.chart-bar-stack');
      if (!stacks.length) return;

      global.gsap.killTweensOf(stacks);
      global.gsap.fromTo(
        stacks,
        { scaleY: 0, opacity: 0.4 },
        {
          scaleY: 1,
          opacity: 1,
          duration: 0.45,
          stagger: 0.025,
          ease: 'power3.out',
          transformOrigin: 'bottom center',
          clearProps: 'transform,opacity'
        }
      );
    },

    animateRows: function (tbody) {
      if (!tbody || !hasGsap()) return;
      const rows = tbody.querySelectorAll('tr');
      if (!rows.length) return;

      global.gsap.killTweensOf(rows);
      global.gsap.fromTo(
        rows,
        { y: 6, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.2,
          stagger: 0.025,
          ease: 'power2.out',
          clearProps: 'transform,opacity'
        }
      );
    },

    pulseElement: function (el) {
      if (!el || !hasGsap()) return;
      global.gsap.killTweensOf(el);
      global.gsap.fromTo(
        el,
        { scale: 1.06 },
        { scale: 1, duration: 0.28, ease: 'back.out(2)', clearProps: 'transform' }
      );
    },

    openModal: function (id) {
      const modal = document.getElementById(id);
      if (!modal) return;
      modal.classList.remove('hidden');
      modal.classList.add('flex');

      const card = modal.querySelector('[data-modal-card]');
      if (card && hasGsap()) {
        global.gsap.killTweensOf([modal, card]);
        global.gsap.fromTo(
          modal,
          { opacity: 0 },
          { opacity: 1, duration: 0.18, ease: 'power1.out', clearProps: 'opacity' }
        );
        global.gsap.fromTo(
          card,
          { scale: 0.95, y: 10, opacity: 0 },
          { scale: 1, y: 0, opacity: 1, duration: 0.22, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
    },

    closeModal: function (id) {
      const modal = document.getElementById(id);
      if (!modal) return;
      const card = modal.querySelector('[data-modal-card]');

      if (card && hasGsap()) {
        global.gsap.killTweensOf([modal, card]);
        global.gsap.to(card, {
          scale: 0.96,
          y: 6,
          opacity: 0,
          duration: 0.15,
          ease: 'power2.in',
          onComplete: function () {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
            global.gsap.set(card, { clearProps: 'transform,opacity' });
          }
        });
      } else {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    },

    openDrawer: function (title, bodyHtml) {
      const drawer = document.getElementById('detailDrawer');
      const panel = document.getElementById('detailDrawerPanel');
      const titleEl = document.getElementById('detailDrawerTitle');
      const bodyEl = document.getElementById('detailDrawerBody');
      if (!drawer || !panel || !titleEl || !bodyEl) return;

      titleEl.textContent = title;
      bodyEl.innerHTML = bodyHtml;
      drawer.classList.remove('hidden');
      drawer.classList.add('flex');

      if (hasGsap()) {
        global.gsap.killTweensOf([drawer, panel]);
        global.gsap.fromTo(drawer, { opacity: 0 }, { opacity: 1, duration: 0.18, clearProps: 'opacity' });
        global.gsap.fromTo(
          panel,
          { x: '100%' },
          { x: '0%', duration: 0.24, ease: 'power3.out', clearProps: 'transform' }
        );
      }
    },

    closeDrawer: function () {
      const drawer = document.getElementById('detailDrawer');
      const panel = document.getElementById('detailDrawerPanel');
      if (!drawer || !panel) return;

      if (hasGsap()) {
        global.gsap.killTweensOf([drawer, panel]);
        global.gsap.to(panel, {
          x: '100%',
          duration: 0.18,
          ease: 'power2.in',
          onComplete: function () {
            drawer.classList.add('hidden');
            drawer.classList.remove('flex');
            global.gsap.set(panel, { clearProps: 'transform' });
          }
        });
      } else {
        drawer.classList.add('hidden');
        drawer.classList.remove('flex');
      }
    },

    showToast: function (msg) {
      const t = document.getElementById('toast');
      if (!t) return;
      t.textContent = msg;
      t.classList.remove('hidden');

      if (hasGsap()) {
        global.gsap.fromTo(
          t,
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.2, ease: 'power2.out', clearProps: 'transform,opacity' }
        );
      }

      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        if (hasGsap()) {
          global.gsap.to(t, {
            y: 8,
            opacity: 0,
            duration: 0.16,
            ease: 'power2.in',
            onComplete: () => {
              t.classList.add('hidden');
              global.gsap.set(t, { clearProps: 'transform,opacity' });
            }
          });
        } else {
          t.classList.add('hidden');
        }
      }, 2400);
    },

    playLogoLoader: function (label, onComplete) {
      const overlay = document.getElementById('authLoaderOverlay');
      const rim = document.getElementById('authLoaderRim');
      const labelEl = document.getElementById('authLoaderLabel');
      const pctEl = document.getElementById('authLoaderPct');
      if (!overlay || !rim) {
        if (typeof onComplete === 'function') onComplete();
        return;
      }

      const circumference = 298.45;
      if (labelEl) labelEl.textContent = label || 'Loading...';
      if (pctEl) pctEl.textContent = '0%';
      rim.style.strokeDashoffset = String(circumference);

      overlay.classList.remove('hidden');
      overlay.classList.add('flex');

      const durationMs = 650;
      const start = (typeof global.performance !== 'undefined' && global.performance.now)
        ? global.performance.now()
        : Date.now();

      function step(now) {
        const current = typeof now === 'number' ? now : Date.now();
        const t = Math.min(1, (current - start) / durationMs);
        const eased = 1 - Math.pow(1 - t, 3);
        const pct = Math.round(eased * 100);
        rim.style.strokeDashoffset = String(circumference * (1 - eased));
        if (pctEl) pctEl.textContent = `${pct}%`;

        if (t < 1) {
          if (typeof global.requestAnimationFrame === 'function') {
            global.requestAnimationFrame(step);
          } else {
            setTimeout(() => step(Date.now()), 16);
          }
        } else {
          overlay.classList.add('hidden');
          overlay.classList.remove('flex');
          if (typeof onComplete === 'function') onComplete();
        }
      }

      if (typeof global.requestAnimationFrame === 'function') {
        global.requestAnimationFrame(step);
      } else {
        setTimeout(() => step(Date.now() + durationMs), 16);
      }
    },

    confirmDelete: function (message, onConfirm) {
      const modal = document.getElementById('confirmDeleteModal');
      const msgEl = document.getElementById('confirmDeleteMsg');
      const okBtn = document.getElementById('confirmDeleteOkBtn');
      if (!modal || !okBtn) {
        if (typeof onConfirm === 'function') onConfirm();
        return;
      }
      if (msgEl) msgEl.textContent = message || 'Are you sure you want to delete this record?';
      okBtn.onclick = () => {
        ACLC.motion.closeModal('confirmDeleteModal');
        if (typeof onConfirm === 'function') onConfirm();
      };
      ACLC.motion.openModal('confirmDeleteModal');
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
