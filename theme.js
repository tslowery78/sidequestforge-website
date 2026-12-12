// Keep normal fragment navigation, browser history and CSS scroll offsets intact.
document.addEventListener('DOMContentLoaded', () => {
    const menu = document.querySelector('.nav-menu');
    const toggle = document.querySelector('.nav-toggle');
    if (!menu || !toggle) return;

    const mobile = window.matchMedia('(max-width: 960px)');
    const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

    function setOpen(open) {
        menu.classList.toggle('active', open);
        toggle.setAttribute('aria-expanded', String(open));
    }

    toggle.addEventListener('click', () => setOpen(!isOpen()));
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && isOpen()) {
            setOpen(false);
            toggle.focus();
        }
    });

    document.addEventListener('focusin', event => {
        if (!menu.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
    });

    document.addEventListener('click', event => {
        if (toggle.contains(event.target)) return;
        const link = event.target.closest('a[href^="#"]');
        if (!menu.contains(event.target) || link) setOpen(false);
        if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

        // Resume tabbing from the chosen app or section, including on mobile.
        const target = document.getElementById(link.hash.slice(1));
        if (target) {
            if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
            target.focus({ preventScroll: true });
        }
    });

    mobile.addEventListener('change', () => {
        if (mobile.matches && menu.contains(document.activeElement)) toggle.focus();
        setOpen(false);
    });
});
