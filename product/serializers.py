from rest_framework import serializers
from decimal import Decimal
from product.models import Product,Review
# class ProductSerializer(serializers.Serializer):
#     id=serializers.IntegerField()
#     name=serializers.CharField()
#     unit_price=serializers.DecimalField(max_digits=10, decimal_places=2,source='price')
#     price_with_tax = serializers.SerializerMethodField(method_name='calculate_tax')
#     description=serializers.CharField()
#     def calculate_tax(self,Product):
#         return round(Product.price*Decimal(1.1),2)
class ProductSerializer(serializers.ModelSerializer):
    class Meta():
        model=Product
        fields = ['id', 'name', 'price','stock','category']


from rest_framework import serializers
from .models import Review

class ReviewSerializer(serializers.ModelSerializer):  
    class Meta:
        model = Review
        fields = ['id', 'name', 'description', 'date'] 
