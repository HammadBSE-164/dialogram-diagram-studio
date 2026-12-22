"""File-backed implementation of backend/schema.sql.

Stores the exact same tables/columns in a single JSON file with atomic writes,
so the API works without Docker or a running database server. Swap this module
for SQLAlchemy models in backend/models.py when connecting PostgreSQL.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import threading
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")
DATA_FILE = Path(os.getenv("STORE_PATH", str(BASE_DIR / "data" / "store.json")))
_LOCK = threading.RLock()
_TABLES = ("users", "refresh_tokens", "chats", "messages", "documents")
_PBKDF2_ITERATIONS = 200_000


def utcnow_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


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


def _empty_data() -> dict[str, list[dict[str, Any]]]:
    return {table: [] for table in _TABLES}


def _load() -> dict[str, list[dict[str, Any]]]:
    if not DATA_FILE.exists():
        return _empty_data()
    try:
        raw = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return _empty_data()
    data = _empty_data()
    for table in _TABLES:
        if isinstance(raw.get(table), list):
            data[table] = [dict(row) for row in raw[table] if isinstance(row, dict)]
    return data


def _save(data: dict[str, list[dict[str, Any]]]) -> None:
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    tmp = DATA_FILE.with_suffix(DATA_FILE.suffix + ".tmp")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, DATA_FILE)


def derive_title(text: str, fallback: str = "New chat") -> str:
    """Create a short sidebar chat name from the model summary or first message."""
    cleaned = " ".join((text or "").split())
    if not cleaned:
        return fallback
    first_sentence = cleaned.split(". ")[0].split(".")[0].strip(" .!?")
    if len(first_sentence) < 3:
        first_sentence = cleaned
    if len(first_sentence) > 56:
        first_sentence = first_sentence[:56].rsplit(" ", 1)[0].rstrip(" ,.;:") + "…"
    return first_sentence[0].upper() + first_sentence[1:] if first_sentence else fallback


# ---------------------------------------------------------------------------
# users
# ---------------------------------------------------------------------------
def create_user(email: str, password: str, display_name: str = "") -> dict[str, Any]:
    normalized = email.strip().lower()
    with _LOCK:
        data = _load()
        if any(u["email"].lower() == normalized for u in data["users"]):
            raise ValueError("An account with this email already exists")
        now = utcnow_iso()
        row = {
            "id": new_id(),
            "email": normalized,
            "password_hash": hash_password(password),
            "display_name": display_name.strip(),
            "created_at": now,
            "updated_at": now,
        }
        data["users"].append(row)
        _save(data)
        return dict(row)


def get_user_by_email(email: str) -> dict[str, Any] | None:
    normalized = email.strip().lower()
    with _LOCK:
        for row in _load()["users"]:
            if row["email"].lower() == normalized:
                return dict(row)
    return None


def get_user_by_id(user_id: str) -> dict[str, Any] | None:
    with _LOCK:
        for row in _load()["users"]:
            if row["id"] == user_id:
                return dict(row)
    return None


# ---------------------------------------------------------------------------
# refresh_tokens
# ---------------------------------------------------------------------------
def create_refresh_token(user_id: str, token_hash: str, expires_at: datetime) -> dict[str, Any]:
    with _LOCK:
        data = _load()
        row = {
            "id": new_id(),
            "user_id": user_id,
            "token_hash": token_hash,
            "expires_at": expires_at.isoformat().replace("+00:00", "Z"),
            "revoked_at": None,
            "created_at": utcnow_iso(),
        }
        data["refresh_tokens"].append(row)
        _save(data)
        return dict(row)


def get_refresh_token(token_hash: str) -> dict[str, Any] | None:
    with _LOCK:
        for row in _load()["refresh_tokens"]:
            if row["token_hash"] == token_hash:
                return dict(row)
    return None


def revoke_refresh_token(token_hash: str) -> None:
    with _LOCK:
        data = _load()
        for row in data["refresh_tokens"]:
            if row["token_hash"] == token_hash:
                row["revoked_at"] = utcnow_iso()
        _save(data)


def revoke_all_refresh_tokens(user_id: str) -> None:
    with _LOCK:
        data = _load()
        now = utcnow_iso()
        for row in data["refresh_tokens"]:
            if row["user_id"] == user_id and not row["revoked_at"]:
                row["revoked_at"] = now
        _save(data)


def active_refresh_token_count(user_id: str) -> int:
    with _LOCK:
        data = _load()
        now = utcnow_iso()
        return sum(
            1
            for row in data["refresh_tokens"]
            if row["user_id"] == user_id and not row["revoked_at"] and row["expires_at"] > now
        )


def prune_refresh_tokens(user_id: str, max_active: int) -> None:
    with _LOCK:
        data = _load()
        now = utcnow_iso()
        active = sorted(
            [r for r in data["refresh_tokens"] if r["user_id"] == user_id and not r["revoked_at"] and r["expires_at"] > now],
            key=lambda r: r["created_at"],
        )
        for row in active[:-max_active] if max_active > 0 else active:
            row["revoked_at"] = now
        if active:
            _save(data)


def parse_iso(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


# ---------------------------------------------------------------------------
# chats
# ---------------------------------------------------------------------------
def list_chats(user_id: str, query: str = "") -> list[dict[str, Any]]:
    needle = query.strip().lower()
    with _LOCK:
        rows = [
            dict(row)
            for row in _load()["chats"]
            if row["user_id"] == user_id and not row.get("deleted_at")
        ]
    if needle:
        rows = [row for row in rows if needle in (row["title"] + " " + row["summary"]).lower()]
    return sorted(rows, key=lambda row: row["updated_at"], reverse=True)


def create_chat(user_id: str, title: str = "New chat") -> dict[str, Any]:
    now = utcnow_iso()
    row = {
        "id": new_id(),
        "user_id": user_id,
        "title": title,
        "summary": "",
        "transcript": "",
        "created_at": now,
        "updated_at": now,
        "deleted_at": None,
    }
    with _LOCK:
        data = _load()
        data["chats"].append(row)
        _save(data)
    return dict(row)


def get_chat(chat_id: str, user_id: str) -> dict[str, Any] | None:
    with _LOCK:
        for row in _load()["chats"]:
            if row["id"] == chat_id and row["user_id"] == user_id and not row.get("deleted_at"):
                return dict(row)
    return None


def update_chat(chat_id: str, user_id: str, **fields: Any) -> dict[str, Any] | None:
    allowed = {"title", "summary", "transcript"}
    with _LOCK:
        data = _load()
        for row in data["chats"]:
            if row["id"] == chat_id and row["user_id"] == user_id and not row.get("deleted_at"):
                for key, value in fields.items():
                    if key in allowed:
                        row[key] = value
                row["updated_at"] = utcnow_iso()
                _save(data)
                return dict(row)
    return None


def delete_chat(chat_id: str, user_id: str) -> bool:
    with _LOCK:
        data = _load()
        for row in data["chats"]:
            if row["id"] == chat_id and row["user_id"] == user_id and not row.get("deleted_at"):
                row["deleted_at"] = utcnow_iso()
                _save(data)
                return True
    return False


# ---------------------------------------------------------------------------
# messages
# ---------------------------------------------------------------------------
def list_messages(chat_id: str, user_id: str) -> list[dict[str, Any]]:
    if get_chat(chat_id, user_id) is None:
        return []
    with _LOCK:
        rows = [
            dict(row)
            for row in _load()["messages"]
            if row["chat_id"] == chat_id and row["user_id"] == user_id
        ]
    return sorted(rows, key=lambda row: row["created_at"])


def add_message(
    chat_id: str,
    user_id: str,
    role: str,
    content: str,
    payload: dict[str, Any] | None = None,
) -> dict[str, Any]:
    now = utcnow_iso()
    row = {
        "id": new_id(),
        "chat_id": chat_id,
        "user_id": user_id,
        "role": role,
        "content": content,
        "payload": payload or {},
        "created_at": now,
    }
    with _LOCK:
        data = _load()
        data["messages"].append(row)
        for chat in data["chats"]:
            if chat["id"] == chat_id and chat["user_id"] == user_id:
                chat["updated_at"] = now
                break
        _save(data)
    return dict(row)


def update_message_payload(
    message_id: str, chat_id: str, user_id: str, payload: dict[str, Any]
) -> dict[str, Any] | None:
    with _LOCK:
        data = _load()
        for row in data["messages"]:
            if row["id"] == message_id and row["chat_id"] == chat_id and row["user_id"] == user_id:
                row["payload"] = payload
                _save(data)
                return dict(row)
    return None


# ---------------------------------------------------------------------------
# documents (metadata for ChromaDB ingestion)
# ---------------------------------------------------------------------------
def upsert_document(file_hash: str, filename: str, chunks: int, characters: int, user_id: str | None = None) -> None:
    with _LOCK:
        data = _load()
        for row in data["documents"]:
            if row["file_hash"] == file_hash:
                row.update({"filename": filename, "chunks": chunks, "characters": characters})
                _save(data)
                return
        data["documents"].append(
            {
                "file_hash": file_hash,
                "filename": filename,
                "chunks": chunks,
                "characters": characters,
                "user_id": user_id,
                "created_at": utcnow_iso(),
            }
        )
        _save(data)


def delete_document(file_hash: str) -> None:
    with _LOCK:
        data = _load()
        data["documents"] = [row for row in data["documents"] if row["file_hash"] != file_hash]
        _save(data)


def list_documents() -> list[dict[str, Any]]:
    with _LOCK:
        return [dict(row) for row in _load()["documents"]]
