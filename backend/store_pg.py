"""PostgreSQL implementation of the same data operations as store_json.py.

Uses SQLAlchemy 2.0 models from models.py and backend/schema.sql.
Requires: pip install -r backend/requirements-db.txt
"""

from __future__ import annotations

import hashlib
import hmac
import os
import secrets
import threading
import uuid
from datetime import datetime, timezone
from typing import Any

from dotenv import load_dotenv
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine

import models

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

url = os.getenv("DATABASE_URL", "")
if not url:
    raise RuntimeError("DATABASE_URL is not set in backend/.env")
if url.startswith("postgresql://"):
    url = "postgresql+psycopg://" + url[len("postgresql://"):]

engine = create_engine(url, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)
_LOCK = threading.RLock()
_PBKDF2_ITERATIONS = 200_000


def init_db() -> None:
    """Create tables from models.py if they do not exist yet (matches schema.sql)."""
    models.Base.metadata.create_all(bind=engine)


init_db()


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def utcnow_iso() -> str:
    return utcnow().isoformat().replace("+00:00", "Z")


def _iso(value: datetime | None) -> str | None:
    if value is None:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def parse_iso(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def new_id() -> str:
    return str(uuid.uuid4())


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, _PBKDF2_ITERATIONS)
    return f"pbkdf2_sha256${_PBKDF2_ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        algo, iterations, salt_hex, digest_hex = stored.split("$", 3)
        if algo != "pbkdf2_sha256":
            return False
        expected = bytes.fromhex(digest_hex)
        actual = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), int(iterations)
        )
        return hmac.compare_digest(expected, actual)
    except (ValueError, TypeError):
        return False


def derive_title(text: str, fallback: str = "New chat") -> str:
    cleaned = " ".join((text or "").split())
    if not cleaned:
        return fallback
    first_sentence = cleaned.split(". ")[0].split(".")[0].strip(" .!?")
    if len(first_sentence) < 3:
        first_sentence = cleaned
    if len(first_sentence) > 56:
        first_sentence = first_sentence[:56].rsplit(" ", 1)[0].rstrip(" ,.;:") + "…"
    return first_sentence[0].upper() + first_sentence[1:] if first_sentence else fallback


def _user_dict(row: models.User) -> dict[str, Any]:
    return {"id": str(row.id), "email": row.email, "password_hash": row.password_hash,
            "display_name": row.display_name, "created_at": _iso(row.created_at), "updated_at": _iso(row.updated_at)}


def _token_dict(row: models.RefreshToken) -> dict[str, Any]:
    return {"id": str(row.id), "user_id": str(row.user_id), "token_hash": row.token_hash,
            "expires_at": _iso(row.expires_at), "revoked_at": _iso(row.revoked_at), "created_at": _iso(row.created_at)}


def _chat_dict(row: models.Chat) -> dict[str, Any]:
    return {"id": str(row.id), "user_id": str(row.user_id), "title": row.title,
            "summary": row.summary, "transcript": row.transcript,
            "created_at": _iso(row.created_at), "updated_at": _iso(row.updated_at),
            "deleted_at": _iso(row.deleted_at)}


def _message_dict(row: models.Message) -> dict[str, Any]:
    return {"id": str(row.id), "chat_id": str(row.chat_id), "user_id": str(row.user_id),
            "role": row.role, "content": row.content, "payload": row.payload or {},
            "created_at": _iso(row.created_at)}


def _document_dict(row: models.Document) -> dict[str, Any]:
    return {"file_hash": row.file_hash, "filename": row.filename, "chunks": row.chunks,
            "characters": row.characters, "user_id": str(row.user_id) if row.user_id else None,
            "created_at": _iso(row.created_at)}


# ---------------------------------------------------------------------------
# users
# ---------------------------------------------------------------------------
def create_user(email: str, password: str, display_name: str = "") -> dict[str, Any]:
    normalized = email.strip().lower()
    with SessionLocal() as session:
        row = models.User(
            id=uuid.uuid4(), email=normalized, password_hash=hash_password(password),
            display_name=display_name.strip(), created_at=utcnow(), updated_at=utcnow(),
        )
        session.add(row)
        try:
            session.commit()
        except IntegrityError as exc:
            session.rollback()
            raise ValueError("An account with this email already exists") from exc
        return _user_dict(row)


def get_user_by_email(email: str) -> dict[str, Any] | None:
    normalized = email.strip().lower()
    with SessionLocal() as session:
        row = session.scalar(select(models.User).where(models.User.email == normalized))
        return _user_dict(row) if row else None


def get_user_by_id(user_id: str) -> dict[str, Any] | None:
    with SessionLocal() as session:
        row = session.get(models.User, uuid.UUID(user_id))
        return _user_dict(row) if row else None


# ---------------------------------------------------------------------------
# refresh_tokens
# ---------------------------------------------------------------------------
def create_refresh_token(user_id: str, token_hash: str, expires_at: datetime) -> dict[str, Any]:
    with SessionLocal() as session:
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        row = models.RefreshToken(
            id=uuid.uuid4(), user_id=uuid.UUID(user_id), token_hash=token_hash,
            expires_at=expires_at, created_at=utcnow(),
        )
        session.add(row)
        session.commit()
        return _token_dict(row)


def get_refresh_token(token_hash: str) -> dict[str, Any] | None:
    with SessionLocal() as session:
        row = session.scalar(select(models.RefreshToken).where(models.RefreshToken.token_hash == token_hash))
        return _token_dict(row) if row else None


def revoke_refresh_token(token_hash: str) -> None:
    with SessionLocal() as session:
        row = session.scalar(select(models.RefreshToken).where(models.RefreshToken.token_hash == token_hash))
        if row and not row.revoked_at:
            row.revoked_at = utcnow()
            session.commit()


def revoke_all_refresh_tokens(user_id: str) -> None:
    with SessionLocal() as session:
        rows = session.scalars(select(models.RefreshToken).where(
            models.RefreshToken.user_id == uuid.UUID(user_id), models.RefreshToken.revoked_at.is_(None)
        )).all()
        now = utcnow()
        for row in rows:
            row.revoked_at = now
        session.commit()


def prune_refresh_tokens(user_id: str, max_active: int) -> None:
    with SessionLocal() as session:
        now = utcnow()
        rows = session.scalars(select(models.RefreshToken).where(
            models.RefreshToken.user_id == uuid.UUID(user_id),
            models.RefreshToken.revoked_at.is_(None),
            models.RefreshToken.expires_at > now,
        ).order_by(models.RefreshToken.created_at)).all()
        for row in rows[:-max_active] if max_active > 0 else rows:
            row.revoked_at = now
        session.commit()


def active_refresh_token_count(user_id: str) -> int:
    with SessionLocal() as session:
        return len(session.scalars(select(models.RefreshToken).where(
            models.RefreshToken.user_id == uuid.UUID(user_id),
            models.RefreshToken.revoked_at.is_(None),
            models.RefreshToken.expires_at > utcnow(),
        )).all())


# ---------------------------------------------------------------------------
# chats
# ---------------------------------------------------------------------------
def list_chats(user_id: str, query: str = "") -> list[dict[str, Any]]:
    needle = query.strip().lower()
    with SessionLocal() as session:
        rows = session.scalars(select(models.Chat).where(
            models.Chat.user_id == uuid.UUID(user_id), models.Chat.deleted_at.is_(None)
        ).order_by(models.Chat.updated_at.desc())).all()
    chats = [_chat_dict(row) for row in rows]
    if needle:
        chats = [c for c in chats if needle in (c["title"] + " " + c["summary"]).lower()]
    return chats


def create_chat(user_id: str, title: str = "New chat") -> dict[str, Any]:
    now = utcnow()
    with SessionLocal() as session:
        row = models.Chat(id=uuid.uuid4(), user_id=uuid.UUID(user_id), title=title,
                          summary="", transcript="", created_at=now, updated_at=now)
        session.add(row)
        session.commit()
        return _chat_dict(row)


def get_chat(chat_id: str, user_id: str) -> dict[str, Any] | None:
    with SessionLocal() as session:
        row = session.scalar(select(models.Chat).where(
            models.Chat.id == uuid.UUID(chat_id),
            models.Chat.user_id == uuid.UUID(user_id),
            models.Chat.deleted_at.is_(None),
        ))
        return _chat_dict(row) if row else None


def update_chat(chat_id: str, user_id: str, **fields: Any) -> dict[str, Any] | None:
    allowed = {"title", "summary", "transcript"}
    with SessionLocal() as session:
        row = session.scalar(select(models.Chat).where(
            models.Chat.id == uuid.UUID(chat_id),
            models.Chat.user_id == uuid.UUID(user_id),
            models.Chat.deleted_at.is_(None),
        ))
        if not row:
            return None
        for key, value in fields.items():
            if key in allowed:
                setattr(row, key, value)
        row.updated_at = utcnow()
        session.commit()
        return _chat_dict(row)


def delete_chat(chat_id: str, user_id: str) -> bool:
    with SessionLocal() as session:
        row = session.scalar(select(models.Chat).where(
            models.Chat.id == uuid.UUID(chat_id),
            models.Chat.user_id == uuid.UUID(user_id),
            models.Chat.deleted_at.is_(None),
        ))
        if not row:
            return False
        row.deleted_at = utcnow()
        session.commit()
        return True


# ---------------------------------------------------------------------------
# messages
# ---------------------------------------------------------------------------
def list_messages(chat_id: str, user_id: str) -> list[dict[str, Any]]:
    if get_chat(chat_id, user_id) is None:
        return []
    with SessionLocal() as session:
        rows = session.scalars(select(models.Message).where(
            models.Message.chat_id == uuid.UUID(chat_id),
            models.Message.user_id == uuid.UUID(user_id),
        ).order_by(models.Message.created_at)).all()
    return [_message_dict(row) for row in rows]


def add_message(chat_id: str, user_id: str, role: str, content: str,
                payload: dict[str, Any] | None = None) -> dict[str, Any]:
    now = utcnow()
    with SessionLocal() as session:
        row = models.Message(id=uuid.uuid4(), chat_id=uuid.UUID(chat_id),
                             user_id=uuid.UUID(user_id), role=role, content=content,
                             payload=payload or {}, created_at=now)
        session.add(row)
        chat = session.scalar(select(models.Chat).where(
            models.Chat.id == uuid.UUID(chat_id), models.Chat.user_id == uuid.UUID(user_id)
        ))
        if chat:
            chat.updated_at = now
        session.commit()
        return _message_dict(row)


def update_message_payload(message_id: str, chat_id: str, user_id: str,
                           payload: dict[str, Any]) -> dict[str, Any] | None:
    with SessionLocal() as session:
        row = session.scalar(select(models.Message).where(
            models.Message.id == uuid.UUID(message_id),
            models.Message.chat_id == uuid.UUID(chat_id),
            models.Message.user_id == uuid.UUID(user_id),
        ))
        if not row:
            return None
        row.payload = payload
        session.commit()
        return _message_dict(row)


# ---------------------------------------------------------------------------
# documents
# ---------------------------------------------------------------------------
def upsert_document(file_hash: str, filename: str, chunks: int, characters: int,
                    user_id: str | None = None) -> None:
    with SessionLocal() as session:
        row = session.get(models.Document, file_hash)
        if row:
            row.filename, row.chunks, row.characters = filename, chunks, characters
        else:
            session.add(models.Document(
                file_hash=file_hash, filename=filename, chunks=chunks, characters=characters,
                user_id=uuid.UUID(user_id) if user_id else None, created_at=utcnow(),
            ))
        session.commit()


def delete_document(file_hash: str) -> None:
    with SessionLocal() as session:
        session.execute(delete(models.Document).where(models.Document.file_hash == file_hash))
        session.commit()


def list_documents() -> list[dict[str, Any]]:
    with SessionLocal() as session:
        return [_document_dict(row) for row in session.scalars(select(models.Document)).all()]
