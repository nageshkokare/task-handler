# Task Management Application

A simple full-stack CRUD application built with **React + Vite**, **Django REST Framework**, and **PostgreSQL**. The frontend and backend are separate applications.

## 1. Features

- Create, list, view, update, and delete tasks.
- Task fields: title, description, status, due date, created timestamp, updated timestamp.
- PostgreSQL persistence.
- Django REST Framework API.
- Separate environment configuration for frontend and backend.
- Production deployment using Gunicorn and Nginx.
- CORS configured for the frontend origin.

> Scope: this is a CRUD learning/deployment project. It does not include authentication, multi-user permissions, file uploads, or background workers.

## 2. Architecture

```text
task-management-project/
├── backend/                 # Django REST API
│   ├── config/              # Django project settings and URL config
│   ├── tasks/               # Task app, model, serializer, API views
│   ├── requirements.txt
│   ├── .env.example
│   └── manage.py
├── frontend/                # React + Vite application
│   ├── src/
│   ├── package.json
│   └── .env.example
└── README.md
```

Request flow:

```text
Browser
  |
  | HTTP request
  v
React frontend (Vite during development)
  |
  | JSON API request
  v
Django + Django REST Framework
  |
  | Django ORM
  v
PostgreSQL
```

## 3. Requirements

### Local development

- Python 3.10 or newer
- pip
- Node.js 20 or newer and npm
- PostgreSQL 14 or newer
- Git

### Production server (Ubuntu)

- Ubuntu 22.04/24.04
- Python 3, venv and pip
- Node.js 20+ and npm (for building frontend on the server)
- PostgreSQL
- Nginx
- Git

## 4. Environment variables

The repository intentionally does not contain real secrets. Create local `.env` files from the examples.

### Backend

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

| Variable               | Purpose                                 | Example                               |
| ---------------------- | --------------------------------------- | ------------------------------------- |
| `DJANGO_SECRET_KEY`    | Django cryptographic secret             | long random secret                    |
| `DJANGO_DEBUG`         | Debug mode                              | `True` locally, `False` in production |
| `DJANGO_ALLOWED_HOSTS` | Allowed hostnames, comma-separated      | `127.0.0.1,localhost`                 |
| `DATABASE_NAME`        | PostgreSQL database name                | `taskmanager_db`                      |
| `DATABASE_USER`        | PostgreSQL role                         | `taskmanager_user`                    |
| `DATABASE_PASSWORD`    | PostgreSQL password                     | your strong password                  |
| `DATABASE_HOST`        | PostgreSQL host                         | `127.0.0.1`                           |
| `DATABASE_PORT`        | PostgreSQL port                         | `5432`                                |
| `CORS_ALLOWED_ORIGINS` | Browser origins allowed to call the API | `http://localhost:5173`               |
| `CSRF_TRUSTED_ORIGINS` | Trusted origins for Django CSRF         | `http://localhost:5173`               |

For production, set `DJANGO_DEBUG=False`, use a strong unique secret, set the real domain in `DJANGO_ALLOWED_HOSTS`, and use HTTPS origins in the CORS/CSRF variables.

### Frontend

```bash
cd frontend
cp .env.example .env
```

`VITE_API_BASE_URL` is the base URL of the Django API. Vite exposes variables prefixed with `VITE_` to browser code, so **never put passwords, secret keys, or database credentials in the frontend `.env`**.

Local example: `VITE_API_BASE_URL=http://127.0.0.1:8000/api`

Production example: `VITE_API_BASE_URL=https://api.example.com/api`

Vite reads environment variables at build time. If this value changes in production, rebuild the frontend.

## 5. Local setup

Open two terminals from the project root.

### Step A — Create PostgreSQL database

Log in to PostgreSQL as an administrator:

```bash
sudo -u postgres psql
```

Run the following SQL (choose your own strong password):

```sql
CREATE USER taskmanager_user WITH PASSWORD 'CHANGE_THIS_STRONG_PASSWORD';
CREATE DATABASE taskmanager_db OWNER taskmanager_user;
\q
```

On Windows, open `psql` or pgAdmin and run the same SQL.

Make sure the values in `backend/.env` match the database and role you created.

### Step B — Start backend

```bash
cd backend

# Linux/macOS
python3 -m venv venv
source venv/bin/activate

# Windows PowerShell:
# py -m venv venv
# .\venv\Scripts\Activate.ps1

# Windows Git Bash:
# source venv/Scripts/activate

pip install -r requirements.txt
cp .env.example .env       # Windows: copy .env.example .env
```

Edit `.env` with your PostgreSQL credentials, then:

```bash
python manage.py check
python manage.py migrate
python manage.py runserver
```

Backend API: `http://127.0.0.1:8000/api/tasks/`

Health endpoint: `http://127.0.0.1:8000/api/health/`

Django admin: `http://127.0.0.1:8000/admin/` (create an admin user with `python manage.py createsuperuser` if needed).

### Step C — Start frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env       # Windows: copy .env.example .env
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173`.

## 6. API reference

Base path: `/api/`

| Method | Endpoint           | Description           | Request body   |
| ------ | ------------------ | --------------------- | -------------- |
| GET    | `/api/health/`     | Health check          | —              |
| GET    | `/api/tasks/`      | List tasks            | —              |
| POST   | `/api/tasks/`      | Create task           | task JSON      |
| GET    | `/api/tasks/{id}/` | Retrieve one task     | —              |
| PUT    | `/api/tasks/{id}/` | Replace task fields   | task JSON      |
| PATCH  | `/api/tasks/{id}/` | Partially update task | changed fields |
| DELETE | `/api/tasks/{id}/` | Delete task           | —              |

Example create/update JSON:

```json
{
  "title": "Deploy Django application",
  "description": "Configure Gunicorn and Nginx on the VPS.",
  "status": "in_progress",
  "due_date": "2026-12-31"
}
```

Allowed status values: `todo`, `in_progress`, `done`. `due_date` can be `null` or an ISO date (`YYYY-MM-DD`).

Successful create returns HTTP `201`; successful reads/updates return `200`; delete returns `204`; invalid data returns `400`; missing task returns `404`.

## 7. Production deployment (Ubuntu VPS / EC2)

This section assumes:

- You have pushed this repository to GitHub.
- Your Ubuntu server is reachable over SSH.
- PostgreSQL, Python and Nginx will run on the same VPS.
- You have a domain (optional initially). Replace `api.example.com` and `example.com` with your real domain.

### 7.1 Install system packages

```bash
sudo apt update
sudo apt install -y git python3 python3-venv python3-pip postgresql postgresql-contrib nginx
```

Install Node.js 20+ using a trusted Node.js distribution method, then verify:

```bash
node --version
npm --version
python3 --version
psql --version
nginx -v
```

### 7.2 Create database and database role

```bash
sudo -u postgres psql
```

```sql
CREATE USER taskmanager_user WITH PASSWORD 'REPLACE_WITH_A_STRONG_PASSWORD';
CREATE DATABASE taskmanager_db OWNER taskmanager_user;
\q
```

Keep the password private. Do not commit it to Git.

### 7.3 Clone the repository

```bash
sudo mkdir -p /var/www
sudo chown "$USER":"$USER" /var/www
cd /var/www
git clone YOUR_GITHUB_REPOSITORY_URL task-management-project
cd task-management-project
```

### 7.4 Configure and install backend

```bash
cd /var/www/task-management-project/backend
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

Create the environment file:

```bash
cp .env.example .env
nano .env
```

Example production values (replace all placeholders):

```dotenv
DJANGO_SECRET_KEY=REPLACE_WITH_A_LONG_RANDOM_SECRET
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=YOUR_SERVER_IP,api.example.com
DATABASE_NAME=taskmanager_db
DATABASE_USER=taskmanager_user
DATABASE_PASSWORD=REPLACE_WITH_A_STRONG_PASSWORD
DATABASE_HOST=127.0.0.1
DATABASE_PORT=5432
CORS_ALLOWED_ORIGINS=https://example.com
CSRF_TRUSTED_ORIGINS=https://example.com
```

If the frontend and API use the same domain, set the frontend origin accordingly. Do not include URL paths in origins.

Run deployment checks and migrations:

```bash
python manage.py check --deploy
python manage.py migrate
python manage.py collectstatic --noinput
```

Create an admin account only if you want Django admin access:

```bash
python manage.py createsuperuser
```

### 7.5 Build React frontend

```bash
cd /var/www/task-management-project/frontend
cp .env.example .env
nano .env
```

Set the API base URL. For a same-domain Nginx setup described below, use:

```dotenv
VITE_API_BASE_URL=/api
```

Build the static frontend:

```bash
npm install
npm run build
```

The build output is `frontend/dist/`.

### 7.6 Run Django with Gunicorn

The backend requirements include Gunicorn. Test it manually first:

```bash
cd /var/www/task-management-project/backend
source venv/bin/activate
gunicorn config.wsgi:application --bind 127.0.0.1:8000 --workers 2
```

In another SSH session, test:

```bash
curl http://127.0.0.1:8000/api/health/
```

Stop the test Gunicorn process with `Ctrl+C`.

### 7.7 Create a systemd service

Create the service:

```bash
sudo nano /etc/systemd/system/taskmanager.service
```

Paste the following, adjusting paths/user if your deployment directory differs:

```ini
[Unit]
Description=Task Management Django API
After=network.target postgresql.service

[Service]
User=YOUR_UBUNTU_USERNAME
Group=www-data
WorkingDirectory=/var/www/task-management-project/backend
EnvironmentFile=/var/www/task-management-project/backend/.env
ExecStart=/var/www/task-management-project/backend/venv/bin/gunicorn config.wsgi:application --bind 127.0.0.1:8000 --workers 2
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

Replace `YOUR_UBUNTU_USERNAME` with the Linux account that owns the project. Ensure that account can read the project, virtualenv and `.env` file. Then:

```bash
sudo systemctl daemon-reload
sudo systemctl enable taskmanager
sudo systemctl start taskmanager
sudo systemctl status taskmanager
```

Useful operations:

```bash
sudo systemctl restart taskmanager
sudo systemctl stop taskmanager
sudo journalctl -u taskmanager -f
```

### 7.8 Configure Nginx

This example serves React static files and proxies `/api/` and `/admin/` to Gunicorn on the same domain.

```bash
sudo nano /etc/nginx/sites-available/taskmanager
```

Example configuration:

```nginx
server {
    listen 80;
    server_name YOUR_DOMAIN_OR_SERVER_IP;

    root /var/www/task-management-project/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /admin/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /static/ {
        alias /var/www/task-management-project/backend/staticfiles/;
    }
}
```

Enable and validate:

```bash
sudo ln -s /etc/nginx/sites-available/taskmanager /etc/nginx/sites-enabled/taskmanager
sudo nginx -t
sudo systemctl reload nginx
```

If the default Nginx site conflicts, disable it with:

```bash
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

Open port 80 in your VPS firewall / EC2 security group. For EC2, allow inbound HTTP (80) and HTTPS (443) from the internet; keep SSH (22) restricted to your IP where practical. Do not expose PostgreSQL port 5432 publicly.

### 7.9 HTTPS

After DNS points to your server and Nginx responds for your domain, install Certbot using the official instructions for your Ubuntu version. A common Ubuntu package-based setup is:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d YOUR_DOMAIN
```

Follow the prompts and verify renewal:

```bash
sudo certbot renew --dry-run
```

Once HTTPS is enabled, ensure `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` in backend `.env` use the exact HTTPS frontend origin, then restart the Django service.

## 8. Updating the application

After pushing changes to GitHub:

```bash
cd /var/www/task-management-project
git pull

cd backend
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput
sudo systemctl restart taskmanager

cd ../frontend
npm install
npm run build
sudo systemctl reload nginx
```

If frontend `.env` changes, rebuild with `npm run build`.

## 9. Troubleshooting

| Symptom                     | Checks                                                                  |
| --------------------------- | ----------------------------------------------------------------------- |
| API returns 502             | `sudo systemctl status taskmanager`, `journalctl -u taskmanager -n 100` |
| Database connection error   | PostgreSQL service, DB name/user/password/host/port in backend `.env`   |
| Browser CORS error          | Exact frontend origin in `CORS_ALLOWED_ORIGINS`; restart backend        |
| Frontend cannot reach API   | `VITE_API_BASE_URL`, Nginx `/api/` proxy, browser Network tab           |
| Django 400 / DisallowedHost | Add hostname/IP to `DJANGO_ALLOWED_HOSTS`                               |
| Static frontend is blank    | Check `frontend/dist`, Nginx root and browser console                   |
| Changes not visible         | Rebuild frontend; restart backend if backend code/config changed        |

Useful commands:

```bash
sudo systemctl status postgresql
sudo systemctl status nginx
sudo systemctl status taskmanager
sudo journalctl -u taskmanager -n 100 --no-pager
sudo tail -f /var/log/nginx/error.log
curl -i http://127.0.0.1:8000/api/health/
```

## 10. Security and operational notes

- `.env` files are ignored by Git. Commit only `.env.example` files with placeholders.
- Never put backend secrets or database credentials in the React environment file.
- Keep `DJANGO_DEBUG=False` in production.
- Use strong database credentials and a unique Django secret key.
- Keep PostgreSQL bound to localhost unless remote access is intentionally secured.
- Back up PostgreSQL before upgrades or destructive operations.
- Use HTTPS for public production traffic.
- This starter has no authentication. Anyone who can reach the API can manage all tasks. Do not use it for private or sensitive data without adding authentication and authorization.
- `runserver` is for local development only. Production uses Gunicorn behind Nginx.

## 11. Development commands

Backend:

```bash
python manage.py runserver
python manage.py check
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
```

Frontend:

```bash
npm run dev
npm run build
npm run preview
```
