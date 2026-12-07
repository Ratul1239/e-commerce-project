from  django_filters.rest_framework import FilterSet
from django_filters import rest_framework as filters
from product.models import Product,Category

class ProductFilter(FilterSet):
    category = filters.ModelChoiceFilter(queryset=Category.objects.all())
    class Meta:
        model=Product
        fields={
            'price':['gt','lt']
        }