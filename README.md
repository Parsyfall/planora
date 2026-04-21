# Planora

Planora este o aplicație full-stack pentru evenimente și invitații.

## Structură
- `backend/` – Node.js + Express + MySQL API
- `frontend/` – interfață statică HTML/CSS/JS
- `docker/mysql/init/01-planora-schema.sql` – schema bazei de date
- `docker-compose.yml` – rulare completă cu MySQL, backend, frontend și Adminer

## Rulare locală în IntelliJ IDEA
1. Creează baza `planora_db` în MySQL.
2. Importă schema din `docker/mysql/init/01-planora-schema.sql`.
3. Verifică fișierul `backend/.env`.
4. În terminal, în `backend/`, rulează:
   ```bash
   npm install
   npm run dev
   ```
5. Deschide frontend-ul prin Docker sau prin orice server static.

Backend: `http://localhost:3001/api/health`
Frontend: `http://localhost:8088`

## Rulare cu Docker
```bash
docker compose down -v
docker compose up --build
```

Servicii:
- Frontend: `http://localhost:8088`
- Backend: `http://localhost:3001/api/health`
- Adminer: `http://localhost:8080`

Login Adminer pentru Docker:
- System: `MySQL`
- Server: `mysql`
- Username: `root`
- Password: `secret`
- Database: `planora_db`
