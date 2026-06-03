import os
from collections.abc import Generator

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

# Carga variables de entorno desde .env (si existe)
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL no está definida. Configúrala en el archivo .env o en el entorno."
    )

# Motor de conexión a PostgreSQL
engine = create_engine(DATABASE_URL, pool_pre_ping=True)

# Fábrica de sesiones para operaciones con la base de datos
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """Clase base declarativa para todos los modelos SQLAlchemy."""

    pass


def get_db() -> Generator[Session, None, None]:
    """
    Dependencia de FastAPI que provee una sesión de base de datos
    y la cierra al finalizar la petición.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
