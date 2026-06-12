# cs353_board_game_cafe

Board game cafe management app built with Django, React/Vite, and MySQL.

#### Team Members
- Ahmet Büyükberber  
- Berkay Ataman
- Ece Şeşen
- Mehmet Mert Suci
- Yunus Dildar Çelik

## What it uses
- Frontend: React + Vite
- Backend: Django
- Database: MySQL
- Local ports: Frontend `5173`, Backend `8000`, MySQL `3306`

## Setup
1. Make sure Docker and Docker Compose are installed.
2. Create a `.env` file in the project root.
3. Fill in the variables below.
4. Run `docker compose up --build` from the project root.

## `.env` variables
Use these values in the root `.env` file:

```env
MYSQL_DATABASE=myapp_db
MYSQL_USER=user
MYSQL_PASSWORD=password
MYSQL_ROOT_PASSWORD=rootpassword
DB_HOST=db
DB_PORT=3306
DJANGO_SECRET_KEY=your-secret-key-here-change-in-production
DJANGO_DEBUG=True
EMAIL_USER=
EMAIL_PASSWORD=
EMAIL_FROM=
PORT=3001
```

Notes:
- `MYSQL_*`, `DB_HOST`, and `DB_PORT` are used by Docker Compose and Django.
- `EMAIL_USER`, `EMAIL_PASSWORD`, and `EMAIL_FROM` are used for SMTP email support.
- `PORT` is included for app/server configuration.

## Run
- Frontend: http://localhost:5173
- Backend: http://localhost:8000

If you want to run services manually instead of Docker, start MySQL first, then run Django from `backend/` and Vite from `frontend/`.
