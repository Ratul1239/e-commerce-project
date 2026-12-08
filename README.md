E-Commerce REST API

A versioned RESTful backend for an e-commerce platform, built with Django and Django REST Framework (DRF). It provides JWT authentication, user management, products, and orders, with interactive Swagger documentation.

Live API (Swagger UI): https://e-commerce-project-omega-lyart.vercel.app/
Frontend demo: https://frontend-ratul-9358.vercel.app

Features
Versioned API under /api/v1/
JWT authentication with SimpleJWT and Djoser (register, login, refresh, verify)
Modular Django apps: users, product, order
Filtering support with django-filter
Interactive API docs with drf-spectacular (Swagger UI), plus legacy drf-yasg docs at /swagger/ and /redoc/
CORS configured for a separate frontend
Environment-based configuration (secret key, debug, database, allowed hosts)
Sample data via Django fixtures
Tech Stack

Python, Django, Django REST Framework, SimpleJWT, Djoser, django-filter, drf-spectacular, drf-yasg, WhiteNoise, PostgreSQL (via DATABASE_URL) / SQLite for local development, Vercel

API Overview
Area	Example endpoints
Auth (JWT)	POST /api/v1/auth/jwt/create/, /jwt/refresh/, /jwt/verify/
Users	/api/v1/auth/users/ (authentication required)
Products	/api/v1/products/
Orders	under /api/v1/ (see Swagger UI)

Full, interactive documentation is available at the root URL (Swagger UI).

Authenticating requests

Send the access token in the Authorization header using the JWT prefix:

Authorization: JWT <your_access_token>

In Swagger UI, click Authorize and enter JWT <your_access_token>.

Getting Started (local)
bash
# 1. Clone the repository
git clone https://github.com/Ratul1239/e-commerce-project.git
cd e-commerce-project

# 2. Create and activate a virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Apply migrations
python manage.py migrate

# 5. Run the server
python manage.py runserver

Open http://127.0.0.1:8000/ to see the Swagger UI.

Environment Variables
Variable	Purpose
DJANGO_SECRET_KEY	Django secret key (set a permanent value in production)
DJANGO_DEBUG	true for local development, otherwise false (default)
DJANGO_ALLOWED_HOSTS	Comma-separated extra allowed hosts
DATABASE_URL	Database connection string; falls back to SQLite if not set

Never commit real secrets or database dumps to the repository.

Project Structure
api/        API routing (v1)
users/      Custom user model and auth serializers
product/    Product models, serializers, views
order/      Order models, serializers, views
phi_mart/   Project settings and root URLs
Author

Sisrat Islam Ratul GitHub: https://github.com/Ratul1239 LinkedIn: https://www.linkedin.com/in/sisrat-islam-ratul-2095a6401