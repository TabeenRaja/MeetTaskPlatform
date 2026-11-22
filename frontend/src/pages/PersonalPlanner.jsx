import "../styles/meettask-workspaces.css";
import { useEffect, useMemo, useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { useAuth } from "../auth";

const readTodos = (key) => {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch { return []; }
};

export default function PersonalPlanner() {
  const { user } = useAuth();
  const key = `meettask.personal-todos.${user?.id ?? user?.username ?? "account"}`;
  const [items, setItems] = useState(() => readTodos(key));
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [filter, setFilter] = useState("all");
  useEffect(() => { setItems(readTodos(key)); }, [key]);
  const update = (next) => {
    setItems(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage unavailable */ }
  };
  const add = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    update([{ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, title: title.trim(), due, done: false }, ...items]);
    setTitle(""); setDue("");
  };
  const visible = useMemo(() => items.filter(i => filter === "all" || (filter === "done" ? i.done : !i.done)), [items, filter]);
  const remaining = items.filter(i => !i.done).length;
  return (
    <div className="mt-ws-refresh mx-auto max-w-4xl space-y-6 pb-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="font-mono text-xs uppercase tracking-widest text-[#205F99]">My workspace</p><h1 className="mt-2 text-2xl font-semibold text-slate-900">Personal planner</h1><p className="mt-1 text-sm text-slate-500">Your own to-dos, separate from team meetings and assigned tasks.</p></div>
          <span className="rounded-xl bg-[#EAF4FC] px-4 py-2 text-sm font-semibold text-[#205F99]">{remaining} remaining</span>
        </div>
        <form onSubmit={add} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input aria-label="Personal to-do" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#2585BB]" value={title} onChange={e=>setTitle(e.target.value)} placeholder="What do you need to do?" maxLength={180} required />
          <input aria-label="Due date (optional)" type="date" className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#2585BB]" value={due} onChange={e=>setDue(e.target.value)} />
          <button type="submit" className="flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-[#164B7D]"><Plus size={16} /> Add to-do</button>
        </form>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold text-slate-900">My to-dos</h2><div className="flex gap-2">{["all","open","done"].map(f=><button key={f} type="button" onClick={()=>setFilter(f)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${filter===f ? "bg-[#DDEDF9] text-[#205F99]" : "text-slate-500 hover:bg-slate-100"}`}>{f === "open" ? "Pending" : f === "done" ? "Completed" : "All"}</button>)}</div></div>
        {visible.length === 0 ? <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">No to-dos here yet.</div> : <div className="space-y-2">{visible.map(item=><div key={item.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><button type="button" onClick={()=>update(items.map(x=>x.id===item.id?{...x,done:!x.done}:x))} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${item.done ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-400"}`} aria-label={item.done?"Mark pending":"Mark complete"}>{item.done && <Check size={17}/>}</button><div className="min-w-0 flex-1"><p className={`break-words text-sm font-medium ${item.done?"text-slate-400 line-through":"text-slate-800"}`}>{item.title}</p>{item.due && <p className="text-xs text-slate-500">Due {item.due}</p>}</div><button type="button" aria-label="Delete to-do" onClick={()=>update(items.filter(x=>x.id!==item.id))} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={17}/></button></div>)}</div>}
      </section>
    </div>
  );
}
