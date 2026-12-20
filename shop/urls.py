from django.urls import path

from . import views

app_name = 'shop'

urlpatterns = [
    path('', views.index, name='index'),
    path('products/', views.catalog, name='products'),
    path('product/<slug:slug>/', views.product_detail, name='product'),
    path('favorites/', views.favorites, name='favorites'),
    path('about/', views.about, name='about'),
    path('delivery/', views.delivery, name='delivery'),
    path('cart/', views.cart, name='cart'),
    path('contacts/', views.contacts, name='contacts'),
    path('register/', views.register_view, name='register'),
    path('login/', views.login_view, name='login'),
    path('account/', views.account, name='account'),
    path('logout/', views.logout_view, name='logout'),
    path('manifest.json', views.manifest, name='manifest'),
    path('sw.js', views.service_worker, name='sw'),
]
