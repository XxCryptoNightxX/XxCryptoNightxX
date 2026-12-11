const storageKey = 'portfolio:jungle';
const state = JSON.parse(localStorage.getItem(storageKey) || '{"cart":{},"orders":[]}');
const response = await fetch('./products.json');
if (!response.ok) throw Error('The demo catalog could not load.');
const products = await response.json();
const byId = new Map(products.map(product => [product.id, product]));
const currency = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });
const money = cents => currency.format(cents / 100);
const q = selector => document.querySelector(selector);
const text = (tag, value) => Object.assign(document.createElement(tag), {textContent: value});
const save = () => localStorage.setItem(storageKey, JSON.stringify(state));
const feedback = message => { q('#feedback').textContent = message; };
const stock = product => product.quantity - state.orders.reduce((total, order) =>
  total + (order.items.find(item => item.id === product.id)?.quantity || 0), 0);
const action = (label, callback) => {
  const button = text('button', label);
  button.type = 'button';
  button.onclick = callback;
  return button;
};

function render() {
  const category = q('#category').value;
  q('#products').replaceChildren(...products.filter(product => !category || product.category === category).map(product => {
    const card = text('article', '');
    card.className = 'panel';
    const image = document.createElement('img');
    Object.assign(image, { src: product.image, alt: '', loading: 'lazy' });
    const add = action(stock(product) ? 'Add to cart' : 'Sold out', () => {
      state.cart[product.id] = (state.cart[product.id] || 0) + 1;
      save();
      render();
      feedback(product.name + ' added to cart.');
    });
    add.disabled = stock(product) <= (state.cart[product.id] || 0);
    card.append(image, text('h3', product.name), text('p', product.description),
      text('p', money(product.price) + ' · ' + stock(product) + ' available'), add);
    return card;
  }));

  let sum = 0;
  q('#cart').replaceChildren(...Object.entries(state.cart).map(([id, quantity]) => {
    const product = byId.get(id);
    sum += product.price * quantity;
    const item = text('li', product.name + ' × ' + quantity + ' · ' + money(product.price * quantity) + ' ');
    item.append(action('Remove one ' + product.name, () => {
      if (--state.cart[id] === 0) delete state.cart[id];
      save();
      render();
      feedback(product.name + ' removed from cart.');
    }));
    return item;
  }));
  q('#total').textContent = money(sum);
  q('#checkout').disabled = sum === 0;
  q('#orders').replaceChildren(...state.orders.map(order => text('li',
    'Order ' + order.id + ' · ' + order.items.map(item => byId.get(item.id).name + ' × ' + item.quantity).join(', ') + ' · ' + money(order.total)
  )));
}

q('#category').append(...[...new Set(products.map(product => product.category))].map(category => new Option(category)));
q('#category').onchange = render;
q('#checkout').onclick = () => {
  const items = Object.entries(state.cart).map(([id, quantity]) => ({ id, quantity }));
  if (!items.length || items.some(item => item.quantity > stock(byId.get(item.id)))) return;
  const id = crypto.randomUUID().slice(0, 8);
  const total = items.reduce((sum, item) => sum + item.quantity * byId.get(item.id).price, 0);
  state.orders.unshift({ id, total, items });
  state.cart = {};
  save();
  render();
  feedback('Demo order ' + id + ' placed.');
};
render();
