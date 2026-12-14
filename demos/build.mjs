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
  ['freecodecamp', 'Web Studio', '38 JavaScript remixes plus 12 HTML and 12 CSS missions. Guess, remix, and see real page previews.'],
];
await write(page('.nojekyll'), '');
await cp(join(sources, 'preview.css'), page('preview.css'));
await write(page('index.html'), document('Web development demos',
  '<h1>Web development demos</h1><p>Eight projects by Guillaume Langelier. Demo data stays in your browser.</p>' +
  '<div class="grid">' + catalog.map(([slug, title, description]) =>
    '<article class="panel"><h2><a href="./' + slug + '/">' + title + '</a></h2><p>' + description + '</p></article>'
  ).join('') + '</div>', null, true));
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
  '<div class="bar"><label>Category <select id="category"><option value="">All categories</option></select></label><a href="#cart-title">View cart</a></div>' +
  '<p id="feedback" role="status"></p><div class="grid" id="products"></div><section aria-labelledby="cart-title"><h2 id="cart-title">Your cart</h2>' +
  '<ul id="cart"></ul><p>Total <strong id="total"></strong></p><button id="checkout" type="button" disabled>Place demo order</button></section>' +
  '<section><h2>Order history</h2><ul id="orders"></ul></section>';
await write(page('jungle', 'index.html'), document('Jungle Rails', jungle, './demo.js'));
await cp(join(sources, 'jungle.js'), page('jungle', 'demo.js'));



