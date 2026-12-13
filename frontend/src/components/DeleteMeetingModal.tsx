"use client";

import { Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Meeting } from "../types";
import { API_URL } from "../utils";
import { useToast } from "./Toast";

type Props = {
  meeting: Meeting;
  onClose: () => void;
  onDeleted: (id: number) => void;
};

export default function DeleteMeetingModal({ meeting, onClose, onDeleted }: Props) {
  const { toast } = useToast();
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`${API_URL}/meetings/${meeting.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast("Meeting deleted.", "success");
      onDeleted(meeting.id);
      onClose();
    } catch {
      toast("Failed to delete meeting.", "error");
    } finally {
      setDeleting(false);
    }
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal--sm" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Delete meeting</h2>
          <button className="modal-close" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body">
          <div className="delete-warning">
            <div className="delete-icon"><Trash2 size={22} /></div>
            <p>
              Are you sure you want to delete <strong>&ldquo;{meeting.title}&rdquo;</strong>?
              This will permanently remove the meeting, its transcript, action items, and all associated data.
            </p>
          </div>
          <div className="modal-footer">
            <button className="ff-outline-button" onClick={onClose}>Cancel</button>
            <button className="ff-danger-button" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete meeting"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
