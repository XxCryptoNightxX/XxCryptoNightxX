# GitHub Pages demos

Push to a published branch listed in [sources.json](sources.json) to rebuild the six demos and Storybook. The source repository sends a notification and [Deploy portfolio demos](https://github.com/XxCryptoNightxX/XxCryptoNightxX/actions/workflows/deploy-demos.yml) builds the latest revision of each branch and publishes one GitHub Pages artifact. You can also run the deployment manually from that workflow, or choose a build-only run. The public `demo-build.json` records the source commits used in the deployment.

Scheduler and Quote Generator use their Vite builds. LightBnB and Tweeter use their frontends with browser storage. Jungle Rails uses the seed catalog and images in a browser storefront. TinyApp's browser edition lives in the TinyApp repository's `demo/` folder. Backend services are outside the GitHub Pages build.

For a local build, run `node demos/checkout-sources.mjs /path/to/sources /path/to/demo-build.json` with Node.js 26 and npm available, then run `node demos/build.mjs /path/to/output` with `DEMO_SOURCE_ROOT` set to the cloned source directory. The GitHub workflow adds the compiled Storybook and copies the recovered curriculum from the `gh-pages` archive.
