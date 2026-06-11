# ⚡ WholesSync — Wholesale Electronics Platform

Kenya's premier wholesale B2B electronics trade platform. Dual-UI system for admins and bulk buyers, built with React + TypeScript + Node.js + PostgreSQL, deployed via Docker & Kubernetes.

---

## 🗂 Project Structure

```
wholesync/
├── frontend/          # React + TypeScript + Tailwind (Vite)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── buyer/          # Storefront, Checkout, Orders
│   │   │   ├── admin/          # Dashboard, Products, Orders
│   │   │   ├── LandingPage.tsx
│   │   │   ├── LoginPage.tsx
│   │   │   └── RegisterPage.tsx
│   │   ├── components/
│   │   │   ├── buyer/          # Layout, CartDrawer, ProductCard
│   │   │   └── admin/          # AdminLayout
│   │   ├── store/              # Zustand (auth, cart)
│   │   ├── utils/              # API client, formatters
│   │   └── types/              # Shared TypeScript types
│   ├── Dockerfile
│   ├── Dockerfile.dev
│   └── nginx.conf
├── backend/           # Node.js + Express + TypeScript
│   ├── src/
│   │   ├── routes/             # auth, products, cart, orders, admin
│   │   ├── middleware/         # auth JWT, error handler
│   │   └── db/                 # Prisma client, seed data
│   ├── prisma/
│   │   └── schema.prisma       # Full DB schema
│   └── Dockerfile
├── k8s/               # Kubernetes manifests
│   ├── 00-namespace.yaml
│   ├── 01-config-secrets.yaml
│   ├── 02-postgres.yaml        # StatefulSet + PVC
│   ├── 03-migrate-job.yaml     # One-shot migration Job
│   ├── 04-backend.yaml         # Deployment + HPA
│   └── 05-frontend-ingress.yaml # Deployment + Ingress + TLS
├── docker/
│   └── init.sql
├── docker-compose.yml          # Production stack
├── docker-compose.override.yml # Dev overrides (auto-loaded)
└── .github/workflows/deploy.yml # CI/CD pipeline
```

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Node.js 18+ (tested on v22)
- Docker with Compose plugin (`docker compose` — note: no hyphen on modern Docker)
- Git

### Option A — Docker Compose (easiest)
```bash
cp .env.example .env
docker compose up --build
```
Starts PostgreSQL, runs migrations + seed, spins up API and frontend automatically.

| Service   | URL                          |
|-----------|------------------------------|
| Frontend  | http://localhost:3000        |
| Backend   | http://localhost:4000        |
| Health    | http://localhost:4000/health |

### Option B — Run without Docker

```bash
# 1. Start only PostgreSQL via Docker
docker run -d --name wholesync_db -p 5432:5432 \
  -e POSTGRES_DB=wholesync_db \
  -e POSTGRES_USER=wholesync \
  -e POSTGRES_PASSWORD=wholesync_pass \
  postgres:16-alpine

# 2. Backend
cd backend
cp .env.example .env
npm install
npx prisma migrate dev --name init
npm run db:seed
npm run dev            # starts on :4000

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev            # starts on :3000
```

### Login credentials (seeded)
| Role  | Email                      | Password   |
|-------|----------------------------|------------|
| Admin | admin@wholesync.co.ke      | admin123   |
| Buyer | Register at /register       | your choice|

---

## 🛠 Development Without Docker

```bash
# 1. Start PostgreSQL (or use a local instance)
docker run -d -p 5432:5432 \
  -e POSTGRES_DB=wholesync_db \
  -e POSTGRES_USER=wholesync \
  -e POSTGRES_PASSWORD=wholesync_pass \
  postgres:16-alpine

# 2. Backend
cd backend
cp .env.example .env
npm install
npx prisma migrate dev
npx ts-node src/db/seed.ts
npm run dev

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev
```

---

## 🏗 Tech Stack

| Layer       | Technology                              |
|-------------|-----------------------------------------|
| Frontend    | React 18, TypeScript, Tailwind CSS v3   |
| State       | Zustand, TanStack Query                 |
| Animations  | Framer Motion                           |
| Backend     | Node.js, Express, TypeScript            |
| ORM         | Prisma 5                                |
| Database    | PostgreSQL 16                           |
| Auth        | JWT (jsonwebtoken + bcryptjs)           |
| Containers  | Docker, Docker Compose                  |
| Orchestration | Kubernetes (K8s)                      |
| CI/CD       | GitHub Actions                          |
| Web Server  | Nginx (frontend, reverse proxy)         |

---

## 🌐 API Endpoints

```
POST   /api/auth/register        Register buyer
POST   /api/auth/login           Login
GET    /api/auth/me              Current user

GET    /api/products             List products (filters: category, search, page)
GET    /api/products/stats       Category stats for ticker
GET    /api/products/:id         Single product
POST   /api/products             Create product [ADMIN]
PATCH  /api/products/:id         Update product [ADMIN]
DELETE /api/products/:id         Deactivate product [ADMIN]

GET    /api/cart                 Get cart [AUTH]
POST   /api/cart/items           Add/update item [AUTH]
DELETE /api/cart/items/:productId Remove item [AUTH]
DELETE /api/cart                 Clear cart [AUTH]

POST   /api/orders               Place order [AUTH]
GET    /api/orders               My orders [AUTH]
GET    /api/orders/:id           Order details [AUTH]
PATCH  /api/orders/:id/status    Update order [ADMIN]

GET    /api/admin/dashboard      Dashboard stats [ADMIN]
GET    /api/admin/orders         All orders [ADMIN]
GET    /api/admin/users          All buyers [ADMIN]
```

---

## ☸️ Kubernetes Deployment

### Prerequisites
- A Kubernetes cluster (GKE, EKS, DigitalOcean, or local k3s)
- `kubectl` configured
- Nginx ingress controller: `helm install ingress-nginx ingress-nginx/ingress-nginx`
- cert-manager: `helm install cert-manager jetstack/cert-manager --set installCRDs=true`
- Container registry (GitHub Container Registry, Docker Hub, etc.)

### Deploy Steps

```bash
# 1. Build and push images
docker build -t your-registry/wholesync-backend:latest ./backend
docker build -t your-registry/wholesync-frontend:latest ./frontend
docker push your-registry/wholesync-backend:latest
docker push your-registry/wholesync-frontend:latest

# 2. Update image references in k8s/ manifests
#    Search for "your-registry" and replace

# 3. Update domain in k8s/05-frontend-ingress.yaml
#    Replace "wholesync.co.ke" with your domain

# 4. Update secrets in k8s/01-config-secrets.yaml

# 5. Apply all manifests in order
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/01-config-secrets.yaml
kubectl apply -f k8s/02-postgres.yaml

# Wait for postgres to be ready
kubectl wait --for=condition=ready pod -l app=postgres -n wholesync --timeout=60s

# 6. Run migrations
kubectl apply -f k8s/03-migrate-job.yaml
kubectl wait --for=condition=complete job/wholesync-migrate -n wholesync --timeout=120s

# 7. Deploy app
kubectl apply -f k8s/04-backend.yaml
kubectl apply -f k8s/05-frontend-ingress.yaml

# Check status
kubectl get all -n wholesync
```

### CI/CD via GitHub Actions
Set these GitHub repository secrets:
- `KUBECONFIG` — base64-encoded kubeconfig: `cat ~/.kube/config | base64`

Push to `main` → tests → builds images → deploys automatically.

---

## 💳 Payment Integration (Placeholders)

Three payment methods are structured and ready to wire up:

### M-Pesa (Safaricom Daraja API)
- Register at https://developer.safaricom.co.ke
- Fill `MPESA_*` variables in `.env`
- Implement STK Push in `backend/src/routes/payments.ts`

### Bank Transfer
- Display bank details after order placement
- Admin manually confirms via order status update

### Bitcoin
- Integrate BTCPay Server or BlockCypher API
- Generate HD wallet addresses per order using `BITCOIN_XPUB`
- Webhook confirms payment on-chain

---

## 📱 Mobile App (Future)

The React frontend is mobile-responsive and structured for easy migration to React Native:
- Zustand stores are framework-agnostic
- API service layer (`src/utils/api.ts`) is reusable
- TypeScript types are shared-ready
- Consider Expo for the mobile app

---

## 📄 License

MIT — built for WholesSync Electronics, Nairobi, Kenya.
