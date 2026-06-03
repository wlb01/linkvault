-- Ejecutar como superusuario (postgres) en psql o pgAdmin:
--   psql -U postgres -f scripts/init_db.sql

-- Usuario y base de datos para LinkVault
CREATE USER linkvault WITH PASSWORD 'cambia_esta_contraseña';
CREATE DATABASE linkvault OWNER linkvault;

-- Permisos sobre el esquema public (PostgreSQL 15+)
\c linkvault
GRANT ALL ON SCHEMA public TO linkvault;
