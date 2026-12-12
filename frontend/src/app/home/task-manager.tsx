"use client";

import { Layers, ListTodo, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Composer, ToolTitle } from "./assistant-views";
import { API_URL } from "./home-data";
import { WorkspaceDialog } from "./home-dialogs";
import { useWorkspace } from "./home-shell";
import { localDate, WORKSPACE_HOST } from "../meetings/notebook-data";
import s from "./home.module.css";

type Task = { id: number; title: string; assignee: string; completed: boolean; created_at: string; due_date: string | null; meeting_id: number | null };
type Editor = { task?: Task; title?: string };
const taskUrl = `${API_URL}/tasks`;

function TaskEditor({ editor, close, saved }: { editor: Editor; close: () => void; saved: (task: Task) => void }) {
  const { meetings } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title")).trim();
    const assignee = String(data.get("assignee")).trim();
    if (!title || !assignee) { setError("Enter a task and assignee."); return; }
    setBusy(true); setError("");
    try {
      const response = await fetch(editor.task ? `${taskUrl}/${editor.task.id}` : taskUrl, {
        method: editor.task ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, assignee, due_date: data.get("due") || null, meeting_id: Number(data.get("meeting")) || null }),
      });
      if (!response.ok) throw new Error("Save failed");
      saved(await response.json());
    } catch { setError("Couldn’t save your task. Check the API and try again."); }
    finally { setBusy(false); }
  }
  return <WorkspaceDialog title={editor.task ? "Edit task" : "New task"} close={busy ? undefined : close}>
    <form className={s.form} onSubmit={submit}>
      <label>Task title<input name="title" required maxLength={240} autoFocus defaultValue={editor.task?.title ?? editor.title} /></label>
      <label>Assignee<input name="assignee" required maxLength={100} defaultValue={editor.task?.assignee ?? WORKSPACE_HOST} /></label>
      <label>Due date<input name="due" type="date" defaultValue={editor.task?.due_date ?? ""} /></label>
      <label>Related meeting<select name="meeting" defaultValue={editor.task?.meeting_id ?? ""}><option value="">None</option>
        {meetings.map(meeting => <option key={meeting.id} value={meeting.id}>{meeting.title}</option>)}</select></label>
      {error && <p role="alert" className={s.error}>{error}</p>}
      <button className={s.primary} disabled={busy}>{busy ? "Saving…" : "Save task"}</button>
    </form>
  </WorkspaceDialog>;
}

export default function TaskManager() {
  const { meetings, pick, connector } = useWorkspace();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [version, setVersion] = useState(0);
  const [mine, setMine] = useState(true);
  const [group, setGroup] = useState("created");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [removing, setRemoving] = useState<Task | null>(null);
  const [pending, setPending] = useState<number>();
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  useEffect(() => {
    const request = new AbortController();
    setState("loading");
    fetch(taskUrl, { cache: "no-store", signal: request.signal }).then(async response => {
      if (!response.ok) throw new Error("Tasks unavailable");
      const rows = await response.json();
      if (!request.signal.aborted) { setTasks(rows); setState("ready"); }
    }).catch(() => { if (!request.signal.aborted) setState("error"); });
    return () => request.abort();
  }, [version]);

  async function change(task: Task, remove: boolean) {
    setPending(task.id); setError("");
    try {
      const response = await fetch(`${taskUrl}/${task.id}`, remove ? { method: "DELETE" } : {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ completed: !task.completed }),
      });
      if (!response.ok) throw new Error("Task update failed");
      if (remove) { setTasks(previous => previous.filter(row => row.id !== task.id)); setRemoving(null); }
      else {
        const saved: Task = await response.json();
        setTasks(previous => previous.map(row => row.id === saved.id ? saved : row));
      }
    } catch { setError("Couldn’t update the task. Try again."); }
    finally { setPending(undefined); }
  }
  const today = localDate(new Date());
  const visible = mine ? tasks.filter(task => task.assignee.toLowerCase() === WORKSPACE_HOST.toLowerCase()) : tasks;
  const buckets = visible.reduce<Record<string, Task[]>>((result, task) => {
    const day = group === "due" ? task.due_date : task.created_at.slice(0, 10);
    const label = group === "status" ? (task.completed ? "Completed" : "Open") : day === today ? "Today" : day ?? "No due date";
    (result[label] ??= []).push(task);
    return result;
  }, {});
  const groups = Object.entries(buckets);
  const matches = visible.filter(task => !task.completed && (question === "Plan my day" ? !task.due_date || task.due_date <= today : task.title.toLowerCase().includes(question.toLowerCase())));
  const newTask = () => setEditor({});
  return <div className={s.toolPage}>
    <ToolTitle icon={ListTodo} title="Task Manager" />
    <div className={s.taskToolbar}>
      <div className={s.switcher} aria-label="Task view" role="group"><button aria-pressed={mine} onClick={() => setMine(true)}>My Tasks</button><button aria-pressed={!mine} onClick={() => setMine(false)}>All Tasks</button></div>
      <label>Group by <select aria-label="Group tasks by" value={group} onChange={event => setGroup(event.target.value)}>
        <option value="created">Created date</option><option value="due">Due date</option><option value="status">Status</option></select></label>
      <button className={s.primary} onClick={newTask}><Plus size={17} /> New task</button>
    </div>
    <div className={s.toolContent}>
      <div className={s.integration}><Layers size={18} /><span>Connect your task tools</span><button className={s.textLink} onClick={() => connector("Task connectors")}>Connectors</button></div>
      {state === "loading" && <p role="status">Loading tasks…</p>}
      {state === "error" && <p role="alert">Couldn’t load tasks. <button className={s.secondary} onClick={() => setVersion(n => n + 1)}>Try again</button></p>}
      {error && !removing && <p role="alert" className={s.error}>{error}</p>}
      {state === "ready" && (groups.length ? groups : [[group === "status" ? "Open" : "Today", []] as [string, Task[]]]).map(([label, records]) =>
        <section key={label} className={s.taskGroup}><h2>{label} <small>{records.length}</small></h2>
          {records.map(task => {
            const meeting = meetings.find(row => row.id === task.meeting_id);
            return <div className={s.taskRow} key={task.id}>
              <input type="checkbox" checked={task.completed} disabled={pending !== undefined} onChange={() => change(task, false)} aria-label={`Complete ${task.title}`} />
              <div data-completed={task.completed}><strong>{task.title}</strong><small>{task.assignee}{task.due_date && ` · Due ${task.due_date}`}</small>
                {meeting && <button className={s.textLink} onClick={() => pick(meeting)}>{meeting.title}</button>}</div>
              <button className={s.iconButton} aria-label={`Edit ${task.title}`} onClick={() => setEditor({ task })}><Pencil size={16} /></button>
              <button className={s.iconButton} aria-label={`Delete ${task.title}`} onClick={() => { setError(""); setRemoving(task); }}><Trash2 size={16} /></button>
            </div>;
          })}
          {!records.length && <button className={s.newRow} onClick={newTask}><Plus size={18} /> Add your first task</button>}
        </section>)}
      {question && <section className={s.answers}><p className={s.question}>{question}</p><p>{matches.length ? "Open tasks" : "No matching open tasks."}</p>
        {matches.length > 0 && <ul>{matches.map(task => <li key={task.id}>{task.title}</li>)}</ul>}</section>}
    </div>
    <div className={s.bottom}><div className={s.suggestions}><button className={s.secondary} onClick={() => setQuestion("Plan my day")}>Plan my day</button><button className={s.secondary} onClick={newTask}>Add a to-do</button></div>
      <Composer label="Find open tasks or type “Add …”" submit={text => {
        const addition = /^add (?:a task:?\s+)?(.+)/i.exec(text);
        if (addition) setEditor({ title: addition[1].slice(0, 240) });
        else setQuestion(text);
      }} /></div>
    {editor && <TaskEditor editor={editor} close={() => setEditor(null)} saved={task => {
      setTasks(previous => editor.task ? previous.map(row => row.id === task.id ? task : row) : [task, ...previous]);
      if (task.assignee.toLowerCase() !== WORKSPACE_HOST.toLowerCase()) setMine(false);
      if (state !== "ready") setVersion(value => value + 1);
      setEditor(null);
    }} />}
    {removing && <WorkspaceDialog title="Delete task" close={pending ? undefined : () => setRemoving(null)}><p>Delete “{removing.title}”?</p>
      {error && <p role="alert" className={s.error}>{error}</p>}<div className={s.emptyActions}>
        <button className={s.secondary} disabled={!!pending} onClick={() => setRemoving(null)}>Cancel</button>
        <button className={s.primary} disabled={!!pending} onClick={() => change(removing, true)}>Delete task</button>
      </div></WorkspaceDialog>}
  </div>;
}
