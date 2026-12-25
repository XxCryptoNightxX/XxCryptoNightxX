# GitHub Pages demos

The [Deploy portfolio demos](https://github.com/XxCryptoNightxX/XxCryptoNightxX/actions/workflows/deploy-demos.yml) workflow builds the eight demos and Storybook from the branches listed in [sources.json](sources.json) and publishes one GitHub Pages artifact. Source repositories can notify this profile to rebuild. All eight sources are pinned; publishing a newer source version requires updating its revision in sources.json. To release IGdm, update its full commit SHA in the optional `revision` field of sources.json. Use the same revision field for freeCodeCamp when releasing a new demo. Committing this file triggers deployment and gives Pages a new portfolio version; manually rerunning an unchanged portfolio commit can report success while continuing to serve an older artifact. The public `demo-build.json` records the actual source commits used in each build. Pinned revisions are fetched from the named source repository before sparse checkout and building.

Scheduler and Quote Generator use their Vite builds. LightBnB and Tweeter use their frontends with browser storage. Jungle Rails uses the seed catalog and images in a browser storefront. TinyApp's browser edition lives in the TinyApp repository's `demo/` folder. Backend services are outside the GitHub Pages build.

IGdm and freeCodeCamp use only their demo/index.html, demo/app.js and demo/style.css files. Sparse checkouts avoid downloading the full upstream projects, and these two demos require no package installation, external service, account or database. Their full application and optional live modes are separate from the portfolio.

For a local build, run `node demos/checkout-sources.mjs /path/to/sources /path/to/demo-build.json` with Node.js 26 and npm available, then run `node demos/build.mjs /path/to/output` with `DEMO_SOURCE_ROOT` set to the cloned source directory. The GitHub workflow adds the compiled Storybook and copies the recovered curriculum from the `gh-pages` archive.

The portfolio presentation lives in portfolio.css and portfolio.js, with project-specific themes and shared project navigation. hub.css and hub.js provide the searchable catalog. Jungle's browser storefront also has product search, sorting, cart quantities and storage warnings. These enhancements are applied during the portfolio build; source application data formats remain unchanged. Source revisions are pinned for all eight demos so a release reproduces the reviewed app versions. Mobile text fields use at least 16px type, controls have 44px minimum height, keyboard focus remains visible, and manual browser zoom is preserved.

## Mobile publishing check

Before uploading the Pages artifact, the deployment workflow runs the built site through Chromium at a 390 × 844 mobile viewport. It opens each of the eight demos from the catalog, checks rendered controls, horizontal overflow, loaded images, local asset failures and JavaScript/console errors, then follows project navigation back to the catalog. The site is served under a subpath to catch broken project-relative links.

The check uses disposable browser contexts with sample data. It does not sign in, contact live APIs, submit payments or modify accounts. Optional external images and font stylesheets are replaced with offline fixtures; this gate verifies the portfolio's local assets and browser entry/navigation, not external service health or every app feature. Reduced motion is enabled for a stable mobile smoke run.

After building `_site`, run locally:

```sh
cd demos/smoke
npm ci --ignore-scripts
npx --no-install playwright install chromium
npm test
```

The default site root is `../../_site` relative to `demos/smoke`; set `SMOKE_SITE_ROOT` to test another built artifact. Port 4173 must be free. Failed runs retain screenshots and traces in `demos/smoke/test-results/`. A failed check stops artifact upload and therefore blocks the dependent Pages deployment.
