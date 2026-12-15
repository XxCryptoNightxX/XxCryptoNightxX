import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const sources = dirname(fileURLToPath(import.meta.url));
const workspace = resolve(process.env.DEMO_SOURCE_ROOT ?? resolve(sources, '../..'));
if (!process.argv[2]) throw new Error('Pass the path of the GitHub Pages checkout.');
const output = resolve(process.argv[2]);
const project = (...parts) => join(workspace, ...parts);
const page = (...parts) => join(output, ...parts);
const read = file => readFile(file, 'utf8');
async function write(file, content) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
}
const json = (file, data) => write(file, JSON.stringify(data, null, 2) + '\n');
const cleanHtml = html => html.replace(/\r+/g, '').replace(/[ \t]+$/gm, '');
const style = href => '<link rel="stylesheet" href="' + href + '">';
const script = src => '<script type="module" src="' + src + '"></script>';

function document(title, content, js, home = false) {
  const navigation = home ? '' : '<header><nav aria-label="Project links"><strong>' + title +
    '</strong><a href="../">All demos</a></nav></header>';
  const css = home ? './preview.css' : '../preview.css';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title +
    '</title>' + style(css) + (js ? script(js) : '') + '</head><body>' +
    navigation + '<main>' + content + '</main></body></html>\n';
}

const catalog = [
  ['scheduler', 'Interview Scheduler', 'Book and reschedule interviews.'],
  ['lightbnb', 'LightBnB', 'Find a stay, book it, or host a listing.'],
  ['jungle', 'Jungle Rails', 'Browse the catalog and place a demo order.'],
  ['tweeter', 'Tweeter', 'Write a post and see it in the timeline.'],
  ['tinyapp', 'TinyApp', 'Create short links and track visits in your browser.'],
  ['quote-generator', 'Quote Generator', 'Discover quotes and save your favorites.'],
  ['igdm', 'IGdm', 'Explore sample conversations and send local demo messages.'],
  ['freecodecamp', 'Web Studio', '38 JavaScript remixes plus 32 HTML and 32 CSS missions. Guess, remix, and see real page previews.'],
];
await write(page('.nojekyll'), '');
await cp(join(sources, 'preview.css'), page('preview.css'));
await cp(join(sources, 'hub.css'), page('hub.css'));
await cp(join(sources, 'hub.js'), page('hub.js'));
const categories = ['Planning', 'Travel', 'Shopping', 'Social', 'Tools', 'Inspiration', 'Social', 'Learning'];
const marks = ['↗', '⌂', '✳', '“', '↗', '❝', '↗', '</>'];
await write(page('index.html'), document('GL / Playground — Web development demos',
  '<nav class="hub-nav" aria-label="Portfolio"><a class="hub-brand" href="./">GL <span>/ Playground</span></a><a href="https://github.com/XxCryptoNightxX">GitHub ↗</a></nav>' +
  '<section class="hub-hero"><p class="eyebrow">GUILLAUME LANGELIER · WEB DEVELOPMENT</p><h1>Small ideas.<br><em>Working things.</em></h1><p>A collection of little apps to explore, make a mess in, and make your own.</p><div class="hero-details"><span>08 interactive projects</span><span>Saved on your device</span><span>No account needed</span></div></section>' +
  '<section aria-labelledby="projects-title"><div class="project-heading"><div><p class="eyebrow">THE COLLECTION</p><h2 id="projects-title">Find something to try.</h2></div><label class="hub-search">Search projects<input id="project-search" type="search" placeholder="Try travel, links, or learning"></label></div>' +
  '<div class="hub-filters" role="group" aria-label="Filter projects"><button aria-pressed="true" data-filter="all">All projects</button><button aria-pressed="false" data-filter="Tools">Tools & planning</button><button aria-pressed="false" data-filter="Social">Social</button><button aria-pressed="false" data-filter="Learning">Learning</button></div>' +
  '<p id="project-status" role="status"></p><div class="project-grid">' + catalog.map(([slug,title,description],index)=>
    '<article class="project-card" data-category="'+categories[index]+'"><a href="./'+slug+'/"><div class="project-art art-'+slug+'" aria-hidden="true"><span>'+marks[index].replace('<','&lt;').replace('>','&gt;')+'</span><small>0'+(index+1)+'</small></div><div class="project-copy"><span class="project-type">'+categories[index]+'</span><h3>'+title+' <span aria-hidden="true">↗</span></h3><p>'+description+'</p><span class="project-open">Explore demo <span aria-hidden="true">→</span></span></div></a></article>'
  ).join('')+'</div><p id="project-empty" hidden>No projects match. Try a different search or filter.</p></section>' +
  '<footer class="hub-footer"><strong>Built to be explored.</strong><p>Sample data. Real interactions. Everything you create here stays in this browser.</p><a href="./storybook/">Explore the component Storybook ↗</a></footer>', './hub.js', true).replace('</head>', '<link rel="stylesheet" href="./hub.css?v=20261215-1"></head>'));
await cp(project('react-scheduler-storybook', 'dist'), page('scheduler'), { recursive: true });
await cp(project('gary-app-preview', 'dist'), page('quote-generator'), { recursive: true });
for (const slug of ['igdm', 'freecodecamp']) {
  await mkdir(page(slug), { recursive: true });
  for (const asset of ['index.html', 'app.js', 'style.css', ...(slug === 'freecodecamp' ? ['curriculum.js', 'runner.html', 'web-lessons.js', 'web-runner.html'] : [])]) {
    await cp(project(slug, 'demo', asset), page(slug, asset));
  }
}
for (const slug of ['scheduler', 'quote-generator']) {
  const index = page(slug, 'index.html');
  const html = cleanHtml(await read(index));
  const attribute = slug === 'scheduler' ? 'data-sample-week' : 'data-sample-quotes';
  await write(index, html.replace('<div id="root">', '<div id="root" ' + attribute + '>'));
}

const relativeAssets = html => html.replace(/(href|src)="\/(?!\/)/g, '$1="./');
for (const [repo, slug, assets] of [
  ['tweeter', 'tweeter', ['styles/timeline.css', 'scripts/client.js']],
  ['lightbnb', 'lightbnb', ['styles/main.css', 'javascript/index.js', 'images']],
]) {
  for (const asset of assets) {
    const target = page(slug, asset);
    await mkdir(dirname(target), { recursive: true });
    const source = project(repo, 'public', asset);
    if (asset.endsWith('.js')) await write(target, (await read(source)).replace(/\r\n/g, '\n'));
    else await cp(source, target, { recursive: true });
  }
  await mkdir(page(slug, 'vendor'), { recursive: true });
  await cp(project(repo, 'node_modules', 'jquery', 'dist', 'jquery.min.js'), page(slug, 'vendor', 'jquery.js'));
  let html = relativeAssets(await read(project(repo, 'public', 'index.html')));
  if (slug === 'tweeter') {
    html = html.replace('<script defer src="./scripts/client.js">', '<script defer src="./demo.js"></script>\n  $&')
      .replace('<section id="example-posts"', '<section id="example-posts" data-show-on-load')
      .replace('<main', '<p class="wrap">Browser demo. Posts and your posting profile stay on this device. <a href="../">All demos</a></p>\n  <main');
  } else {
    html = html.replace('./javascript/network.js', './demo.js')
      .replace(/<section id="signup"[\s\S]*?<\/section>/, '')
      .replace(/\s*<button data-view="signup"[^>]*>[^<]*<\/button>/g, '')
      .replace(/<form data-action="\/users\/login">[\s\S]*?<\/form>/,
        '<form data-action="/users/login"><button class="primary">Continue as demo guest</button></form>')
      .replace(/>Sign in</g, '>Use demo guest<')
      .replace('Browse places to stay in Canada and book directly in this course demo.',
        'Browse Canadian stays and make sample reservations. Bookings and listings stay in this browser.')
      .replace('<div class="shell header-content">', '<div class="shell header-content"><a href="../">All demos</a>');
  }
  await write(page(slug, 'index.html'), cleanHtml(html));
  await cp(join(sources, slug + '.js'), page(slug, 'demo.js'));
}

const seed = (await read(project('lightbnb', 'db', 'seed.sql'))).split('CROSS JOIN (VALUES')[1].split(') AS listing')[0];
const fields = ['title', 'description', 'thumbnail_photo_url', 'cost_per_night', 'number_of_bedrooms',
  'number_of_bathrooms', 'parking_spaces', 'street', 'city', 'province', 'post_code'];
const listings = [...seed.matchAll(/\(([^()]+)\)/g)].map(([, row], id) => {
  const values = [...row.matchAll(/'((?:[^']|'')*)'|(\d+)/g)].map(([, str, num]) =>
    str === undefined ? Number(num) : str.replace(/''/g, "'").replace(/^\/images\//, './images/')
  );
  if (values.length !== fields.length) throw Error('Unexpected LightBnB seed columns');
  return { ...Object.fromEntries(fields.map((key, i) => [key, values[i]])), id: id + 1, average_rating: id < 3 ? 5 : null };
});
await json(page('lightbnb', 'listings.json'), listings);

const rows = (await read(project('jungle-rails', 'db', 'seeds.rb'))).split('].each do')[0];
const products = JSON.parse((rows + ']').replace(/,(\s*])/g, '$1')).map(
  ([category, name, description, image, price, quantity], index) => ({
    id: String(index + 1), category, name, description, image: './images/' + image, price, quantity,
  }),
);
await json(page('jungle', 'products.json'), products);
await mkdir(page('jungle', 'images'), { recursive: true });
for (const product of products) {
  const image = product.image.split('/').at(-1);
  await cp(project('jungle-rails', 'db', 'seed_assets', image), page('jungle', 'images', image));
}
await cp(project('tinyapp', 'demo'), page('tinyapp'), { recursive: true });
const jungle = '<h1>Jungle Rails</h1><p>Browse the storefront and try checkout. Orders are saved in this browser and no payment is taken.</p>' +
  '<div class="shop-controls"><label>Find something good<input id="product-search" type="search" placeholder="Search the collection"></label><label>Category <select id="category"><option value="">All categories</option></select></label><label>Sort by<select id="product-sort"><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name</option></select></label><a class="cart-jump" href="#cart-title">Your bag <span id="cart-count">0</span></a></div>' +
  '<p id="feedback" role="status"></p><p id="product-count" role="status"></p><div class="shop-layout"><div class="grid" id="products"></div><aside class="shopping-bag" aria-labelledby="cart-title"><h2 id="cart-title" tabindex="-1">Your bag</h2>' +
  '<ul id="cart"></ul><p class="bag-total">Total <strong id="total"></strong></p><button id="checkout" type="button" disabled>Place demo order →</button><p class="shop-note">Just exploring. No payment or delivery.</p></aside></div>' +
  '<section class="order-section"><h2>Your past finds</h2><ul id="orders"></ul></section>';
await write(page('jungle', 'index.html'), document('Jungle Rails', jungle, './demo.js'));
await cp(join(sources, 'jungle.js'), page('jungle', 'demo.js'));

// Shared presentation belongs to the portfolio release; source app behavior stays intact.
for (const slug of catalog.map(([slug]) => slug).filter(slug => slug !== 'igdm')) {
  const file = page(slug, 'index.html');
  let html = await read(file);
  html = html.replace(/<body([^>]*)>/, '<body$1 data-demo="' + slug + '">')
    .replace('</head>', '<link rel="stylesheet" href="../portfolio.css?v=20261215-1">' +
      (slug === 'jungle' ? '<link rel="stylesheet" href="./shop.css?v=20261215-1">' : '') +
      '<script type="module" src="../portfolio.js?v=20261215-1"></script></head>');
  await write(file, html);
}
await cp(join(sources, 'portfolio.css'), page('portfolio.css'));
await cp(join(sources, 'portfolio.js'), page('portfolio.js'));
await cp(join(sources, 'shop.css'), page('jungle', 'shop.css'));



