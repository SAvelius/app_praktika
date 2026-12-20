from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError
from django.http import Http404
from django.shortcuts import redirect, render

from .catalog import FEATURED_IDS, PRODUCTS, PRODUCTS_BY_ID, PRODUCTS_BY_SLUG


def index(request):
    featured = [PRODUCTS_BY_ID[i] for i in FEATURED_IDS if i in PRODUCTS_BY_ID]
    return render(request, 'shop/index.html', {'featured': featured})


def catalog(request):
    return render(request, 'shop/products.html', {'products': PRODUCTS})


def product_detail(request, slug):
    product = PRODUCTS_BY_SLUG.get(slug)
    if product is None:
        raise Http404('Товар не найден')
    return render(request, 'shop/product_detail.html', {'product': product})


def favorites(request):
    return render(request, 'shop/favorites.html')


def about(request):
    return render(request, 'shop/about.html')


def delivery(request):
    return render(request, 'shop/delivery.html')


def cart(request):
    return render(request, 'shop/cart.html')


def contacts(request):
    return render(request, 'shop/contacts.html')


def register_view(request):
    if request.user.is_authenticated:
        return redirect('shop:account')
    error = None
    name = ''
    email = ''
    if request.method == 'POST':
        name = request.POST.get('name', '').strip()
        email = request.POST.get('email', '').strip().lower()
        password = request.POST.get('password', '')
        if not name or not email or not password:
            error = 'Заполните все поля.'
        else:
            try:
                validate_email(email)
            except ValidationError:
                error = 'Введите корректный e-mail.'
            else:
                if len(password) < 4:
                    error = 'Пароль должен быть не короче 4 символов.'
                elif (
                    User.objects.filter(username__iexact=email).exists()
                    or User.objects.filter(email__iexact=email).exists()
                ):
                    error = 'Пользователь с таким e-mail уже зарегистрирован. Войдите.'
                else:
                    try:
                        user = User.objects.create_user(
                            username=email,
                            email=email,
                            password=password,
                            first_name=name[:150],
                        )
                    except IntegrityError:
                        error = 'Пользователь с таким e-mail уже зарегистрирован. Войдите.'
                    else:
                        login(request, user)
                        return redirect('shop:account')
    return render(request, 'shop/register.html', {
        'error': error,
        'name': name,
        'email': email,
    })


def login_view(request):
    if request.user.is_authenticated:
        return redirect('shop:account')
    error = None
    email = ''
    if request.method == 'POST':
        email = request.POST.get('email', '').strip().lower()
        password = request.POST.get('password', '')
        if not email or not password:
            error = 'Введите e-mail и пароль.'
        else:
            user = authenticate(request, username=email, password=password)
            if user is None:
                candidate = User.objects.filter(email__iexact=email).exclude(username=email).first()
                if candidate is not None:
                    user = authenticate(request, username=candidate.username, password=password)
            if user is not None:
                login(request, user)
                return redirect('shop:account')
            error = 'Неверный e-mail или пароль.'
    return render(request, 'shop/login.html', {
        'error': error,
        'email': email,
    })


def logout_view(request):
    if request.method == 'POST':
        logout(request)
    return redirect('shop:index')


def account(request):
    return render(request, 'shop/account.html')


def manifest(request):
    return render(request, 'pwa/manifest.json', {}, content_type='application/manifest+json')


def service_worker(request):
    return render(request, 'pwa/sw.js', {}, content_type='application/javascript')
