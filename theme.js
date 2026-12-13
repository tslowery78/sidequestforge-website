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

    if (window.__sqfIntroTimer) {
        clearTimeout(window.__sqfIntroTimer);
        window.__sqfIntroTimer = null;
    }

    const introSplash = document.getElementById('studio-intro-splash');
    const introVideo = introSplash && introSplash.querySelector('video');
    const introSound = introSplash && introSplash.querySelector('[data-intro-sound]');
    const introSoundLabel = introSplash && introSplash.querySelector('[data-intro-sound-label]');
    const introSkip = introSplash && introSplash.querySelector('[data-intro-skip]');
    let finishIntroSplash = null;

    if (document.documentElement.classList.contains('intro-pending')) {
        const markIntroPlayed = () => {
            try {
                sessionStorage.setItem('sqfIntroPlayed', '1');
            } catch (_) {}
        };

        if (!introSplash || !introVideo) {
            markIntroPlayed();
            document.documentElement.classList.remove('intro-pending', 'intro-leaving');
        } else {
            let dismissed = false;
            let stallTimer = null;
            let maxTimer = null;
            let fadeTimer = null;

            const cleanupIntro = () => {
                const hadFocus = introSplash.contains(document.activeElement);
                introVideo.pause();
                try {
                    introVideo.currentTime = 0;
                } catch (_) {}
                introSplash.hidden = true;
                introSplash.setAttribute('aria-hidden', 'true');
                document.documentElement.classList.remove('intro-pending', 'intro-leaving');
                if (hadFocus) {
                    const main = document.getElementById('main-content');
                    if (main) main.focus({ preventScroll: true });
                }
            };

            const onIntroKeydown = event => {
                if (event.key === 'Escape') {
                    event.preventDefault();
                    finishIntroSplash(true);
                }
            };

            finishIntroSplash = (immediate = false) => {
                if (dismissed) {
                    if (immediate && fadeTimer) {
                        clearTimeout(fadeTimer);
                        fadeTimer = null;
                        cleanupIntro();
                    }
                    return;
                }
                dismissed = true;
                clearTimeout(stallTimer);
                clearTimeout(maxTimer);
                document.removeEventListener('keydown', onIntroKeydown);
                markIntroPlayed();
                if (immediate) {
                    cleanupIntro();
                } else {
                    document.documentElement.classList.add('intro-leaving');
                    fadeTimer = setTimeout(() => {
                        fadeTimer = null;
                        cleanupIntro();
                    }, 580);
                }
            };

            const updateSoundButton = () => {
                if (!introSound) return;
                const unmuted = !introVideo.muted;
                introSound.setAttribute('aria-pressed', String(unmuted));
                introSound.setAttribute('aria-label', unmuted ? 'Mute studio intro' : 'Unmute studio intro');
                if (introSoundLabel) introSoundLabel.textContent = unmuted ? 'Mute' : 'Sound';
            };

            introSplash.hidden = false;
            introSplash.setAttribute('aria-hidden', 'false');
            introVideo.muted = true;
            introVideo.defaultMuted = true;
            introVideo.playsInline = true;
            introVideo.preload = 'auto';
            updateSoundButton();

            introVideo.addEventListener('timeupdate', () => {
                if (introVideo.currentTime > 0.05) clearTimeout(stallTimer);
            });
            introVideo.addEventListener('ended', () => finishIntroSplash(false));
            introVideo.addEventListener('error', () => finishIntroSplash(true));
            const introSource = introVideo.querySelector('source');
            if (introSource) introSource.addEventListener('error', () => finishIntroSplash(true));

            if (introSound) {
                introSound.addEventListener('click', () => {
                    introVideo.muted = !introVideo.muted;
                    updateSoundButton();
                    if (introVideo.paused && !dismissed) {
                        const p = introVideo.play();
                        if (p && typeof p.catch === 'function') p.catch(() => {});
                    }
                });
            }

            if (introSkip) {
                introSkip.addEventListener('click', () => finishIntroSplash(true));
            }

            document.addEventListener('keydown', onIntroKeydown);

            stallTimer = setTimeout(() => {
                if (!dismissed && (introVideo.paused || introVideo.currentTime <= 0.05)) {
                    finishIntroSplash(true);
                }
            }, 3500);
            maxTimer = setTimeout(() => finishIntroSplash(false), 14000);

            try {
                introVideo.currentTime = 0;
            } catch (_) {}
            const introPlay = introVideo.play();
            if (introPlay && typeof introPlay.catch === 'function') {
                introPlay.catch(() => finishIntroSplash(true));
            }
        }
    }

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
            if (finishIntroSplash) finishIntroSplash(true);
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
