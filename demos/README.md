# GitHub Pages demos

The public demo site is built from the sibling project checkouts on the NUC. Scheduler and Quote Generator use their Vite production builds. LightBnB and Tweeter use their original frontends with browser storage in place of the server. Jungle Rails uses the original seed catalog and images in a browser storefront. TinyApp creates short links that resolve in the browser that created them. No demo takes payments or requires a real account.

1. Install dependencies in `react-scheduler-storybook`, `gary-app-preview`, `lightbnb`, and `tweeter` with `npm ci` if needed.
2. Run `npm run build` in `react-scheduler-storybook` and `gary-app-preview`.
3. Run `node demos/build.mjs ../github-demos-site` from the profile repository. The sibling `github-demos-site` checkout holds the generated `gh-pages` branch.
4. Review the output and commit the generated files on `gh-pages`. GitHub Pages publishes that branch from its root.
