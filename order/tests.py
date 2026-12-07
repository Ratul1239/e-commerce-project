from decimal import Decimal
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from order.models import Cart, CartItem, Order
from order.serializers import AddCartItemSerializer
from order.services import OrderService
from product.models import Category, Product


class CartOwnershipTests(APITestCase):
	def setUp(self):
		user_model = get_user_model()
		self.owner = user_model.objects.create_user(
			email='owner@example.com', password='test-password')
		self.other_user = user_model.objects.create_user(
			email='other@example.com', password='test-password')
		category = Category.objects.create(name='Test category')
		self.product = Product.objects.create(
			name='Test product',
			description='Test product',
			price='10.00',
			stock=10,
			category=category,
		)
		self.cart = Cart.objects.create(user=self.owner)

	def test_user_cannot_list_another_users_cart_items(self):
		CartItem.objects.create(
			cart=self.cart, product=self.product, quantity=1)
		self.client.force_authenticate(user=self.other_user)

		response = self.client.get(
			f'/api/v1/carts/{self.cart.pk}/items/')

		self.assertEqual(response.status_code, 200)
		self.assertEqual(response.data, [])

	def test_user_cannot_add_item_to_another_users_cart(self):
		self.client.force_authenticate(user=self.other_user)

		response = self.client.post(
			f'/api/v1/carts/{self.cart.pk}/items/',
			{'product_id': self.product.pk, 'quantity': 1},
			format='json',
		)

		self.assertEqual(response.status_code, 404)
		self.assertFalse(CartItem.objects.filter(cart=self.cart).exists())

	def test_order_service_rejects_another_users_cart(self):
		CartItem.objects.create(
			cart=self.cart, product=self.product, quantity=1)

		with self.assertRaises(Cart.DoesNotExist):
			OrderService.create_order(
				user_id=self.other_user.pk, cart_id=self.cart.pk)

		self.assertTrue(Cart.objects.filter(pk=self.cart.pk).exists())
		self.assertFalse(Order.objects.exists())

	def test_adding_existing_item_returns_updated_instance(self):
		cart_item = CartItem.objects.create(
			cart=self.cart, product=self.product, quantity=2)
		serializer = AddCartItemSerializer(
			data={'product_id': self.product.pk, 'quantity': 3},
			context={'cart_id': self.cart.pk},
		)
		self.assertTrue(serializer.is_valid(), serializer.errors)

		saved_item = serializer.save()

		self.assertEqual(saved_item.pk, cart_item.pk)
		self.assertEqual(saved_item.quantity, 5)

	def test_guest_can_place_order_without_an_account(self):
		response = self.client.post(
			'/api/v1/orders/',
			{
				'guest_name': 'Guest Customer',
				'guest_email': 'guest@example.com',
				'guest_phone': '+15551234567',
				'shipping_address': '15 Market Street',
				'items': [{'product_id': self.product.pk, 'quantity': 2}],
			},
			format='json',
		)

		self.assertEqual(response.status_code, 201, response.data)
		order = Order.objects.get(pk=response.data['id'])
		self.assertIsNone(order.user)
		self.assertEqual(order.guest_name, 'Guest Customer')
		self.assertEqual(order.guest_email, 'guest@example.com')
		self.assertEqual(order.guest_phone, '+15551234567')
		self.assertEqual(order.shipping_address, '15 Market Street')
		self.assertEqual(order.total_price, Decimal('20.00'))
		self.assertEqual(order.items.count(), 1)
