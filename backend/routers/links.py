import json
import os
import re
import uuid
from typing import Annotated
from urllib.parse import urlparse

import anthropic
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from deps import get_current_user
from models import Link, User
from schemas import LinkCreate, LinkOut

load_dotenv()

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")

CATEGORIAS_VALIDAS = {
    "Tecnología",
    "Diseño",
    "Negocios",
    "Ciencia",
    "Entretenimiento",
    "Educación",
    "Otro",
}

_DOMAIN_CATEGORY: list[tuple[list[str], str]] = [
    (["github", "gitlab", "stackoverflow", "dev.to", "hackernews", "npmjs", "pypi"], "Tecnología"),
    (["dribbble", "behance", "figma", "awwwards", "css-tricks"], "Diseño"),
    (["nature", "sciencemag", "arxiv", "pubmed", "ncbi"], "Ciencia"),
    (["hbr", "forbes", "bloomberg", "economist", "wsj", "ft.com"], "Negocios"),
    (["youtube", "twitch", "netflix", "spotify", "reddit"], "Entretenimiento"),
    (["coursera", "udemy", "edx", "khanacademy", "udacity", "medium"], "Educación"),
]


def _fallback_metadata(url: str) -> dict[str, str]:
    parsed = urlparse(url)
    domain = parsed.hostname or url

    # Título: último segmento de path con guiones/underscores → espacios
    segments = [s for s in parsed.path.split("/") if s]
    raw_title = segments[-1] if segments else domain
    # Quitar extensiones como .html .php
    raw_title = re.sub(r"\.\w{2,4}$", "", raw_title)
    title = re.sub(r"[-_]", " ", raw_title).strip().capitalize()[:60] or domain[:60]

    summary = (
        f"Link guardado desde {domain}. "
        "El análisis automático no está disponible en este momento."
    )

    category = "Otro"
    for keywords, cat in _DOMAIN_CATEGORY:
        if any(kw in domain for kw in keywords):
            category = cat
            break

    return {"title": title, "summary": summary, "category": category}

router = APIRouter(prefix="/links", tags=["links"])


@router.get("/", response_model=list[LinkOut])
def listar_enlaces(
    usuario: Annotated[User, Depends(get_current_user)],
    db: Session = Depends(get_db),
):
    """Devuelve todos los enlaces guardados por el usuario autenticado."""
    return db.query(Link).filter(Link.user_id == usuario.id).all()


@router.post("/", response_model=LinkOut, status_code=status.HTTP_201_CREATED)
def crear_enlace(
    body: LinkCreate,
    usuario: Annotated[User, Depends(get_current_user)],
    db: Session = Depends(get_db),
):
    """Recibe una URL, genera metadatos con Claude y persiste el enlace."""
    if not ANTHROPIC_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="ANTHROPIC_API_KEY no configurada en el servidor",
        )

    url_str = str(body.url)

    # Llamar a Claude para generar título, resumen y categoría
    datos: dict = {}
    try:
        cliente = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
        respuesta = cliente.messages.create(
            model="claude-haiku-3-5-20251001",
            max_tokens=512,
            temperature=0.2,
            messages=[
                {
                    "role": "user",
                    "content": (
                        "Analiza el siguiente enlace y responde ÚNICAMENTE con un JSON válido "
                        "(sin bloques de código, sin texto adicional) que contenga:\n"
                        '- "title": título descriptivo en español (máximo 60 caracteres)\n'
                        '- "summary": resumen en exactamente 2 frases en español\n'
                        '- "category": una de estas categorías exactas: '
                        "Tecnología, Diseño, Negocios, Ciencia, Entretenimiento, Educación, Otro\n\n"
                        f"URL: {url_str}"
                    ),
                }
            ],
        )

        texto_crudo = respuesta.content[0].text.strip()
        try:
            datos = json.loads(texto_crudo)
        except json.JSONDecodeError:
            match = re.search(r"\{.*?\}", texto_crudo, re.DOTALL)
            if match:
                try:
                    datos = json.loads(match.group())
                except json.JSONDecodeError:
                    pass

    except anthropic.APIError:
        pass  # usamos fallback abajo

    if not datos.get("title"):
        datos = _fallback_metadata(url_str)

    # Extraer y sanear los campos; la categoría cae en "Otro" si no es válida
    titulo = str(datos.get("title", "Sin título"))[:60]
    resumen = str(datos.get("summary", ""))
    categoria = datos.get("category", "Otro")
    if categoria not in CATEGORIAS_VALIDAS:
        categoria = "Otro"

    enlace = Link(
        user_id=usuario.id,
        url=url_str,
        title=titulo,
        summary=resumen,
        category=categoria,
    )
    db.add(enlace)
    db.commit()
    db.refresh(enlace)
    return enlace


@router.delete("/{link_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_enlace(
    link_id: uuid.UUID,
    usuario: Annotated[User, Depends(get_current_user)],
    db: Session = Depends(get_db),
):
    """Elimina un enlace solo si pertenece al usuario autenticado."""
    enlace = db.query(Link).filter(Link.id == link_id).first()

    if not enlace:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Enlace no encontrado",
        )

    # Verificar que el enlace pertenece al usuario autenticado
    if enlace.user_id != usuario.id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No tienes permiso para eliminar este enlace",
        )

    db.delete(enlace)
    db.commit()
