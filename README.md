# MathLite

## Despliegue en Render

Este repositorio contiene dos servicios:

- `backend`: servidor Node/Express en `backend/src/app.js`
- `frontend`: aplicación React/Vite en `frontend`

### 1. Backend en Render

Configura un servicio de tipo **Web Service**:

- Build command: `cd backend && npm install`
- Start command: `cd backend && npm start`
- Environment variables:
  - `MONGODB_URI` = tu URI de conexión de MongoDB

### 2. Frontend en Render

Configura un servicio de tipo **Static Site**:

- Build command: `cd frontend && npm install && npm run build`
- Publish directory: `frontend/dist`
- Environment variables:
  - `VITE_API_URL` = `https://<tu-backend>.onrender.com/api/compiler/execute`

### 3. Variables de entorno

Localmente, usa `backend/.env` con los valores correctos.

En Render, define `MONGODB_URI` para el backend y `VITE_API_URL` para el frontend.

### 4. Comprobación local

- Backend: `cd backend && npm start`
- Frontend: `cd frontend && npm run dev`
