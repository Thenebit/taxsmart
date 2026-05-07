-- TaxSmart GH Database Initialization
-- PostgreSQL extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- For full-text search

-- Audit logs are append-only: revoke DELETE and UPDATE permissions
-- These are applied after tables are created by Alembic
-- REVOKE UPDATE, DELETE ON audit_logs FROM taxsmart;
-- GRANT INSERT, SELECT ON audit_logs TO taxsmart;
