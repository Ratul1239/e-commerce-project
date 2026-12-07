from django.urls import path
from product import views

urlpatterns = [
    path('', views.all_view_product.as_view(), name='product_list_create'),
    
    path('<int:id>/', views.product, name='product_detail'),
]