"""Conversational model step: takes stored chat history, returns reply + structured artifacts."""

from __future__ import annotations

import json
from typing import Any

import rag

SYSTEM_PROMPT = (
    "You are Dialogram, a friendly software requirements analyst. "
    "Answer the user conversationally and help turn interviews, notes, and questions into "
    "user stories, use cases, and class diagrams. Use only information supported by the "
    "conversation or the supplied reference snippets; ask a clarifying question when needed.\n"
    "Return valid JSON with this exact structure:\n"
    '{"reply":"2-6 sentence conversational answer in plain text",'
    '"title":"3-6 word short title for this chat",'
    '"summary":"one concise sentence summarizing the conversation so far",'
    '"stories":["As a ..."],"attention":["question to confirm"],'
    '"actors":[{"id":"actor-id","label":"Actor"}],'
    '"usecases":[{"id":"usecase-id","label":"Use case"}],'
    '"usecase_edges":[{"source":"actor-id","target":"usecase-id","label":""}],'
    '"classes":[{"id":"class-id","label":"Class"}],'
    '"class_edges":[{"source":"class-id","target":"class-id","label":"relationship"}]}\n'
    "Use short unique lowercase kebab-case IDs. When the conversation is casual or has no "
    "system requirements yet, return empty arrays for stories, actors, usecases, classes, and edges. "
    "Produce at most 12 stories, 8 actors, 12 use cases, and 10 classes."
)


def _library_context(query: str) -> tuple[str, list[dict[str, Any]]]:
    """Retrieve relevant snippets only if the user has ingested documents."""
    try:
        if not rag.col.get(include=["metadatas"], limit=1)["metadatas"]:
            return "", []
        hits = rag.retrieve([query])[: rag.TOP_K]
        relevant = [h for h in hits if h.get("similarity", 0) >= rag.MIN_SIMILARITY]
        if not relevant:
            return "", []
        lines = [
            f"[{i + 1}] {h['source']} ({h['location']}): {h['text'][:900]}"
            for i, h in enumerate(relevant)
        ]
        sources = [{"source": h["source"], "location": h["location"]} for h in relevant]
        return "\n".join(lines), sources
    except Exception:
        return "", []


def _build_diagrams(result: dict[str, Any]) -> dict[str, Any] | None:
    def nodes(key: str) -> list[dict[str, Any]]:
        items = result.get(key)
        return [x for x in items if isinstance(x, dict) and x.get("id") and x.get("label")] if isinstance(items, list) else []

    actors = nodes("actors")
    usecases = nodes("usecases")
    classes = nodes("classes")
    if not (actors or usecases or classes):
        return None
    usecase_nodes = rag._diagram_nodes(actors, "actor", 0, 1) + rag._diagram_nodes(usecases, "usecase", 230, 3)
    usecase_ids = {node["id"] for node in usecase_nodes}
    class_nodes = rag._diagram_nodes(classes, "class", 0, 3)
    class_ids = {node["id"] for node in class_nodes}
    return {
        "usecase": {
            "nodes": usecase_nodes,
            "edges": rag._diagram_edges(result.get("usecase_edges", []), usecase_ids, "u"),
        },
        "class": {
            "nodes": class_nodes,
            "edges": rag._diagram_edges(result.get("class_edges", []), class_ids, "c"),
        },
    }


def generate_chat_reply(messages: list[dict[str, Any]]) -> dict[str, Any]:
    """Generate an answer from the conversation history stored in the DB."""
    recent = [m for m in messages if m.get("role") in ("user", "assistant")][-12:]
    if not recent:
        raise ValueError("Cannot generate a reply for an empty conversation")

    last_user = next((m["content"] for m in reversed(recent) if m["role"] == "user"), "")
    context, sources = _library_context(last_user)

    transcript = "\n".join(
        f"{'User' if m['role'] == 'user' else 'Dialogram'}: {str(m.get('content', ''))[:4000]}"
        for m in recent
    )
    if context:
        transcript = f"Reference snippets from the user's library:\n{context}\n\nConversation:\n{transcript}"

    result = rag.chat_json([
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": transcript},
    ])
    if not isinstance(result, dict):
        raise ValueError("Model did not return a JSON object")

    def text_list(key: str) -> list[str]:
        items = result.get(key)
        return [str(x).strip() for x in items if isinstance(x, str) and x.strip()] if isinstance(items, list) else []

    summary = str(result.get("summary") or "").strip()
    diagrams = _build_diagrams(result)
    stories = text_list("stories")
    attention = text_list("attention")

    return {
        "reply": str(result.get("reply") or summary or "Done.").strip(),
        "title": str(result.get("title") or "").strip(),
        "summary": summary,
        "payload": {
            "summary": summary,
            "stories": stories,
            "attention": attention,
            "actor_count": len(_actors_from(result)),
            "diagrams": diagrams,
            "sources": sources,
        },
    }


def _actors_from(result: dict[str, Any]) -> list[Any]:
    items = result.get("actors")
    return [x for x in items if isinstance(x, dict) and x.get("id") and x.get("label")] if isinstance(items, list) else []
