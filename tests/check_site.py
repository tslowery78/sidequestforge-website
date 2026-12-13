"""Offline UI checks. Run with Python Playwright and a local Chrome installation."""
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://site.test/"
PAGES = ["index.html", "platetag66.html", "help.html", "privacy.html", "terms.html"]
WIDTHS = [320, 390, 768, 960, 1024, 1440]
APPS = {
    "platetag66": "6746414142",
    "colordots": "6820308157",
    "stickclash": "6819939450",
    "lumberjackjack": "6819502172",
    "pippoint": "6818886355",
}


def check_pages(page):
    links = []
    targets = {}
    for name in PAGES:
        page.goto(ORIGIN + name)
        page.keyboard.press("Tab")
        expect(page.locator(".skip-link")).to_be_focused()
        page.keyboard.press("Enter")
        expect(page.locator("main")).to_be_focused()
        expect(page.locator("main h1")).to_have_count(1)
        expect(page.locator(".theme-toggle")).to_have_count(0)
        page.evaluate("""async () => {
            document.querySelectorAll("img").forEach(img => img.loading="eager");
            await Promise.all([...document.images].map(img => img.decode()));
            await document.fonts.ready;
        }""")
        assert page.evaluate("document.fonts.check('800 24px Gabarito')")
        ids = page.locator("[id]").evaluate_all("els => els.map(el => el.id)")
        assert len(ids) == len(set(ids)), name
        targets[name] = ids
        links.extend(page.locator("a").evaluate_all("els => els.map(el => el.href)"))
        for width in WIDTHS:
            page.set_viewport_size({"width": width, "height": 844})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (name, width)
            if width == 390:
                toggle = page.locator(".nav-toggle")
                toggle.click()
                expect(page.locator("#primary-menu")).to_be_visible()
                expect(toggle).to_have_attribute("aria-expanded", "true")
                page.keyboard.press("Tab")
                expect(page.locator("#primary-menu a").first).to_be_focused()
                page.keyboard.press("Escape")
                expect(toggle).to_be_focused()
                expect(page.locator("#primary-menu")).to_be_hidden()
                expect(toggle).to_have_attribute("aria-expanded", "false")
    for link in links:
        if link.startswith(ORIGIN):
            url = urlsplit(link)
            ids = targets[url.path.lstrip("/") or "index.html"]
            assert not url.fragment or url.fragment in ids, link
    print(f"{len(PAGES) * len(WIDTHS)} layouts, assets, menus and local links OK")


def check_navigation(page):
    page.set_viewport_size({"width": 390, "height": 844})
    page.goto(ORIGIN)
    page.locator('.hero a[href="#apps"]').click()
    expect(page).to_have_url(ORIGIN + "#apps")
    expect(page.locator("#apps")).to_be_focused()
    page.go_back()
    expect(page).to_have_url(ORIGIN)
    page.locator(".nav-toggle").click()
    page.locator('.nav-menu [href="#apps"]').click()
    expect(page.locator("#primary-menu")).to_be_hidden()
    expect(page.locator("#apps")).to_be_focused()
    for app, store in APPS.items():
        page.locator(f'main a[href="#{app}"]').first.click()
        target = page.locator("#" + app)
        expect(target).to_be_in_viewport()
        expect(target).to_be_focused()
        expect(page).to_have_url(ORIGIN + "#" + app)
        assert target.bounding_box()["y"] >= page.locator(".header").bounding_box()["height"] - 1, app
        expect(target.locator(f'a[href^="https://apps.apple.com/"][href$="id{store}"]')).to_be_visible()
    print("Hero, history, five app shortcuts and matching App Store IDs OK")
    page.locator('#platetag66 a[href="platetag66.html"]').click()
    expect(page).to_have_url(ORIGIN + "platetag66.html")
    item = page.locator("#faq details").first
    item.locator("summary").click()
    expect(item.locator(".faq-answer")).to_be_visible()
    page.locator(".nav-toggle").click()
    page.locator('.nav-menu [href="index.html#workshop"]').click()
    expect(page.locator("#workshop h2")).to_be_in_viewport()
    print("PlateTag66 details, FAQ and return to workshop OK")


def check_signup(page):
    page.goto(ORIGIN)
    form = page.locator("form.notify-form")
    expect(form).to_have_attribute("action", "https://formspree.io/f/xeokgypd")
    email = form.locator('[name="email"]')
    submit = form.locator("button")
    status = form.get_by_role("status")
    email.fill("invalid")
    assert not email.evaluate("el => el.validity.valid")
    email.fill("reader@example.com")
    for code in [422, 200]:
        page.route("https://formspree.io/**", lambda route: route.fulfill(
            status=code, json={} if code == 200 else {"error": "Try again"},
            headers={"Access-Control-Allow-Origin": "*"}), times=1)
        submit.click()
        expect(status).to_have_text("Try again" if code == 422 else "Thanks for subscribing!")
        expect(email).to_have_value("reader@example.com" if code == 422 else "")
        expect(submit).to_be_enabled()
    print("Signup validation, simulated failure, retry and success OK")


def check_bumper(page):
    page.set_viewport_size({"width": 1440, "height": 900})
    page.goto(ORIGIN)
    expect(page.locator("#studio-intro-splash")).to_be_hidden()
    inline_video = page.locator("#about .studio-bumper video")
    expect(inline_video).to_be_visible()
    expect(inline_video).to_have_attribute("poster", "assets/web/bumper-poster.webp")
    expect(inline_video.locator("source")).to_have_attribute("src", "assets/web/studio-bumper.mp4")

    trigger = page.locator("[data-bumper-open]")
    dialog = page.locator("#studio-bumper-dialog")
    dialog_video = dialog.locator("video")
    expect(trigger).to_be_visible()
    expect(dialog).to_be_hidden()

    trigger.click()
    expect(dialog).to_be_visible()
    expect(dialog_video).to_be_visible()
    assert dialog_video.evaluate("el => el.currentSrc.endsWith('assets/web/studio-bumper.mp4')")
    page.wait_for_function("""() => {
        const v = document.querySelector('#studio-bumper-dialog video');
        return v && !v.paused && !v.muted && v.error === null && v.readyState >= 2 && v.videoWidth > 0 && v.currentTime > 0;
    }""", timeout=5000)
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    expect(trigger).to_be_focused()
    assert dialog_video.evaluate("el => el.paused && el.currentTime === 0")

    trigger.click()
    expect(dialog).to_be_visible()
    page.wait_for_function("""() => {
        const v = document.querySelector('#studio-bumper-dialog video');
        return v && !v.paused && !v.muted && v.error === null && v.currentTime > 0;
    }""", timeout=5000)
    dialog.locator("[data-bumper-close]").click()
    expect(dialog).to_be_hidden()
    expect(trigger).to_be_focused()
    assert dialog_video.evaluate("el => el.paused && el.currentTime === 0")
    print("Studio bumper hero dialog and About embed OK")


def check_intro_splash(browser, serve, errors):
    def new_page(width, height):
        ctx = browser.new_context(
            viewport={"width": width, "height": height},
            reduced_motion="no-preference",
            service_workers="block",
        )
        page = ctx.new_page()
        page.route("**/*", serve)
        page.on("pageerror", lambda error: errors.append(str(error)))
        return ctx, page

    # 1. First visit: muted autoplay, sound toggle, natural end fade-out, no replay on reload.
    ctx, page = new_page(1440, 900)
    try:
        page.goto(ORIGIN)
        splash = page.locator("#studio-intro-splash")
        video = splash.locator("video")
        sound = splash.locator("[data-intro-sound]")
        expect(splash).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.wait_for_function("""() => {
            const v = document.querySelector('#studio-intro-splash video');
            return v && !v.paused && v.muted && v.error === null && v.readyState >= 2 && v.videoWidth > 0 && v.currentTime > 0;
        }""", timeout=5000)

        sound.click()
        expect(sound).to_have_attribute("aria-pressed", "true")
        assert video.evaluate("el => !el.muted")
        sound.click()
        expect(sound).to_have_attribute("aria-pressed", "false")
        assert video.evaluate("el => el.muted")

        page.evaluate("""() => {
            window.__introEnded = false;
            const v = document.querySelector('#studio-intro-splash video');
            if (v.ended) { window.__introEnded = true; return; }
            v.addEventListener('ended', () => { window.__introEnded = true; }, { once: true });
        }""")
        page.wait_for_function("() => window.__introEnded === true", timeout=12000)
        expect(splash).to_be_hidden(timeout=2000)
        assert page.evaluate("!document.documentElement.classList.contains('intro-pending')")
        assert page.evaluate("sessionStorage.getItem('sqfIntroPlayed') === '1'")
        expect(page.locator("h1.hero-title")).to_be_visible()

        page.reload()
        expect(splash).to_be_hidden()
        expect(page.locator("h1.hero-title")).to_be_visible()
    finally:
        ctx.close()

    # 2. Mobile 390px: splash layout and Skip button.
    ctx, page = new_page(390, 844)
    try:
        page.goto(ORIGIN)
        splash = page.locator("#studio-intro-splash")
        video = splash.locator("video")
        skip = splash.locator("[data-intro-skip]")
        expect(splash).to_be_visible()
        expect(skip).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.wait_for_function("""() => {
            const v = document.querySelector('#studio-intro-splash video');
            return v && !v.paused && v.muted && v.error === null && v.currentTime > 0;
        }""", timeout=5000)
        skip.click()
        expect(splash).to_be_hidden()
        assert video.evaluate("el => el.paused && el.currentTime === 0")
        assert page.evaluate("sessionStorage.getItem('sqfIntroPlayed') === '1'")
    finally:
        ctx.close()

    # 3. Deep link with fragment bypasses splash.
    ctx, page = new_page(1440, 900)
    try:
        page.goto(ORIGIN + "#apps")
        expect(page.locator("#studio-intro-splash")).to_be_hidden()
        expect(page.locator("#apps")).to_be_visible()
    finally:
        ctx.close()

    # 4. Autoplay blocked (e.g., iOS Low Power Mode) dismisses cleanly without trapping user.
    ctx, page = new_page(390, 844)
    try:
        page.add_init_script("""
            HTMLMediaElement.prototype.play = function () {
                return Promise.reject(new DOMException('Autoplay blocked', 'NotAllowedError'));
            };
        """)
        page.goto(ORIGIN)
        expect(page.locator("#studio-intro-splash")).to_be_hidden(timeout=3000)
        assert page.evaluate("!document.documentElement.classList.contains('intro-pending')")
        expect(page.locator("h1.hero-title")).to_be_visible()
    finally:
        ctx.close()

    print("Intro splash autoplay, sound toggle, fade-out, skip, hash bypass and blocked fallback OK")


def run():
    errors = []

    def serve(route):
        url = route.request.url
        if url.startswith(ORIGIN):
            path = (ROOT / (urlsplit(url).path.lstrip("/") or "index.html")).resolve()
            if path.is_relative_to(ROOT) and path.is_file():
                route.fulfill(path=path)
                return
        errors.append(url)
        route.abort()

    with sync_playwright() as engine:
        browser = engine.chromium.launch(channel="chrome")
        try:
            page = browser.new_page(reduced_motion="reduce", service_workers="block")
            page.route("**/*", serve)
            page.on("pageerror", lambda error: errors.append(str(error)))
            check_pages(page)
            check_navigation(page)
            check_signup(page)
            check_bumper(page)
            check_intro_splash(browser, serve, errors)
            assert not errors, errors
        finally:
            browser.close()


if __name__ == "__main__":
    run()
