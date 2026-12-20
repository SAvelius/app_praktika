/* Мягкие Лапки — клиентский интерактив + Swiper (сборка через Node/esbuild) */
import Swiper from 'swiper';
import { Navigation, Pagination, Autoplay, Keyboard } from 'swiper/modules';

document.addEventListener('DOMContentLoaded', function () {

  /* Убираем устаревший ключ старой localStorage-авторизации */
  try { localStorage.removeItem('ml_account'); } catch (e) {}

  /* --- Данные из Django (json_script) --- */
  function readJsonScript(id, fallback) {
    var el = document.getElementById(id);
    if (!el) return fallback;
    try { return JSON.parse(el.textContent); }
    catch (e) { return fallback; }
  }

  var PRODUCTS = readJsonScript('catalog-data', {});
  var URLS = readJsonScript('site-urls', {
    index: '/',
    products: '/products/',
    favorites: '/favorites/',
    cart: '/cart/',
    login: '/login/',
    register: '/register/',
    account: '/account/'
  });

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtPrice(n) {
    var num = Number(n) || 0;
    return num.toLocaleString('ru-RU') + ' ₽';
  }

  /* --- Боковое меню --- */
  var burger = document.querySelector('.burger');
  var sideMenu = document.getElementById('side-menu');
  var sideOverlay = document.getElementById('side-overlay');
  var sideClose = document.querySelector('.side-close');

  function setSideMenu(open) {
    if (!sideMenu) return;
    sideMenu.classList.toggle('open', open);
    sideMenu.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (sideOverlay) sideOverlay.classList.toggle('show', open);
    if (burger) burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('menu-open', open);
    if (open && sideClose) sideClose.focus();
    if (!open && burger) burger.focus();
  }

  if (burger && sideMenu) {
    burger.addEventListener('click', function () { setSideMenu(true); });
    if (sideClose) sideClose.addEventListener('click', function () { setSideMenu(false); });
    if (sideOverlay) sideOverlay.addEventListener('click', function () { setSideMenu(false); });
    sideMenu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setSideMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sideMenu.classList.contains('open')) setSideMenu(false);
    });
  }

  /* --- Swiper: слайдер «Хит-товары» на главной --- */
  var heroSwiper = document.querySelector('.hero-swiper');
  if (heroSwiper) {
    new Swiper(heroSwiper, {
      modules: [Navigation, Pagination, Autoplay, Keyboard],
      slidesPerView: 1.15,
      spaceBetween: 16,
      loop: false,
      rewind: true,
      grabCursor: true,
      keyboard: { enabled: true },
      autoplay: { delay: 3500, disableOnInteraction: false },
      pagination: { el: '.hero-swiper .swiper-pagination', clickable: true },
      navigation: {
        nextEl: '.hero-swiper .swiper-button-next',
        prevEl: '.hero-swiper .swiper-button-prev'
      },
      breakpoints: {
        640: { slidesPerView: 2 },
        960: { slidesPerView: 3 }
      }
    });
  }

  /* --- Хранилище --- */
  var cartKey = 'ml_cart_v2';
  var favKey = 'ml_fav_v2';

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; }
    catch (e) { return []; }
  }
  function write(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

  function productById(id) { return PRODUCTS[id] || null; }

  /* --- Счётчики --- */
  function renderCartBadge() {
    var items = read(cartKey);
    var total = items.reduce(function (s, i) { return s + (i.qty || 1); }, 0);
    document.querySelectorAll('.cart-count').forEach(function (el) { el.textContent = total; });
  }
  function renderFavBadge() {
    var items = read(favKey);
    document.querySelectorAll('.fav-count').forEach(function (el) { el.textContent = items.length; });
  }

  /* --- Добавление в корзину --- */
  function addToCart(id, qty, fallbackName, fallbackPrice) {
    var p = productById(id);
    var amount = Math.max(1, Number(qty) || 1);
    var items = read(cartKey);
    var found = items.find(function (i) { return i.id === id; });
    if (found) found.qty += amount;
    else items.push({
      id: id,
      name: p ? p.name : (fallbackName || id),
      price: p ? p.price : (fallbackPrice || 0),
      img: p ? p.img : '',
      qty: amount
    });
    write(cartKey, items);
    renderCartBadge();
    showToast('Добавлено в корзину');
  }

  /* --- Кнопки «В корзину» --- */
  document.querySelectorAll('[data-add-cart]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.dataset.addCart;
      var qty = 1;
      var qtyBox = btn.closest('.pd-actions') && btn.closest('.pd-actions').querySelector('#pd-qty');
      if (qtyBox) qty = parseInt(qtyBox.textContent, 10) || 1;
      addToCart(id, qty, btn.dataset.name, btn.dataset.price);
    });
  });

  /* --- Счётчик количества на странице товара --- */
  var pdQty = document.getElementById('pd-qty');
  if (pdQty) {
    var qtyWrap = pdQty.closest('.qty');
    if (qtyWrap) {
      qtyWrap.querySelectorAll('[data-inc], [data-dec]').forEach(function (b) {
        b.addEventListener('click', function () {
          var cur = parseInt(pdQty.textContent, 10) || 1;
          cur += b.hasAttribute('data-inc') ? 1 : -1;
          pdQty.textContent = Math.max(1, cur);
        });
      });
    }
  }

  /* --- Кнопки «В избранное» (храним полные данные товара) --- */
  document.querySelectorAll('[data-fav]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.dataset.fav;
      var items = read(favKey);
      var idx = items.findIndex(function (i) { return i.id === id; });
      if (idx > -1) {
        items.splice(idx, 1);
        showToast('Убрано из избранного');
      } else {
        var p = productById(id);
        if (p) items.push({ id: id, name: p.name, price: p.price, img: p.img, category: p.category });
        else items.push({ id: id, name: btn.dataset.name || id, price: btn.dataset.price || 0, img: btn.dataset.img || '', category: '' });
        showToast('Добавлено в избранное');
      }
      write(favKey, items);
      renderFavBadge();
      updateFavButtons();
    });
  });

  /* --- Подсветка активных кнопок избранного --- */
  function updateFavButtons() {
    var fav = read(favKey);
    document.querySelectorAll('[data-fav]').forEach(function (btn) {
      var id = btn.dataset.fav;
      var on = fav.some(function (i) { return i.id === id; });
      btn.classList.toggle('in-fav', on);
    });
  }

  /* --- Фильтры каталога --- */
  var filterBtns = document.querySelectorAll('.fbtn');
  var cards = document.querySelectorAll('.products-grid .product-card');
  if (filterBtns.length) {
    filterBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        filterBtns.forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        var cat = b.dataset.filter;
        cards.forEach(function (c) {
          c.style.display = (cat === 'all' || c.dataset.category === cat) ? '' : 'none';
        });
      });
    });
  }

  /* --- Корзина (cart) --- */
  var cartBody = document.getElementById('cart-body');
  if (cartBody) renderCart();

  function renderCart() {
    var items = read(cartKey);
    var body = document.getElementById('cart-body');
    var totalEl = document.getElementById('cart-total');
    var emptyEl = document.getElementById('cart-empty');
    if (!items.length) {
      body.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:30px;">Корзина пуста — добавьте что-нибудь мягкое!</td></tr>';
      if (totalEl) totalEl.textContent = '0 ₽';
      if (emptyEl) emptyEl.style.display = 'block';
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';
    var total = 0;
    var rows = items.map(function (i) {
      var sum = Number(i.price) * i.qty;
      total += sum;
      var imgHtml = i.img
        ? '<img src="' + esc(i.img) + '" alt="' + esc(i.name) + '" style="width:56px;height:56px;border-radius:50%;object-fit:cover;">'
        : '<div class="mini-knit"></div>';
      return '<tr>' +
        '<td>' + imgHtml + '</td>' +
        '<td>' + esc(i.name) + '</td>' +
        '<td><button class="fbtn sm" data-dec="' + esc(i.id) + '">−</button> ' +
        '<b>' + i.qty + '</b> <button class="fbtn sm" data-inc="' + esc(i.id) + '">+</button></td>' +
        '<td>' + fmtPrice(sum) + '</td>' +
        '</tr>';
    }).join('');
    body.innerHTML = rows;
    if (totalEl) totalEl.textContent = fmtPrice(total);
    bindQty();
  }

  function bindQty() {
    document.querySelectorAll('[data-inc]').forEach(function (b) {
      if (b.closest('.qty') && !b.closest('.cart-table')) return;
      b.addEventListener('click', function () {
        var items = read(cartKey);
        var it = items.find(function (x) { return x.id === b.dataset.inc; });
        if (it) { it.qty += 1; write(cartKey, items); renderCart(); renderCartBadge(); }
      });
    });
    document.querySelectorAll('[data-dec]').forEach(function (b) {
      if (b.closest('.qty') && !b.closest('.cart-table')) return;
      b.addEventListener('click', function () {
        var items = read(cartKey);
        var it = items.find(function (x) { return x.id === b.dataset.dec; });
        if (it) {
          it.qty -= 1;
          if (it.qty <= 0) items = items.filter(function (x) { return x.id !== it.id; });
          write(cartKey, items); renderCart(); renderCartBadge();
        }
      });
    });
  }

  /* --- Страница «Любимое» --- */
  var favGrid = document.getElementById('fav-grid');
  if (favGrid) renderFavorites();

  function renderFavorites() {
    var items = read(favKey);
    var emptyEl = document.getElementById('fav-empty');
    if (!items.length) {
      favGrid.innerHTML = '';
      if (emptyEl) emptyEl.style.display = 'block';
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';
    favGrid.innerHTML = items.map(function (i) {
      var imgHtml = i.img
        ? '<img src="' + esc(i.img) + '" alt="' + esc(i.name) + '">'
        : '<div class="knit"></div>';
      return '<div class="product-card knit-card" data-category="' + esc(i.category || '') + '">' +
        '<button class="fav-remove" data-fav-remove="' + esc(i.id) + '" title="Убрать из любимого" aria-label="Убрать из любимого">×</button>' +
        '<div class="thumb">' + imgHtml + '</div>' +
        '<div class="product-info">' +
          '<h3>' + esc(i.name) + '</h3>' +
          '<div class="row frows">' +
            '<span class="price">' + fmtPrice(i.price) + '</span>' +
            '<button class="btn sm" data-add-cart="' + esc(i.id) + '" data-name="' + esc(i.name) + '" data-price="' + esc(i.price) + '">В корзину</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');
    document.querySelectorAll('#fav-grid [data-add-cart]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        addToCart(btn.dataset.addCart, 1, btn.dataset.name, btn.dataset.price);
      });
    });
    document.querySelectorAll('[data-fav-remove]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.dataset.favRemove;
        var fav = read(favKey);
        fav = fav.filter(function (x) { return x.id !== id; });
        write(favKey, fav);
        renderFavBadge();
        updateFavButtons();
        renderFavorites();
        showToast('Убрано из любимого');
      });
    });
  }

  /* --- Форма контактов --- */
  var contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = document.getElementById('contact-ok');
      if (ok) ok.style.display = 'block';
      contactForm.reset();
    });
  }

  /* --- Аккаунт: история покупок (localStorage) --- */
  var ordersKey = 'ml_orders';

  function getOrders() {
    try { return JSON.parse(localStorage.getItem(ordersKey)) || []; }
    catch (e) { return []; }
  }

  function renderAccount() {
    var list = document.getElementById('orders-list');
    if (!list) return;
    var orders = getOrders();
    var sum = orders.reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
    var itemsCount = orders.reduce(function (s, o) {
      return s + (o.items ? o.items.reduce(function (x, it) { return x + (it.qty || 1); }, 0) : 0);
    }, 0);
    var statOrders = document.getElementById('stat-orders');
    var statSum = document.getElementById('stat-sum');
    var statItems = document.getElementById('stat-items');
    if (statOrders) statOrders.textContent = orders.length;
    if (statSum) statSum.textContent = fmtPrice(sum);
    if (statItems) statItems.textContent = itemsCount;

    var empty = document.getElementById('orders-empty');
    if (!orders.length) {
      if (empty) empty.style.display = 'block';
      list.innerHTML = '';
      return;
    }
    if (empty) empty.style.display = 'none';
    list.innerHTML = orders.map(function (o) {
      var itemsHtml = o.items ? o.items.map(function (it) {
        return '<div style="padding:2px 0;">' + esc(it.name) + ' × ' + it.qty + '</div>';
      }).join('') : '';
      return '<div class="order-card">' +
        '<div class="order-top"><b>Заказ ' + esc(o.id) + '</b><span style="opacity:.7;">' + esc(o.date) + '</span></div>' +
        '<div class="order-items">' + itemsHtml + '</div>' +
        '<div class="order-total">Итого: ' + fmtPrice(o.total) + '</div>' +
        '</div>';
    }).join('');
  }

  /* Регистрация, вход и выход обрабатываются Django */

  /* Оформление заказа → записываем в историю покупок (аккаунта) */
  var orderForm = document.getElementById('order-form');
  if (orderForm) {
    orderForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var box = document.getElementById('order-result');
      var items = read(cartKey);
      var loggedIn = document.body.getAttribute('data-authenticated') === '1';
      var total = items.reduce(function (s, i) { return s + Number(i.price) * (i.qty || 1); }, 0);
      if (loggedIn && items.length) {
        var orders = getOrders();
        orders.push({ id: 'o' + Date.now(), date: new Date().toLocaleDateString('ru-RU'), total: total, items: items });
        localStorage.setItem(ordersKey, JSON.stringify(orders));
      }
      write(cartKey, []);
      renderCartBadge();
      if (box) { box.style.display = 'block'; box.scrollIntoView({ behavior: 'smooth' }); }
      orderForm.style.display = 'none';
    });
  }

  /* --- Тосты --- */
  function showToast(msg) {
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('show'); });
    setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { el.remove(); }, 350);
    }, 1800);
  }

  renderCartBadge();
  renderFavBadge();
  updateFavButtons();
  renderAccount();
});
