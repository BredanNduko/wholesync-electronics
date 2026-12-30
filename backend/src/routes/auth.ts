import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { prisma } from '../db/client';
import { authenticate, signSession, AuthRequest } from '../middleware/auth';

export const authRouter = Router();

// Slows down password guessing. Successful sign-ins do not count.
const signInLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Wait 15 minutes and try again.' },
});

const MIN_PASSWORD = 8;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const text = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

const publicUser = (u: { id: string; email: string; name: string; phone: string | null; company: string | null; role: string }) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  phone: u.phone,
  company: u.company,
  role: u.role,
});

// POST /api/auth/register
authRouter.post('/register', signInLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const email = text(req.body.email).toLowerCase();
    const name = text(req.body.name);
    const password = req.body.password;

    if (!email || !name || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email, password and name are required' });
    }
    if (!EMAIL.test(email)) return res.status(400).json({ error: 'Enter a valid email address' });
    if (password.length < MIN_PASSWORD) {
      return res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD} characters` });
    }

    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash: await bcrypt.hash(password, 12),
        phone: text(req.body.phone, 30) || null,
        company: text(req.body.company) || null,
        role: 'BUYER',
      },
    });
    res.status(201).json({ token: signSession(user), user: publicUser(user) });
  } catch (err) {
    if ((err as { code?: string }).code === 'P2002') return res.status(409).json({ error: 'Email already registered' });
    next(err);
  }
});

// POST /api/auth/login
authRouter.post('/login', signInLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const email = text(req.body.email).toLowerCase();
    const { password } = req.body;
    if (!email || typeof password !== 'string') return res.status(400).json({ error: 'Email and password required' });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Wrong email or password' });
    }
    res.json({ token: signSession(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
authRouter.get('/me', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(publicUser(user));
  } catch (err) {
    next(err);
  }
});
