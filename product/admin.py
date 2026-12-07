from django.contrib import admin
from django.utils.html import format_html
from product.models import Product, ProductImage, Category, Review


class ProductImageInline(admin.TabularInline):
	model = ProductImage
	extra = 1
	fields = ('image', 'preview')
	readonly_fields = ('preview',)

	@admin.display(description='Current image')
	def preview(self, obj):
		if obj.pk and obj.image:
			return format_html(
				'<img src="{}" style="height: 72px; width: 72px; object-fit: cover;" />',
				obj.image.url,
			)
		return 'Upload an image'


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
	inlines = [ProductImageInline]
	list_display = ('name', 'category', 'price', 'stock')
	list_filter = ('category',)
	search_fields = ('name', 'description')


admin.site.register(Category)
admin.site.register(Review)