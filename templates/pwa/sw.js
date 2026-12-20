{% load static %}/* Мягкие Лапки — Service Worker (офлайн-доступ и запуск PWA) */
const CACHE = 'myagkie-lapki-django-v9';
const APP_SHELL = [
  '{% url "shop:index" %}',
  '{% url "shop:products" %}',
  '{% url "shop:about" %}',
  '{% url "shop:delivery" %}',
  '{% url "shop:cart" %}',
  '{% url "shop:contacts" %}',
  '{% url "shop:favorites" %}',
  '{% url "shop:register" %}',
  '{% url "shop:login" %}',
  '{% url "shop:account" %}',
  '{% url "shop:manifest" %}',
  '{% static "css/style.css" %}?v=10',
  '{% static "css/pages.css" %}?v=10',
  '{% static "css/animations/animations.css" %}?v=10',
  '{% static "css/vendor/swiper.css" %}?v=10',
  '{% static "js/app.js" %}?v=10',
  '{% static "img/logo-icon.png" %}',
  '{% static "img/icons/icon-192.png" %}',
  '{% static "img/icons/icon-512.png" %}',
  '{% static "img/products/product-bear.jpg" %}',
  '{% static "img/products/product-cat.jpg" %}',
  '{% static "img/products/product-rabbit.jpg" %}',
  '{% static "img/products/product-mittens.jpg" %}',
  '{% static "img/products/product-fox.jpg" %}',
  '{% static "img/products/product-socks.jpg" %}',
  '{% static "img/products/product-hat.jpg" %}',
  '{% static "img/products/product-scarf.jpg" %}',
  '{% static "img/decor/yarn-skein-pink.jpg" %}',
  '{% static "img/decor/yarn-skein-mint.jpg" %}',
  '{% static "img/decor/knitting-needles.jpg" %}',
  '{% static "img/features/feature-handmade.jpg" %}',
  '{% static "img/features/feature-materials.jpg" %}',
  '{% static "img/features/feature-gift.jpg" %}',
  '{% static "img/features/feature-delivery.jpg" %}',
  '{% static "img/features/delivery-pickup.jpg" %}',
  '{% static "img/features/delivery-payment.jpg" %}',
  '{% static "img/features/delivery-guarantee.jpg" %}'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(APP_SHELL);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(function (res) {
      if (res && res.ok && (res.type === 'basic' || res.type === 'default')) {
        var clone = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, clone); });
      }
      return res;
    }).catch(function () {
      return caches.match(e.request).then(function (cached) {
        return cached || caches.match('{% url "shop:index" %}');
      });
    })
  );
});
