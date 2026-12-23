import os
import tempfile
from typing import Any, List, Literal

from fastapi import Depends, FastAPI, File, HTTPException, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import auth
import chat_model
import rag
import store

app = FastAPI(title="Dialogram API")

origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Auth (JWT in httpOnly cookies + rotating refresh token)
# ---------------------------------------------------------------------------
class SignupRequest(BaseModel):
    email: str = Field(min_length=3, max_length=200)
    password: str = Field(min_length=8, max_length=200)
    display_name: str = Field(default="", max_length=80)


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=200)
    password: str = Field(min_length=1, max_length=200)


@app.post("/api/auth/signup", status_code=201)
def signup(body: SignupRequest, response: Response):
    try:
        user = store.create_user(body.email, body.password, body.display_name)
    except ValueError as e:
        raise HTTPException(409, str(e))
    return {"user": auth.start_session(response, user)}


@app.post("/api/auth/login")
def login(body: LoginRequest, response: Response):
    user = store.get_user_by_email(body.email)
    if not user or not store.verify_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Invalid email or password")
    return {"user": auth.start_session(response, user)}


@app.post("/api/auth/refresh")
def refresh(request: Request, response: Response):
    return {"user": auth.rotate_session(request, response)}


@app.post("/api/auth/logout")
def logout(request: Request, response: Response):
    auth.end_session(request, response)
    return {"ok": True}


@app.get("/api/auth/me")
def me(user: dict = Depends(auth.get_current_user)):
    return {"user": auth.public_user(user)}


# ---------------------------------------------------------------------------
# Chats & messages (all scoped to the JWT user identity)
# ---------------------------------------------------------------------------
class CreateChatRequest(BaseModel):
    title: str = Field(default="New chat", max_length=120)


class RenameChatRequest(BaseModel):
    title: str = Field(min_length=1, max_length=120)


class SendMessageRequest(BaseModel):
    chat_id: str | None = None
    content: str = Field(min_length=1, max_length=50000)


def _owned_chat(chat_id: str, user_id: str) -> dict:
    chat = store.get_chat(chat_id, user_id)
    if not chat:
        raise HTTPException(404, "Chat not found")
    return chat


@app.get("/api/chats")
def list_chats(q: str = "", user: dict = Depends(auth.get_current_user)):
    return {"chats": store.list_chats(user["id"], q)}


@app.post("/api/chats", status_code=201)
def create_chat(body: CreateChatRequest, user: dict = Depends(auth.get_current_user)):
    return {"chat": store.create_chat(user["id"], body.title.strip() or "New chat")}


@app.get("/api/chats/{chat_id}")
def get_chat(chat_id: str, user: dict = Depends(auth.get_current_user)):
    chat = _owned_chat(chat_id, user["id"])
    return {"chat": chat, "messages": store.list_messages(chat_id, user["id"])}


@app.patch("/api/chats/{chat_id}")
def rename_chat(chat_id: str, body: RenameChatRequest, user: dict = Depends(auth.get_current_user)):
    _owned_chat(chat_id, user["id"])
    return {"chat": store.update_chat(chat_id, user["id"], title=body.title.strip())}


@app.delete("/api/chats/{chat_id}")
def delete_chat(chat_id: str, user: dict = Depends(auth.get_current_user)):
    _owned_chat(chat_id, user["id"])
    store.delete_chat(chat_id, user["id"])
    return {"ok": True}


@app.post("/api/chats/messages")
def send_message(body: SendMessageRequest, user: dict = Depends(auth.get_current_user)):
    content = body.content.strip()
    if not content:
        raise HTTPException(400, "Message cannot be empty")
    if not any(char.isalnum() for char in content):
        raise HTTPException(400, "Message needs at least one word or number")
    chat = store.create_chat(user["id"]) if not body.chat_id else _owned_chat(body.chat_id, user["id"])
    user_message = store.add_message(chat["id"], user["id"], "user", content)

    history = store.list_messages(chat["id"], user["id"])
    try:
        result = chat_model.generate_chat_reply(history)
    except Exception as e:
        detail = str(e)
        error_message = store.add_message(chat["id"], user["id"], "error", detail)
        raise HTTPException(
            502,
            {"detail": f"Model request failed: {detail}", "chat": chat,
             "user_message": user_message, "error_message": error_message},
        )

    assistant_message = store.add_message(
        chat["id"], user["id"], "assistant", result["reply"], result["payload"]
    )
    new_title = chat["title"] if chat["title"] not in ("", "New chat") else store.derive_title(
        result["title"] or result["summary"] or content
    )
    updated = store.update_chat(
        chat["id"],
        user["id"],
        title=new_title,
        summary=result["summary"] or result["reply"][:200],
        transcript=(chat.get("transcript", "") + f"\n{content}").strip(),
    )
    return {"chat": updated or chat, "user_message": user_message, "assistant_message": assistant_message}


class SaveDiagramRequest(BaseModel):
    data: dict[str, Any]


@app.patch("/api/chats/{chat_id}/messages/{message_id}/diagrams/{kind}")
def save_diagram(
    chat_id: str,
    message_id: str,
    kind: Literal["usecase", "class"],
    body: SaveDiagramRequest,
    user: dict = Depends(auth.get_current_user),
):
    _owned_chat(chat_id, user["id"])
    matches = [
        m for m in store.list_messages(chat_id, user["id"])
        if m["id"] == message_id and m["role"] == "assistant"
    ]
    if not matches:
        raise HTTPException(404, "Assistant message not found")
    payload = dict(matches[0].get("payload") or {})
    diagrams = dict(payload.get("diagrams") or {})
    diagrams[kind] = body.data
    payload["diagrams"] = diagrams
    updated = store.update_message_payload(message_id, chat_id, user["id"], payload)
    return {"payload": updated["payload"] if updated else payload}


# ---------------------------------------------------------------------------
# Existing RAG / analysis endpoints
# ---------------------------------------------------------------------------
class Question(BaseModel):
    text: str = Field(min_length=3, max_length=2000)


class TranscriptRequest(BaseModel):
    text: str = Field(min_length=20, max_length=50000)
    language: str = Field(default="English", max_length=40)
    output: str = Field(default="Stories - Use Case", max_length=80)


@app.post("/api/analyze")
def analyze(request: TranscriptRequest):
    try:
        return rag.analyze_transcript(request.text, request.language, request.output)
    except RuntimeError as e:
        raise HTTPException(500, str(e))
    except Exception as e:
        raise HTTPException(502, f"Model request failed: {e}")


@app.post("/api/ingest")
def ingest(files: List[UploadFile] = File(...), user: dict | None = Depends(auth.get_optional_user)):
    results = []
    for f in files:
        data = f.file.read()
        with tempfile.TemporaryDirectory() as tmp:
            try:
                path = os.path.join(tmp, os.path.basename(f.filename))
                ok = {"ok": True, **rag.ingest_file(f.filename, data, path)}
                store.upsert_document(
                    ok["file_hash"], ok["filename"], ok["chunks"], ok["characters"],
                    user["id"] if user else None,
                )
                results.append(ok)
            except ValueError as e:
                results.append({"ok": False, "filename": f.filename, "error": str(e)})
            except Exception as e:
                results.append({"ok": False, "filename": f.filename, "error": f"Unexpected error: {e}"})
    return results


@app.get("/api/documents")
def documents():
    return rag.list_documents()


@app.delete("/api/documents/{file_hash}")
def remove(file_hash: str):
    rag.delete_document(file_hash)
    store.delete_document(file_hash)
    return {"ok": True}


@app.post("/api/ask")
def ask(q: Question):
    if not rag.list_documents():
        raise HTTPException(400, "Your library is empty. Upload a book or PDF first.")
    try:
        return rag.ask(q.text)
    except RuntimeError as e:
        raise HTTPException(500, str(e))
    except Exception as e:
        raise HTTPException(502, f"Model request failed: {e}")


@app.get("/")
def index():
    return {"name": "Dialogram API", "status": "ok", "docs": "/docs"}


@app.get("/api/health")
def health():
    return {"status": "ok"}
