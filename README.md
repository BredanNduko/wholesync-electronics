# ⚡ WholesSync — Wholesale Electronics Platform

A wholesale electronics shop for Kenya. Buyers order in bulk and the unit price drops at a set quantity, and admins manage products, stock and orders. Built with React + TypeScript + Node.js + PostgreSQL, deployed via Docker & Kubernetes.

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
└── .github/workflows/ci.yml    # Tests and builds on every push
```

---

## 🚀 Quick Start

### See the demo, with no server or database
```bash
npm install
npm run dev:demo
```
The demo keeps its data in your browser. `npm run build:demo` writes it to `frontend/dist-demo`, which any static host can serve.

### With Docker
```bash
cp .env.example .env     # then fill in POSTGRES_PASSWORD and JWT_SECRET
docker compose up --build
docker compose logs migrate   # shows the generated admin password
```
| Service   | URL                          |
|-----------|------------------------------|
| Frontend  | http://localhost:3000        |
| Backend   | http://localhost:4000        |
| Health    | http://localhost:4000/health |

### Without Docker
You need Node.js 20.19 or newer and a PostgreSQL database.

```bash
npm install
cp backend/.env.example backend/.env   # then set DATABASE_URL and JWT_SECRET
cd backend
npx prisma migrate deploy
npm run db:seed          # prints the admin password once if you did not set one
cd ..
npm run dev              # API on :4000, site on :3000
```

### Signing in
- **Admin:** the address in `ADMIN_EMAIL` with the password from `ADMIN_PASSWORD`, or the one the seed printed. No password is stored in the code.
- **Buyer:** create an account at `/register`.

### Tests
```bash
DATABASE_URL=postgresql://…/wholesync_test npm test
```
They cover who can do what, bulk pricing, and stock when two people order the last units at the same time.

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
docker build -t your-registry/wholesync-backend:latest -f backend/Dockerfile .
docker build -t your-registry/wholesync-frontend:latest -f frontend/Dockerfile .
docker push your-registry/wholesync-backend:latest
docker push your-registry/wholesync-frontend:latest

# 2. Update image references in k8s/ manifests
#    Search for "your-registry" and replace

# 3. Update domain in k8s/05-frontend-ingress.yaml
#    Replace "wholesync.co.ke" with your domain

# 4. Create the secrets with the commands in k8s/01-config-secrets.yaml
#    (after step 5 has made the namespace)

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

### Checks on every push
`.github/workflows/ci.yml` installs the project, runs the API tests against PostgreSQL and builds both apps.

---

## 💳 Payment Integration (Placeholders)

Orders can be placed, but no payment is taken yet. Buyers choose a method and an admin records the payment by hand. To connect each one:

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
