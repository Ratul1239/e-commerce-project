from django.urls import path, include
from rest_framework_nested import routers
from product.views import productViewset, ReviewViewset

# ১. প্যারেন্ট রাউটার সেটআপ
router = routers.DefaultRouter()
# 'products' নামে রেজিস্টার করা হলো
router.register('products', productViewset, basename='products')

# ২. নেস্টেড রাউটার সেটআপ
# এখানেও প্রথম আর্গুমেন্টের পর 'products' ব্যবহার করতে হবে
product_router = routers.NestedDefaultRouter(router, 'products', lookup='product')
product_router.register('reviews', ReviewViewset, basename='product-reviews')

# ৩. URL patterns
urlpatterns = [
    path('', include(router.urls)),
    path('', include(product_router.urls)),
]