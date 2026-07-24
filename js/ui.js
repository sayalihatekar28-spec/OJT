// ══════════════════════════════════════════
//  UI.JS — Modern UI Components
//  Ripple · Sidebar · Transitions · Spinner
// ══════════════════════════════════════════

// ── Inject global DOM elements ──
(function injectUI() {
    // Page transition overlay
    if (!document.getElementById('page-transition')) {
        const el = document.createElement('div');
        el.id = 'page-transition';
        document.body.appendChild(el);
    }
    // Global spinner
    if (!document.getElementById('global-spinner')) {
        const el = document.createElement('div');
        el.id = 'global-spinner';
        el.innerHTML = '<div class="spinner-ring"></div><div class="spinner-text">Loading…</div>';
        document.body.appendChild(el);
    }
    // Sidebar overlay (mobile)
    if (!document.getElementById('sidebar-overlay')) {
        const el = document.createElement('div');
        el.id = 'sidebar-overlay';
        el.className = 'sidebar-overlay';
        el.onclick = closeMobileSidebar;
        document.body.appendChild(el);
    }
    // Sidebar toggle button
    if (!document.getElementById('sidebar-toggle')) {
        const el = document.createElement('button');
        el.id = 'sidebar-toggle';
        el.className = 'sidebar-toggle';
        el.innerHTML = '☰';
        el.title = 'Toggle sidebar';
        el.onclick = toggleSidebar;
        document.body.appendChild(el);
    }
})();

// ── Page transition on navigation ──
function navigateTo(url) {
    const overlay = document.getElementById('page-transition');
    overlay.classList.add('fade-in');
    setTimeout(() => { window.location = url; }, 260);
}

// Intercept all internal links with data-nav attribute
document.addEventListener('click', e => {
    const el = e.target.closest('[data-nav]');
    if (el) { e.preventDefault(); navigateTo(el.dataset.nav); }
});

// Fade in on page load
window.addEventListener('load', () => {
    document.body.classList.add('page-fade');
    const overlay = document.getElementById('page-transition');
    overlay.classList.remove('fade-in');
    overlay.classList.add('fade-out');
});

// ── Global spinner ──
function showSpinner(text) {
    const s = document.getElementById('global-spinner');
    if (!s) return;
    const t = s.querySelector('.spinner-text');
    if (t && text) t.textContent = text;
    s.classList.add('show');
}
function hideSpinner() {
    const s = document.getElementById('global-spinner');
    if (s) s.classList.remove('show');
}

// ── Ripple effect ──
function addRipple(e) {
    const btn  = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x    = e.clientX - rect.left - size / 2;
    const y    = e.clientY - rect.top  - size / 2;
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px;`;
    btn.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
}

// Auto-attach ripple to all .btn-grad and .btn-ripple elements
function attachRipples() {
    document.querySelectorAll('.btn-grad, .btn-ripple').forEach(btn => {
        if (!btn.dataset.rippleAttached) {
            btn.addEventListener('click', addRipple);
            btn.dataset.rippleAttached = '1';
        }
    });
}

// ── Sidebar toggle ──
let sidebarCollapsed = false;

function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    if (!sidebar) return;
    const isMobile = window.innerWidth <= 768;

    if (isMobile) {
        sidebar.classList.toggle('mobile-open');
        document.getElementById('sidebar-overlay').classList.toggle('show', sidebar.classList.contains('mobile-open'));
    } else {
        sidebarCollapsed = !sidebarCollapsed;
        sidebar.classList.toggle('collapsed', sidebarCollapsed);
        localStorage.setItem('ams_sidebar_collapsed', sidebarCollapsed ? '1' : '0');
    }
}

function closeMobileSidebar() {
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) sidebar.classList.remove('mobile-open');
    document.getElementById('sidebar-overlay')?.classList.remove('show');
}

// Restore sidebar state
function restoreSidebar() {
    if (window.innerWidth > 768) {
        const saved = localStorage.getItem('ams_sidebar_collapsed');
        if (saved === '1') {
            sidebarCollapsed = true;
            document.querySelector('.sidebar')?.classList.add('collapsed');
        }
    }
}

// Add data-tip tooltips to nav items for collapsed sidebar
function addNavTooltips() {
    document.querySelectorAll('.nav-item').forEach(item => {
        if (!item.dataset.tip) {
            const textEl = item.querySelector('span:not(.icon)');
            if (textEl) item.dataset.tip = textEl.textContent.trim();
        }
    });
}

// ── Animate progress bars ──
function animateAllBars() {
    document.querySelectorAll('[data-target]').forEach(el => {
        el.classList.add('anim-bar');
        setTimeout(() => { el.style.width = el.dataset.target + '%'; }, 80);
    });
}

// ── Animate numbers (count-up) ──
function countUp(el, target, duration = 800) {
    const start = 0;
    const step  = target / (duration / 16);
    let   cur   = start;
    const timer = setInterval(() => {
        cur += step;
        if (cur >= target) { cur = target; clearInterval(timer); }
        el.textContent = Math.floor(cur) + (el.dataset.suffix || '');
    }, 16);
}

function animateStatValues() {
    document.querySelectorAll('.stat-val, .card-value, .value').forEach(el => {
        const raw = el.textContent.trim();
        const num = parseInt(raw.replace(/[^0-9]/g, ''));
        if (!isNaN(num) && num > 0 && raw.length < 8) {
            el.dataset.suffix = raw.replace(/[0-9]/g, '').trim();
            countUp(el, num);
        }
    });
}

// ── Intersection observer for card animations ── 
function observeCards() {
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (e.isIntersecting) {
                e.target.classList.add('anim-stat');
                observer.unobserve(e.target);
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.stat-card, .glass-card, .soft-card, .subject-card, .alert-card').forEach(el => {
        if (!el.classList.contains('anim-stat')) observer.observe(el);
    });
}

// ── Skeleton loader helpers ──
function showSkeleton(containerId, rows = 3) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = Array(rows).fill(0).map(() =>
        `<div class="skeleton" style="height:44px;margin-bottom:10px;border-radius:10px;"></div>`
    ).join('');
}

// ── Active nav highlight ──
function highlightActiveNav() {
    const page = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
        item.classList.toggle('active', item.dataset.page === page);
    });
}

// ── Smooth page switching (for SPA-style pages) ──
const _origShowPage = window.showPage;
if (typeof _origShowPage === 'function') {
    window.showPage = function(name) {
        const pages = document.querySelectorAll('.page');
        pages.forEach(p => { p.style.opacity = '0'; p.style.transform = 'translateY(8px)'; });
        _origShowPage(name);
        const active = document.getElementById('page-' + name);
        if (active) {
            requestAnimationFrame(() => {
                active.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
                active.style.opacity = '1';
                active.style.transform = 'translateY(0)';
            });
        }
        setTimeout(() => { attachRipples(); observeCards(); animateAllBars(); }, 100);
    };
}

// ── Init on DOM ready ──
document.addEventListener('DOMContentLoaded', () => {
    restoreSidebar();
    addNavTooltips();
    attachRipples();
    observeCards();
    highlightActiveNav();
    setTimeout(animateStatValues, 300);
    setTimeout(animateAllBars, 200);
});

// Re-run after dynamic content changes
const _mutObs = new MutationObserver(() => {
    attachRipples();
    observeCards();
});
_mutObs.observe(document.body, { childList: true, subtree: true });
