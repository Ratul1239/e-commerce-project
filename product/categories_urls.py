from django.urls import path,include
from product import views
urlpatterns = [
    path('',views.categories,name='categoris_list')
]