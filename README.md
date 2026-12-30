# Board Game Cafe

**A management system for a board game cafe with several branches**: table reservations, the game library, the cafe menu, tournaments, loyalty, billing and staff tools.

> Course team project for **CS 353 – Database Systems** at Bilkent University (Spring 2026).

| Operations dashboard | Game library |
|---|---|
| ![Admin dashboard](docs/screenshots/admin-dashboard.png) | ![Game library](docs/screenshots/game-library.png) |

## What it does

- **Customers:** reserve tables, browse and rate games, order from the menu, join tournaments, collect loyalty rewards.
- **Admins:** reservations, check-in / check-out, game copies, tournaments, customers, employees, billing and incidents, with PDF reports.
- **Employees:** their own dashboard and notifications.

The data layer is written in SQL: the schema is in [`backend/core/database/tables.sql`](backend/core/database/tables.sql) and the queries are in [`backend/core/repositories/`](backend/core/repositories/).

## Stack

React 19 · Vite · Tailwind CSS · Django 4.2 · MySQL 8 · Docker Compose

## Run it

You need Docker.

```bash
cp .env.example .env
docker compose up --build
```

Frontend: <http://localhost:5173> · API: <http://localhost:8000>

The database is created and filled with sample data on first start. Demo accounts:

| Role | E-mail | Password |
|---|---|---|
| Admin | `admin@boardgamecafe.com` | `hashed_password_123` |
| Customer | `john@example.com` | `hashed_password_456` |

## My part (Mehmet Mert Suci)

From the commit history:

- First version of the database schema, SQL queries and Django backend
- Table reservations, check-in / check-out, menu and game features across backend and React pages
- Bug fixes before delivery

## Team

Ahmet Büyükberber · Berkay Ataman · Ece Şeşen · Mehmet Mert Suci · Yunus Dildar Çelik

## Known limitations

This is a course prototype for local use: it runs development servers, allows all CORS origins and the API has no token-based authentication. The sample accounts are for demos only.
