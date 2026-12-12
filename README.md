# SideQuest Forge

[SideQuest Forge](https://sidequestforgestudio.com) is a family studio in Houston. This repository serves its static website through GitHub Pages. Publishing the main branch updates the public site. No package install or compilation is needed to serve it.

## Structure

- `index.html` introduces the five apps, workshop, team and newsletter. Preserve existing fragment IDs when moving content so saved links keep working.
- `platetag66.html` holds the full Free and Road Trip Pro comparison. Check it against the current listing before updating prices. The old subscription pricing in earlier documentation is obsolete.
- `help.html`, `terms.html` and `privacy.html` use the same header and footer. Update navigation and versioned stylesheet and script references on all five pages together.
- `styles.css` provides typography, layout, responsive art direction and reduced-motion behavior. The Route 66 illustration in `assets/web/drive.webp` places the car on the right to keep the headline readable. Gabarito is served from `assets/fonts`.
- `theme.js` handles the navigation menu and keyboard focus. Native fragment links handle scrolling and history. `form-handler.js` submits newsletter requests to Formspree.
- `lights/` and `kbzen/` are independent pages. Keep their routes, `CNAME`, `app-ads.txt` and existing redirects intact.

## Preview and checks

Serve this folder locally with `python3 -m http.server 8000 --bind 127.0.0.1`. Check the phone and desktop artwork crops and text contrast. The signup form on the preview uses the real endpoint. Use the offline test below for submissions.

Run from the repository root with Node, Python 3.10+, Python Playwright and Chrome installed.

```sh
node --check theme.js
node --check form-handler.js
python3 tests/check_site.py
git diff --check
```

The browser test serves local files through request interception and simulates Formspree responses. It checks responsive layouts, local navigation and App Store destinations without contacting external services. The older manual guide and report describe a previous layout with a theme switch and beta forms.

## Contact

[General inquiries](mailto:hello@sidequestforgestudio.com) · [Support](mailto:support@sidequestforgestudio.com)

© 2024 SideQuest Forge LLC. All rights reserved.
