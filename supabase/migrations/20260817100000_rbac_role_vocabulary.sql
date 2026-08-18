-- ---------------------------------------------------------------------------
-- RBAC — step 1 of 5: extend the role vocabulary.
--
-- Why this is a file of its own: PostgreSQL forbids using a newly added enum
-- value inside the same transaction that added it, and each migration file
-- runs in one transaction. Every later migration that references 'employee' or
-- 'marketer' therefore has to live in a separate, later file.
--
-- Purely additive: 'admin' and 'user' keep their exact meaning, every existing
-- has_role(...,'admin') policy keeps working untouched, and no row is changed.
-- ---------------------------------------------------------------------------

ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'manager';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'employee';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'marketer';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'content_editor';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'accountant';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'support';
