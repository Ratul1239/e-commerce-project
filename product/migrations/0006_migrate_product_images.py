import django.db.models.deletion
from django.db import migrations, models
from product.validators import validate_file_size


def copy_product_images(apps, schema_editor):
    Product = apps.get_model('product', 'Product')
    ProductImage = apps.get_model('product', 'ProductImage')
    database = schema_editor.connection.alias

    for product in Product.objects.using(database).exclude(image='').iterator():
        ProductImage.objects.using(database).create(
            product_id=product.pk,
            image=product.image,
        )


class Migration(migrations.Migration):

    dependencies = [
        ('product', '0005_preserve_legacy_review_fields'),
    ]

    operations = [
        migrations.AlterModelOptions(
            name='product',
            options={'ordering': ['-id']},
        ),
        migrations.CreateModel(
            name='ProductImage',
            fields=[
                ('id', models.BigAutoField(
                    auto_created=True,
                    primary_key=True,
                    serialize=False,
                    verbose_name='ID',
                )),
                ('image', models.ImageField(
                    upload_to='products/images/',
                    validators=[validate_file_size],
                )),
                ('product', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='images',
                    to='product.product',
                )),
            ],
        ),
        migrations.RunPython(
            copy_product_images,
            migrations.RunPython.noop,
        ),
        migrations.RemoveField(
            model_name='product',
            name='image',
        ),
        migrations.AlterField(
            model_name='review',
            name='author_name',
            field=models.CharField(blank=True, max_length=255),
        ),
    ]