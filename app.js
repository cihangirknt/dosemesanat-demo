/* ==========================================================================
   Sanat Koltuk Döşeme — Smooth Motion, Before/After & Editorial Gallery JS
   ========================================================================== */

(() => {
  /* Demo Toast Helper (Portfolio Mode — no external phone/WhatsApp number) */
  const demoToast = document.getElementById('demoToast');
  let toastTimer = null;
  const showDemoToast = (message) => {
    if (!demoToast) return;
    demoToast.textContent = message;
    demoToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => demoToast.classList.remove('show'), 3200);
  };

  document.querySelectorAll('[data-demo-action]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const type = el.dataset.demoAction;
      if (type === 'whatsapp') {
        showDemoToast('Portfolyo demosu: Canlı yayında bu buton hazırlanan mesajla WhatsApp’ı açar.');
      } else if (type === 'phone') {
        showDemoToast('Portfolyo demosu: Canlı yayında bu buton doğrudan işletme telefonunu arar.');
      } else {
        showDemoToast('Portfolyo demosu: Harici sosyal medya bağlantısı devre dışı bırakıldı.');
      }
    });
  });

  /* 1. Navbar scroll state & mobile drawer */
  const navbar = document.getElementById('navbar');
  const menuToggle = document.getElementById('menuToggle');
  const mobileMenu = document.getElementById('mobileMenu');

  const onScroll = () => {
    navbar.classList.toggle('scrolled', window.scrollY > 36);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  menuToggle?.addEventListener('click', () => {
    const open = mobileMenu.classList.toggle('open');
    menuToggle.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    mobileMenu.setAttribute('aria-hidden', String(!open));
  });

  mobileMenu?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mobileMenu.classList.remove('open');
      menuToggle.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  });

  /* 2. Scroll-Reveal Choreography */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in-view'));
  }

  /* 3. Silky Before / After Comparison Slider */
  const baStage = document.getElementById('baStage');
  const baClip = document.getElementById('baClip');
  const baDivider = document.getElementById('baDivider');

  if (baStage && baClip && baDivider) {
    let targetPct = 52;
    let currentPct = 52;
    let dragging = false;
    let rafId = null;
    let hasInteracted = false;

    const renderBA = () => {
      currentPct += (targetPct - currentPct) * 0.24;
      if (Math.abs(targetPct - currentPct) < 0.05) {
        currentPct = targetPct;
      }
      baClip.style.clipPath = `inset(0 ${100 - currentPct}% 0 0)`;
      baDivider.style.left = `${currentPct}%`;
      baStage.setAttribute('aria-valuenow', String(Math.round(currentPct)));

      if (Math.abs(targetPct - currentPct) >= 0.05 || dragging) {
        rafId = requestAnimationFrame(renderBA);
      } else {
        rafId = null;
      }
    };

    const setPercent = (pct) => {
      targetPct = Math.max(4, Math.min(96, pct));
      if (!rafId) rafId = requestAnimationFrame(renderBA);
    };

    const updateFromClientX = (clientX) => {
      const rect = baStage.getBoundingClientRect();
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setPercent(pct);
    };

    baStage.addEventListener('pointerdown', (e) => {
      dragging = true;
      hasInteracted = true;
      baStage.classList.add('dragging');
      baStage.setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    });

    baStage.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      updateFromClientX(e.clientX);
    });

    const endDrag = () => {
      dragging = false;
      baStage.classList.remove('dragging');
    };
    baStage.addEventListener('pointerup', endDrag);
    baStage.addEventListener('pointercancel', endDrag);

    baStage.addEventListener('keydown', (e) => {
      hasInteracted = true;
      if (e.key === 'ArrowLeft') setPercent(targetPct - 5);
      if (e.key === 'ArrowRight') setPercent(targetPct + 5);
    });

    // Subtle inviting demo nudge once when entering viewport
    if ('IntersectionObserver' in window) {
      const baObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !hasInteracted) {
              setTimeout(() => !hasInteracted && setPercent(66), 350);
              setTimeout(() => !hasInteracted && setPercent(38), 950);
              setTimeout(() => !hasInteracted && setPercent(52), 1550);
              baObserver.unobserve(baStage);
            }
          });
        },
        { threshold: 0.45 }
      );
      baObserver.observe(baStage);
    }
  }

  /* 4. Editorial Gallery Carousel (Drag + Smooth Transitions + Filter + Lightbox) */
  const track = document.getElementById('carouselTrack');
  const allCards = Array.from(document.querySelectorAll('.slide-card'));
  const filterPills = document.querySelectorAll('#filterPills .pill');
  const prevBtn = document.getElementById('carouselPrev');
  const nextBtn = document.getElementById('carouselNext');
  const counterEl = document.getElementById('carouselCounter');
  const progressEl = document.getElementById('carouselProgress');

  const getVisibleCards = () => allCards.filter((c) => !c.classList.contains('is-hidden'));

  const updateCarouselState = () => {
    const visible = getVisibleCards();
    if (!visible.length || !track) return;

    const trackRect = track.getBoundingClientRect();
    const anchorX = trackRect.left + trackRect.width * 0.35;
    let closestIdx = 0;
    let minDist = Infinity;

    visible.forEach((card, idx) => {
      const rect = card.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const dist = Math.abs(center - anchorX);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = idx;
      }
    });

    visible.forEach((card, idx) => {
      card.classList.toggle('is-active', idx === closestIdx);
    });

    const total = visible.length;
    const current = closestIdx + 1;
    if (counterEl) {
      counterEl.textContent = `${String(current).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    }
    if (progressEl) {
      progressEl.style.width = `${(current / total) * 100}%`;
    }
  };

  if (track) {
    let scrollTick = false;
    track.addEventListener(
      'scroll',
      () => {
        if (!scrollTick) {
          requestAnimationFrame(() => {
            updateCarouselState();
            scrollTick = false;
          });
          scrollTick = true;
        }
      },
      { passive: true }
    );

    // Smooth mouse drag-to-scroll
    let isDown = false;
    let startX = 0;
    let startScroll = 0;
    let moved = false;

    track.addEventListener('mousedown', (e) => {
      isDown = true;
      moved = false;
      startX = e.pageX;
      startScroll = track.scrollLeft;
      track.classList.add('is-dragging');
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      const dx = e.pageX - startX;
      if (Math.abs(dx) > 6) moved = true;
      track.scrollLeft = startScroll - dx * 1.25;
    });

    window.addEventListener('mouseup', () => {
      if (!isDown) return;
      isDown = false;
      track.classList.remove('is-dragging');
    });

    const scrollByCard = (dir) => {
      const visible = getVisibleCards();
      if (!visible.length) return;
      const step = visible[0].getBoundingClientRect().width + 26;
      track.scrollBy({ left: dir * step, behavior: 'smooth' });
    };

    prevBtn?.addEventListener('click', () => scrollByCard(-1));
    nextBtn?.addEventListener('click', () => scrollByCard(1));

    // Category filter with smooth transition
    filterPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        filterPills.forEach((p) => {
          p.classList.remove('active');
          p.setAttribute('aria-selected', 'false');
        });
        pill.classList.add('active');
        pill.setAttribute('aria-selected', 'true');

        const filter = pill.dataset.filter;
        allCards.forEach((card) => {
          const match = filter === 'all' || card.dataset.category === filter;
          card.classList.toggle('is-hidden', !match);
        });

        track.scrollTo({ left: 0, behavior: 'smooth' });
        setTimeout(updateCarouselState, 60);
      });
    });

    updateCarouselState();

    /* 5. Cinematic Fullscreen Lightbox */
    const lightbox = document.getElementById('lightbox');
    const lbImg = document.getElementById('lbImg');
    const lbCat = document.getElementById('lbCat');
    const lbTitle = document.getElementById('lbTitle');
    const lbDesc = document.getElementById('lbDesc');
    const lbWa = document.getElementById('lbWa');
    const lbClose = document.getElementById('lbClose');
    const lbPrev = document.getElementById('lbPrev');
    const lbNext = document.getElementById('lbNext');

    let lbList = [];
    let lbIndex = 0;

    const showLightboxSlide = (index, animate = true) => {
      if (!lbList.length) return;
      lbIndex = (index + lbList.length) % lbList.length;
      const card = lbList[lbIndex];
      const img = card.querySelector('img');
      const cat = card.querySelector('.slide-cat')?.textContent || '';
      const title = card.querySelector('h3')?.textContent || '';
      const desc = card.querySelector('p')?.textContent || '';

      const apply = () => {
        lbImg.src = img.src;
        lbImg.alt = img.alt;
        lbCat.textContent = cat;
        lbTitle.textContent = title;
        lbDesc.textContent = desc;
        lbImg.classList.remove('switching');
      };

      if (animate) {
        lbImg.classList.add('switching');
        setTimeout(apply, 180);
      } else {
        apply();
      }
    };

    const openLightbox = (card) => {
      lbList = getVisibleCards();
      const idx = lbList.indexOf(card);
      showLightboxSlide(idx >= 0 ? idx : 0, false);
      lightbox.classList.add('open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };

    const closeLightbox = () => {
      lightbox.classList.remove('open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    allCards.forEach((card) => {
      card.querySelector('.slide-media')?.addEventListener('click', () => {
        if (moved) return;
        openLightbox(card);
      });
    });

    lbClose?.addEventListener('click', closeLightbox);
    lbPrev?.addEventListener('click', () => showLightboxSlide(lbIndex - 1));
    lbNext?.addEventListener('click', () => showLightboxSlide(lbIndex + 1));

    lightbox?.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    window.addEventListener('keydown', (e) => {
      if (!lightbox?.classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') showLightboxSlide(lbIndex - 1);
      if (e.key === 'ArrowRight') showLightboxSlide(lbIndex + 1);
    });

    // Touch swipe inside lightbox
    let touchStartX = 0;
    lightbox?.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    lightbox?.addEventListener('touchend', (e) => {
      const diff = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(diff) > 45) {
        showLightboxSlide(diff > 0 ? lbIndex - 1 : lbIndex + 1);
      }
    }, { passive: true });
  }

  /* 6. Fabric Guide Interactive Tabs */
  const fabricTabs = document.querySelectorAll('#fabricTabs .fabric-tab');
  const fabricPanels = document.querySelectorAll('#fabricPanels .fabric-panel');

  fabricTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      fabricTabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      fabricPanels.forEach((p) => {
        p.classList.toggle('active', p.dataset.panel === target);
      });
    });
  });

  /* 7. Smart WhatsApp Quote Wizard (Demo Preview Only) */
  let selectedItem = 'Koltuk Takımı';
  let selectedArea = 'Merkez';
  const areaAblative = {
    'Merkez': "Merkez'den",
    'Kuzey İlçe': "Kuzey İlçe'den",
    'Güney İlçe': "Güney İlçe'den",
    'Çevre Bölge': "Çevre Bölge'den"
  };
  const waPreviewText = document.getElementById('waPreviewText');

  const updateWhatsApp = () => {
    const fromArea = areaAblative[selectedArea] || `${selectedArea}'dan`;
    const msg = `Merhaba, ${fromArea} yazıyorum. ${selectedItem} yenileme için fotoğraf gönderip fiyat almak istiyorum.`;
    if (waPreviewText) waPreviewText.textContent = msg;
  };

  document.querySelectorAll('#itemChips .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#itemChips .chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedItem = btn.dataset.val;
      updateWhatsApp();
    });
  });

  document.querySelectorAll('#areaChips .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#areaChips .chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedArea = btn.dataset.val;
      updateWhatsApp();
    });
  });

  /* 8. Smooth FAQ Accordion */
  document.querySelectorAll('.faq-item').forEach((item) => {
    const btn = item.querySelector('.faq-q');
    btn?.addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      document.querySelectorAll('.faq-item').forEach((other) => {
        other.classList.remove('is-open');
        other.querySelector('.faq-q')?.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
})();
