const storageKey = 'portfolio:jungle';
let state = { cart: {}, orders: [] };
let storageWarning = '';
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
  if (saved && saved.cart && Array.isArray(saved.orders)) state = saved;
} catch { storageWarning = 'Saved shopping data could not be read. You can still explore.'; }
const response = await fetch('./products.json');
if (!response.ok) throw Error('The demo catalog could not load.');
const products = await response.json();
const byId = new Map(products.map(product => [product.id, product]));
const currency = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });
const money = cents => currency.format(cents / 100);
const q = selector => document.querySelector(selector);
const text = (tag, value) => Object.assign(document.createElement(tag), {textContent: value});
const save = () => {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { storageWarning = 'Browser storage is unavailable. Changes will last for this visit.'; }
};
const feedback = message => { q('#feedback').textContent = message; };
const stock = product => product.quantity - state.orders.reduce((total, order) =>
  total + (order.items.find(item => item.id === product.id)?.quantity || 0), 0);
const action = (label, callback) => {
  const button = text('button', label);
  button.type = 'button';
  button.onclick = callback;
  return button;
};
const focusQuantity = label => {
  const buttons = [...q('#cart').querySelectorAll('button')];
  (buttons.find(button => button.getAttribute('aria-label') === label && !button.disabled) ||
    buttons[0] || q('#cart-title')).focus();
};

function render() {
  const category = q('#category').value;
  const query = q('#product-search').value.trim().toLocaleLowerCase();
  const sort = q('#product-sort').value;
  const visible = products.filter(product => (!category || product.category === category) &&
    (product.name + ' ' + product.description).toLocaleLowerCase().includes(query));
  visible.sort((a,b) => sort === 'low' ? a.price-b.price : sort === 'high' ? b.price-a.price : sort === 'name' ? a.name.localeCompare(b.name) : 0);
  q('#product-count').textContent = visible.length + (visible.length === 1 ? ' find' : ' finds') + (visible.length ? ' in the collection' : ' · Try a different search or category.');
  q('#products').replaceChildren(...visible.map(product => {
    const card = text('article', '');
    card.className = 'panel';
    const image = document.createElement('img');
    Object.assign(image, { src: product.image, alt: '', loading: 'lazy' });
    const add = action(stock(product) ? 'Add to cart' : 'Sold out', () => {
      state.cart[product.id] = (state.cart[product.id] || 0) + 1;
      save();
      render();
      feedback(storageWarning || product.name + ' added to your bag.');
    });
    add.disabled = stock(product) <= (state.cart[product.id] || 0);
    card.append(image, text('h3', product.name), text('p', product.description),
      text('p', money(product.price) + ' · ' + stock(product) + ' available'), add);
    return card;
  }));

  let sum = 0;
  q('#cart').replaceChildren(...Object.entries(state.cart).map(([id, quantity]) => {
    const product = byId.get(id);
    if (!product || !Number.isSafeInteger(quantity) || quantity <= 0) { delete state.cart[id]; return null; }
    sum += product.price * quantity;
    const item = text('li', product.name + ' · ' + money(product.price * quantity));
    const controls = text('div',''); controls.className = 'quantity-controls';
    const minus = action('−', () => {
      if (--state.cart[id] === 0) delete state.cart[id];
      save();
      render();
      feedback(storageWarning || product.name + ' quantity updated.');
      focusQuantity('Remove one ' + product.name);
    });
    minus.setAttribute('aria-label','Remove one ' + product.name);
    const plus = action('+', () => {
      if (state.cart[id] >= stock(product)) return;
      state.cart[id]++; save(); render(); feedback(storageWarning || product.name + ' quantity updated.');
      focusQuantity('Add one ' + product.name);
    });
    plus.setAttribute('aria-label','Add one ' + product.name);
    plus.disabled = quantity >= stock(product);
    controls.append(minus,text('span', String(quantity)),plus); item.append(controls);
    return item;
  }).filter(Boolean));
  q('#cart-count').textContent = Object.values(state.cart).reduce((total, quantity) => total + quantity,0);
  if (!Object.keys(state.cart).length) q('#cart').append(text('li','Your bag is waiting for a little something.'));
  q('#total').textContent = money(sum);
  q('#checkout').disabled = sum === 0;
  q('#orders').replaceChildren(...state.orders.map(order => text('li',
    'Order ' + order.id + ' · ' + order.items.map(item => (byId.get(item.id)?.name || 'Item') + ' × ' + item.quantity).join(', ') + ' · ' + money(order.total)
  )));
  if (!state.orders.length) q('#orders').append(text('li','Your demo orders will appear here.'));
}

q('#category').append(...[...new Set(products.map(product => product.category))].map(category => new Option(category)));
q('#category').onchange = render;
q('#product-search').oninput = render;
q('#product-sort').onchange = render;
q('#checkout').onclick = () => {
  const items = Object.entries(state.cart).map(([id, quantity]) => ({ id, quantity }));
  if (!items.length || items.some(item => item.quantity > stock(byId.get(item.id)))) return;
  const id = crypto.randomUUID().slice(0, 8);
  const total = items.reduce((sum, item) => sum + item.quantity * byId.get(item.id).price, 0);
  state.orders.unshift({ id, total, items });
  state.cart = {};
  save();
  render();
  feedback(storageWarning || 'Demo order ' + id + ' placed. Nothing was charged.');
};
render();
if (storageWarning) feedback(storageWarning);
