-- WholesSync DB initialization
-- This runs once when the PostgreSQL container is first created.

-- Enable useful extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- for fast ILIKE search

-- Grant privileges (Prisma needs these)
GRANT ALL PRIVILEGES ON DATABASE wholesync_db TO wholesync;
