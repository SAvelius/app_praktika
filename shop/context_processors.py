from django.templatetags.static import static
from django.urls import reverse

from .catalog import PRODUCTS


def site_globals(request):
    """Общие данные для шаблонов и JS: каталог и адреса страниц."""
    catalog = {}
    for p in PRODUCTS:
        catalog[p['id']] = {
            'name': p['name'],
            'price': p['price'],
            'img': static(p['image']) if p.get('image') else '',
            'category': p['category'],
        }
    return {
        'catalog_data': catalog,
        'site_urls': {
            'index': reverse('shop:index'),
            'products': reverse('shop:products'),
            'favorites': reverse('shop:favorites'),
            'cart': reverse('shop:cart'),
            'login': reverse('shop:login'),
            'register': reverse('shop:register'),
            'account': reverse('shop:account'),
            'logout': reverse('shop:logout'),
        },
    }
