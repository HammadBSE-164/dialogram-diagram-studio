"""JSON Web Token (JWT) identity via httpOnly cookies + refresh token rotation.

Uses only the Python standard library so no extra auth packages are required.
Set JWT_SECRET in backend/.env before deploying to production.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

from dotenv import load_dotenv
from fastapi import HTTPException, Request, Response

import store

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))
SECRET = os.getenv("JWT_SECRET", "").encode("utf-8") or b"dialogram-dev-only-change-me-in-env"
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"
ACCESS_COOKIE = "dialogram_access"
REFRESH_COOKIE = "dialogram_refresh"
ACCESS_TTL = timedelta(minutes=60)
REFRESH_TTL = timedelta(days=30)
MAX_ACTIVE_SESSIONS = 10


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def sign_jwt(payload: dict[str, Any]) -> str:
    header = _b64url_encode(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    body = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode())
    signing_input = f"{header}.{body}".encode("ascii")
    signature = _b64url_encode(hmac.new(SECRET, signing_input, hashlib.sha256).digest())
    return f"{header}.{body}.{signature}"


def verify_jwt(token: str) -> dict[str, Any]:
    try:
        header_b64, body_b64, sig_b64 = token.split(".")
        signing_input = f"{header_b64}.{body_b64}".encode("ascii")
        expected = hmac.new(SECRET, signing_input, hashlib.sha256).digest()
        if not hmac.compare_digest(expected, _b64url_decode(sig_b64)):
            raise ValueError("Bad signature")
        header = json.loads(_b64url_decode(header_b64))
        if header.get("alg") != "HS256":
            raise ValueError("Unsupported algorithm")
        payload = json.loads(_b64url_decode(body_b64))
        if float(payload.get("exp", 0)) <= datetime.now(timezone.utc).timestamp():
            raise ValueError("Token expired")
        if not payload.get("sub"):
            raise ValueError("Missing subject")
        return payload
    except (ValueError, KeyError, TypeError, json.JSONDecodeError) as exc:
        raise HTTPException(401, "Invalid or expired session") from exc


def public_user(row: dict[str, Any]) -> dict[str, Any]:
    return {"id": row["id"], "email": row["email"], "display_name": row["display_name"]}


def _set_cookies(response: Response, access: str, refresh: str) -> None:
    response.set_cookie(
        ACCESS_COOKIE, access, httponly=True, secure=COOKIE_SECURE, samesite="lax",
        max_age=int(ACCESS_TTL.total_seconds()), path="/",
    )
    response.set_cookie(
        REFRESH_COOKIE, refresh, httponly=True, secure=COOKIE_SECURE, samesite="lax",
        max_age=int(REFRESH_TTL.total_seconds()), path="/",
    )


def _issue_refresh(user_id: str) -> str:
    token = secrets.token_urlsafe(48)
    store.create_refresh_token(
        user_id=user_id,
        token_hash=hashlib.sha256(token.encode("utf-8")).hexdigest(),
        expires_at=datetime.now(timezone.utc) + REFRESH_TTL,
    )
    # Prune oldest sessions if a user accumulates too many active devices.
    store.prune_refresh_tokens(user_id, MAX_ACTIVE_SESSIONS)
    return token


def start_session(response: Response, user: dict[str, Any]) -> dict[str, Any]:
    access = sign_jwt(
        {
            "sub": user["id"],
            "email": user["email"],
            "iat": int(datetime.now(timezone.utc).timestamp()),
            "exp": int((datetime.now(timezone.utc) + ACCESS_TTL).timestamp()),
            "type": "access",
        }
    )
    refresh = _issue_refresh(user["id"])
    _set_cookies(response, access, refresh)
    return public_user(user)


def rotate_session(request: Request, response: Response) -> dict[str, Any]:
    refresh = request.cookies.get(REFRESH_COOKIE)
    if not refresh:
        raise HTTPException(401, "No refresh session")
    token_hash = hashlib.sha256(refresh.encode("utf-8")).hexdigest()
    row = store.get_refresh_token(token_hash)
    if not row or row["revoked_at"] or store.parse_iso(row["expires_at"]) <= datetime.now(timezone.utc):
        raise HTTPException(401, "Refresh session expired")
    user = store.get_user_by_id(row["user_id"])
    if not user:
        raise HTTPException(401, "User not found")
    store.revoke_refresh_token(token_hash)
    return start_session(response, user)


def end_session(request: Request, response: Response) -> None:
    refresh = request.cookies.get(REFRESH_COOKIE)
    if refresh:
        store.revoke_refresh_token(hashlib.sha256(refresh.encode("utf-8")).hexdigest())
    response.delete_cookie(ACCESS_COOKIE, path="/")
    response.delete_cookie(REFRESH_COOKIE, path="/")


def get_current_user(request: Request) -> dict[str, Any]:
    token = request.cookies.get(ACCESS_COOKIE)
    if not token:
        raise HTTPException(401, "Not authenticated")
    payload = verify_jwt(token)
    if payload.get("type") != "access":
        raise HTTPException(401, "Invalid token type")
    user = store.get_user_by_id(str(payload["sub"]))
    if not user:
        raise HTTPException(401, "User not found")
    return user


def get_optional_user(request: Request) -> dict[str, Any] | None:
    try:
        return get_current_user(request)
    except HTTPException:
        return None
