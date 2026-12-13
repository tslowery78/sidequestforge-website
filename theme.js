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

    const bumperDialog = document.getElementById('studio-bumper-dialog');
    const bumperOpen = document.querySelector('[data-bumper-open]');
    const bumperClose = bumperDialog && bumperDialog.querySelector('[data-bumper-close]');
    const bumperVideo = bumperDialog && bumperDialog.querySelector('video');
    const inlineBumper = document.querySelector('.studio-bumper video');

    if (bumperDialog && bumperOpen && bumperVideo) {
        const stopDialogVideo = () => {
            bumperVideo.pause();
            try {
                bumperVideo.currentTime = 0;
            } catch (_) {}
        };

        const closeDialog = () => {
            stopDialogVideo();
            if (typeof bumperDialog.close === 'function') {
                if (bumperDialog.open) bumperDialog.close();
            } else {
                bumperDialog.removeAttribute('open');
                bumperOpen.focus();
            }
        };

        bumperVideo.addEventListener('play', () => {
            if (!bumperDialog.open) stopDialogVideo();
        });

        bumperOpen.addEventListener('click', () => {
            if (inlineBumper && !inlineBumper.paused) inlineBumper.pause();
            if (typeof bumperDialog.showModal === 'function') {
                if (!bumperDialog.open) bumperDialog.showModal();
            } else {
                bumperDialog.setAttribute('open', '');
            }
            try {
                bumperVideo.currentTime = 0;
            } catch (_) {}
            const playPromise = bumperVideo.play();
            if (playPromise && typeof playPromise.catch === 'function') {
                playPromise.catch(() => {});
            }
        });

        if (bumperClose) {
            bumperClose.addEventListener('click', closeDialog);
        }

        bumperDialog.addEventListener('click', event => {
            if (event.target === bumperDialog) closeDialog();
        });

        bumperDialog.addEventListener('cancel', stopDialogVideo);

        bumperDialog.addEventListener('close', () => {
            stopDialogVideo();
            bumperOpen.focus();
        });
    }
});
