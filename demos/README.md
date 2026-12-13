# GitHub Pages demos

The [Deploy portfolio demos](https://github.com/XxCryptoNightxX/XxCryptoNightxX/actions/workflows/deploy-demos.yml) workflow builds the eight demos and Storybook from the branches listed in [sources.json](sources.json) and publishes one GitHub Pages artifact. The original six source repositories notify this profile when their published branches change. For IGdm and freeCodeCamp, run the deployment manually after updating the demo branches. Changes under this profile's demos folder also trigger deployment. The public `demo-build.json` records the source commits used in the deployment.

Scheduler and Quote Generator use their Vite builds. LightBnB and Tweeter use their frontends with browser storage. Jungle Rails uses the seed catalog and images in a browser storefront. TinyApp's browser edition lives in the TinyApp repository's `demo/` folder. Backend services are outside the GitHub Pages build.

IGdm and freeCodeCamp use only their demo/index.html, demo/app.js and demo/style.css files. Sparse checkouts avoid downloading the full upstream projects, and these two demos require no package installation, external service, account or database. Their full application and optional live modes are separate from the portfolio.

For a local build, run `node demos/checkout-sources.mjs /path/to/sources /path/to/demo-build.json` with Node.js 26 and npm available, then run `node demos/build.mjs /path/to/output` with `DEMO_SOURCE_ROOT` set to the cloned source directory. The GitHub workflow adds the compiled Storybook and copies the recovered curriculum from the `gh-pages` archive.
