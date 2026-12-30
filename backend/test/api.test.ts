// Runs against a real Postgres database. Set DATABASE_URL to an empty test database.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import bcrypt from 'bcryptjs';

process.env.NODE_ENV = 'test';

type Json = Record<string, any>;
let server: Server;
let base = '';
let prisma: typeof import('../src/db/client').prisma;
let admin = '';
let buyerA = '';
let buyerB = '';
let productId = '';

async function call(method: string, path: string, token = '', body?: Json) {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: (await res.json()) as Json };
}

const stock = async () => (await prisma.product.findUniqueOrThrow({ where: { id: productId } })).stockQty;
const checkout = (token: string) => call('POST', '/api/orders', token, { buyerPhone: '+254700000000', paymentMethod: 'MPESA' });
const addToCart = (token: string, quantity: unknown) => call('POST', '/api/cart/items', token, { productId, quantity });

before(async () => {
  assert.match(process.env.DATABASE_URL ?? '', /test/, 'DATABASE_URL must point at a test database');
  ({ prisma } = await import('../src/db/client'));
  const { app } = await import('../src/app');
  await prisma.$transaction([
    prisma.stockAudit.deleteMany(),
    prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(),
    prisma.cartItem.deleteMany(),
    prisma.cart.deleteMany(),
    prisma.product.deleteMany(),
    prisma.user.deleteMany(),
  ]);
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  await prisma.user.create({
    data: { email: 'admin@test.co.ke', name: 'Admin', role: 'ADMIN', passwordHash: await bcrypt.hash('a-long-password', 4) },
  });
  admin = (await call('POST', '/api/auth/login', '', { email: 'Admin@Test.co.ke', password: 'a-long-password' })).body.token;
  const register = async (email: string) =>
    (await call('POST', '/api/auth/register', '', { email, name: 'Buyer', password: 'password-1' })).body.token;
  buyerA = await register('a@test.co.ke');
  buyerB = await register('b@test.co.ke');
});

after(async () => {
  server.close();
  await prisma.$disconnect();
});

test('only an admin can add a product, and unknown fields are ignored', async () => {
  const product = {
    name: 'Phone', brand: 'Tecno', model: 'C20', category: 'PHONE', description: 'A phone', sku: 'TEC-1',
    priceUnit: 100, priceBulk: 80, bulkMinQty: 5, stockQty: 10, specs: { ram: '8GB' }, id: 'chosen-by-caller',
  };
  assert.equal((await call('POST', '/api/products', '', product)).status, 401);
  assert.equal((await call('POST', '/api/products', buyerA, product)).status, 403);
  assert.equal((await call('POST', '/api/products', admin, { ...product, priceUnit: -1 })).status, 400);
  const created = await call('POST', '/api/products', admin, product);
  assert.equal(created.status, 201);
  assert.notEqual(created.body.id, 'chosen-by-caller');
  productId = created.body.id;
  assert.equal((await call('POST', '/api/products', admin, product)).status, 409);
});

test('nobody can register as an admin', async () => {
  const res = await call('POST', '/api/auth/register', '', { email: 'x@test.co.ke', name: 'X', password: 'password-1', role: 'ADMIN' });
  assert.equal(res.body.user.role, 'BUYER');
});

test('a token signed with the old public secret is refused', async () => {
  const jwt = (await import('jsonwebtoken')).default;
  const forged = jwt.sign({ id: 'x', email: 'x', role: 'ADMIN' }, 'wholesync-secret');
  assert.equal((await call('GET', '/api/admin/dashboard', forged)).status, 401);
});

test('the cart refuses odd quantities and more than the stock', async () => {
  for (const bad of [0, -1, 1.5, '2', null]) assert.equal((await addToCart(buyerA, bad)).status, 400);
  assert.equal((await addToCart(buyerA, 11)).status, 400);
});

test('checkout uses the bulk price, takes the stock and empties the cart', async () => {
  await addToCart(buyerA, 6);
  const order = await checkout(buyerA);
  assert.equal(order.status, 201);
  assert.equal(Number(order.body.total), 480);
  assert.equal(await stock(), 4);
  assert.equal((await call('GET', '/api/cart', buyerA)).body.items.length, 0);
  assert.equal((await checkout(buyerA)).status, 400);
});

test('two buyers cannot both take the last units', async () => {
  await addToCart(buyerA, 3);
  await addToCart(buyerB, 3);
  const results = await Promise.all([checkout(buyerA), checkout(buyerB)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.match(results.find((r) => r.status === 409)!.body.error, /Only 1 units of Phone are left/);
  assert.equal(await stock(), 1);
});

test('pressing checkout twice places one order', async () => {
  await call('PATCH', `/api/products/${productId}`, admin, { stockQty: 10, stockReason: 'Restock' });
  await call('DELETE', '/api/cart', buyerA);
  await addToCart(buyerA, 2);
  const results = await Promise.all([checkout(buyerA), checkout(buyerA)]);
  assert.equal(results.filter((r) => r.status === 201).length, 1);
  assert.equal(await stock(), 8);
});

test('cancelling an order returns its stock once, and reopening takes it again', async () => {
  const [order] = (await call('GET', '/api/orders', buyerA)).body as unknown as Json[];
  const setStatus = (status: string) => call('PATCH', `/api/orders/${order.id}/status`, admin, { status });
  assert.equal((await call('PATCH', `/api/orders/${order.id}/status`, buyerA, { status: 'CANCELLED' })).status, 403);
  assert.equal((await setStatus('NOT_A_STATUS')).status, 400);
  await Promise.all([setStatus('CANCELLED'), setStatus('CANCELLED')]);
  assert.equal(await stock(), 10);
  await setStatus('CONFIRMED');
  assert.equal(await stock(), 8);
});

test('buyers see only their own orders and never the admin notes', async () => {
  const [order] = (await call('GET', '/api/orders', buyerA)).body as unknown as Json[];
  await call('PATCH', `/api/orders/${order.id}/status`, admin, { adminNotes: 'private' });
  assert.equal((await call('GET', `/api/orders/${order.id}`, buyerB)).status, 404);
  const own = await call('GET', `/api/orders/${order.id}`, buyerA);
  assert.equal(own.status, 200);
  assert.equal('adminNotes' in own.body, false);
});

test('odd list filters fall back to defaults instead of failing', async () => {
  const res = await call('GET', '/api/products?sortBy=passwordHash&page=-4&limit=abc&category=NOPE');
  assert.equal(res.status, 200);
  assert.equal(res.body.pagination.page, 1);
});

test('repeated wrong passwords are slowed down', async () => {
  const statuses: number[] = [];
  for (let i = 0; i < 12; i++) {
    statuses.push((await call('POST', '/api/auth/login', '', { email: 'a@test.co.ke', password: 'nope' })).status);
  }
  assert.equal(statuses[0], 401);
  assert.equal(statuses.at(-1), 429);
});
