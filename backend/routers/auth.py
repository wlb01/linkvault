from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import User
from schemas import LoginRequest, RegisterRequest, TokenResponse
from security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def registrar_usuario(body: RegisterRequest, db: Session = Depends(get_db)):
    """Crea un nuevo usuario con contraseña hasheada y devuelve un JWT."""
    # Verificar que el email no esté ya registrado
    if db.query(User).filter(User.email == body.email).first():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="El email ya está registrado",
        )

    nuevo_usuario = User(
        email=body.email,
        hashed_password=hash_password(body.password),
    )
    db.add(nuevo_usuario)
    db.commit()
    db.refresh(nuevo_usuario)

    token = create_access_token({"sub": str(nuevo_usuario.id)})
    return TokenResponse(access_token=token)


@router.post("/login", response_model=TokenResponse)
def iniciar_sesion(body: LoginRequest, db: Session = Depends(get_db)):
    """Valida las credenciales del usuario y devuelve un JWT."""
    usuario = db.query(User).filter(User.email == body.email).first()

    # Respuesta genérica para no revelar si el email existe
    if not usuario or not verify_password(body.password, usuario.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales incorrectas",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token({"sub": str(usuario.id)})
    return TokenResponse(access_token=token)
