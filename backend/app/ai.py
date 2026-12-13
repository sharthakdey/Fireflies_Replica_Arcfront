"""
Groq-powered AI features for Meetly.

Two capabilities:
1. analyze_transcript  — given raw pasted text, extract structured meeting data
2. chat_about_meeting  — answer a question using meeting transcript + metadata as context
"""

from __future__ import annotations

import json
import os
from typing import Any

from groq import Groq

# ── Client ─────────────────────────────────────────────────────────────────────

def _client() -> Groq:
    key = os.getenv("GROQ_API_KEY", "")
    if not key or key == "your_groq_api_key_here":
        raise ValueError("GROQ_API_KEY is not set. Add it to backend/.env")
    return Groq(api_key=key)

MODEL = "openai/gpt-oss-20b"   # fast, large context — good for transcript analysis
CHAT_MODEL = "openai/gpt-oss-20b"  # lighter model for chat, lower latency


# ── 1. Transcript analysis ─────────────────────────────────────────────────────

ANALYZE_SYSTEM = """
You are a meeting intelligence assistant. Given raw transcript text, extract structured meeting data.

Return ONLY valid JSON with this exact shape — no markdown, no explanation, just the JSON object:

{
  "title": "string — inferred meeting title",
  "meeting_date": "ISO 8601 datetime string or null if unknown",
  "duration_minutes": integer or null,
  "participants": ["list", "of", "speaker", "names"],
  "summary": "2-4 sentence summary of what was discussed and decided",
  "overview": "1 sentence high-level overview",
  "action_items": [
    {"text": "action description", "assignee": "person name or null"}
  ],
  "topics": [
    {"title": "topic title", "start_seconds": number}
  ],
  "transcript_lines": [
    {"speaker_name": "Name", "text": "what they said", "start_seconds": number, "end_seconds": number}
  ]
}

Rules:
- For transcript_lines: parse every speaker turn. If timestamps are present (e.g. [00:01:23] or 0:01) extract them as seconds. If not, estimate evenly across duration.
- For topics: identify 3-7 natural chapter breaks in the conversation.
- For action_items: extract every explicit task, commitment, or follow-up with its owner if mentioned.
- For participants: list every unique speaker name you see.
- Do not invent information not present in the transcript.
"""

def analyze_transcript(raw_text: str) -> dict[str, Any]:
    """Call Groq to parse raw transcript text into structured meeting data."""
    client = _client()
    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": ANALYZE_SYSTEM},
            {"role": "user", "content": f"Parse this transcript:\n\n{raw_text[:12000]}"},  # ~12k char limit
        ],
        temperature=0.1,
        max_tokens=4096,
        response_format={"type": "json_object"},
    )
    text = response.choices[0].message.content or "{}"
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        # Try to extract JSON from the response if wrapped in markdown
        import re
        m = re.search(r"\{[\s\S]+\}", text)
        return json.loads(m.group()) if m else {}


# ── 2. Meeting chat ────────────────────────────────────────────────────────────

CHAT_SYSTEM = """
You are Fred, an AI meeting assistant for Meetly. You have access to meeting transcripts, summaries, action items, and participant information.

Answer the user's question based ONLY on the meeting context provided. Be specific — quote relevant parts, name people, reference exact decisions or action items.

If the answer isn't in the provided context, say so clearly rather than guessing.

Keep answers concise but complete. Use bullet points for lists of action items or decisions.
Format: plain text. No markdown headers. Keep it conversational.
"""

def build_meeting_context(meetings_data: list[dict]) -> str:
    """Build a compact text context from one or more meetings."""
    parts = []
    for m in meetings_data:
        lines = [f"MEETING: {m.get('title', 'Untitled')}"]
        lines.append(f"Date: {m.get('meeting_date', 'Unknown')}")
        lines.append(f"Duration: {m.get('duration_seconds', 0) // 60} minutes")
        participants = [p.get("name", "") for p in m.get("participants", [])]
        if participants:
            lines.append(f"Participants: {', '.join(participants)}")
        if m.get("summary"):
            lines.append(f"Summary: {m['summary']}")
        action_items = m.get("action_items", [])
        if action_items:
            lines.append("Action items:")
            for a in action_items:
                status = "✓" if a.get("completed") else "○"
                assignee = f" (@{a['assignee']})" if a.get("assignee") else ""
                lines.append(f"  {status} {a['text']}{assignee}")
        topics = m.get("topics", [])
        if topics:
            lines.append(f"Topics: {', '.join(t['title'] for t in topics)}")
        transcript = m.get("transcript_lines", [])
        if transcript:
            lines.append("Transcript excerpt:")
            # Include up to 60 lines to stay within context window
            for t in transcript[:60]:
                speaker = t.get("speaker_name", "?")
                text = t.get("text", "")
                lines.append(f"  {speaker}: {text}")
        parts.append("\n".join(lines))
    return "\n\n---\n\n".join(parts)


def chat_about_meetings(question: str, meetings_data: list[dict]) -> str:
    """Answer a question about one or more meetings using Groq."""
    client = _client()
    context = build_meeting_context(meetings_data)
    response = client.chat.completions.create(
        model=CHAT_MODEL,
        messages=[
            {"role": "system", "content": CHAT_SYSTEM},
            {"role": "user", "content": f"Meeting context:\n\n{context}\n\n---\n\nQuestion: {question}"},
        ],
        temperature=0.3,
        max_tokens=1024,
    )
    return response.choices[0].message.content or "I couldn't find an answer in the meeting notes."
