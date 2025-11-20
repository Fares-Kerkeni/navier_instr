-- SOLUTION RAPIDE: Désactiver RLS temporairement
-- À exécuter dans Supabase SQL Editor

-- ⚠️ ATTENTION: Ceci désactive la sécurité pour le développement
-- NE PAS UTILISER EN PRODUCTION

-- Désactiver RLS sur les tables problématiques
ALTER TABLE laboratories DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_laboratories DISABLE ROW LEVEL SECURITY;
ALTER TABLE laboratory_invites DISABLE ROW LEVEL SECURITY;
ALTER TABLE devices DISABLE ROW LEVEL SECURITY;
ALTER TABLE measurements DISABLE ROW LEVEL SECURITY;

-- Vérifier que RLS est désactivé
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('laboratories', 'user_laboratories', 'laboratory_invites', 'devices', 'measurements');

-- Le résultat devrait montrer rowsecurity = false pour toutes les tables
