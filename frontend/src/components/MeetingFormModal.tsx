"use client";

import { X, Plus, Trash2, Calendar, Clock, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Meeting } from "../types";
import { API_URL } from "../utils";
import { useToast } from "./Toast";

type Props = {
  meeting?: Meeting | null;
  onClose: () => void;
  onSaved: (m: Meeting) => void;
};

export default function MeetingFormModal({ meeting, onClose, onSaved }: Props) {
  const { toast } = useToast();
  const isEdit = !!meeting;

  const [title, setTitle] = useState(meeting?.title ?? "");
  const [date, setDate] = useState(() => {
    try {
      return meeting ? new Date(meeting.meeting_date).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16);
    } catch { return new Date().toISOString().slice(0, 16); }
  });
  const [durationMin, setDurationMin] = useState(
    meeting ? String(Math.round((meeting.duration_seconds ?? 0) / 60)) : "30"
  );
  const [participantInput, setParticipantInput] = useState("");
  const [participants, setParticipants] = useState<string[]>(
    meeting?.participants?.map((p) => p.name) ?? []
  );
  const [summary, setSummary] = useState(meeting?.summary ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function addParticipant() {
    const name = participantInput.trim();
    if (name && !participants.includes(name)) {
      setParticipants((prev) => [...prev, name]);
      setParticipantInput("");
    }
  }

  function removeParticipant(name: string) {
    setParticipants((prev) => prev.filter((p) => p !== name));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!(title ?? "").trim()) { setError("Title is required."); return; }
    setSaving(true);
    setError("");
    try {
      const body = {
        title: (title ?? "").trim(),
        meeting_date: new Date(date).toISOString(),
        duration_seconds: Math.round(Number(durationMin || "0") * 60),
        summary: (summary ?? "").trim(),
        overview: "",
        participant_names: participants,
      };
      const url = isEdit ? `${API_URL}/meetings/${meeting!.id}` : `${API_URL}/meetings`;
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await res.text());
      const saved: Meeting = await res.json();
      toast(isEdit ? "Meeting updated." : "Meeting created.", "success");
      onSaved(saved);
      onClose();
    } catch (err: any) {
      setError(err.message ?? "Something went wrong.");
      toast("Failed to save meeting.", "error");
    } finally {
      setSaving(false);
    }
  }

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isEdit ? "Edit meeting" : "New meeting"}</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit}>
          <div className="form-field">
            <label>Meeting title <span className="required">*</span></label>
            <input
              className="form-input"
              placeholder="e.g. Q4 planning, customer call…"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label><Calendar size={12} /> Date &amp; time</label>
              <input
                className="form-input"
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label><Clock size={12} /> Duration (minutes)</label>
              <input
                className="form-input"
                type="number"
                min={1}
                max={480}
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
              />
            </div>
          </div>

          <div className="form-field">
            <label><Users size={12} /> Participants</label>
            <div className="participant-input-row">
              <input
                className="form-input"
                placeholder="Add participant name…"
                value={participantInput}
                onChange={(e) => setParticipantInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addParticipant(); } }}
              />
              <button type="button" className="ff-outline-button sm" onClick={addParticipant}>
                <Plus size={13} />Add
              </button>
            </div>
            {participants.length > 0 && (
              <div className="participant-tags">
                {participants.map((name) => (
                  <span key={name} className="participant-tag">
                    {name}
                    <button type="button" onClick={() => removeParticipant(name)} aria-label={`Remove ${name}`}>
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="form-field">
            <label>Summary <span className="form-hint">(optional)</span></label>
            <textarea
              className="form-input form-textarea"
              placeholder="Brief description of what this meeting covers…"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={3}
            />
          </div>

          {error && <p className="form-error">{error}</p>}

          <div className="modal-footer">
            <button type="button" className="ff-outline-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="ff-primary-button" disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save changes" : "Create meeting"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
