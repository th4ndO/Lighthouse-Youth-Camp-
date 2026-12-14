"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { Status } from "@/components/admin/form";
import type { AdminState } from "@/lib/admin/state";
import { SESSION_TYPE_LABEL } from "@/lib/programme";
import { formatTime, cn } from "@/lib/utils";

type Item = { id: string; starts_at: string; ends_at: string; title: string; type: string; speaker: string | null; venue: string | null; is_updated: boolean };

/**
 * One day's sessions. Drag to reorder (desktop) or use the arrow buttons
 * (phones, keyboards). Saving re-packs the times on the server.
 */
export function DayList({
  items, reorder, remove,
}: {
  items: Item[];
  reorder: (ids: string[]) => Promise<AdminState>;
  remove: (id: string) => Promise<AdminState>;
}) {
  const [list, setList] = useState(items);
  const [dragId, setDragId] = useState<string | null>(null);
  const [state, setState] = useState<AdminState>({});
  const [pending, start] = useTransition();
  useEffect(() => setList(items), [items]);

  const save = (next: Item[]) => {
    setList(next);
    start(async () => setState(await reorder(next.map((i) => i.id))));
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= list.length || from === to) return;
    const next = [...list];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    save(next);
  };

  return (
    <div>
      <ol className="space-y-2" aria-busy={pending}>
        {list.map((s, i) => (
          <li
            key={s.id}
            draggable
            onDragStart={(e) => {
              setDragId(s.id);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const from = list.findIndex((x) => x.id === dragId);
              if (from >= 0) move(from, i);
              setDragId(null);
            }}
            onDragEnd={() => setDragId(null)}
            className={cn("flex items-center gap-2 rounded-2xl bg-white p-3", dragId === s.id && "opacity-50")}
          >
            <GripVertical aria-hidden className="hidden size-5 shrink-0 cursor-grab text-teal/50 lg:block" />
            <div className="min-w-0 grow">
              <p className="text-sm font-semibold">
                {formatTime(s.starts_at)}–{formatTime(s.ends_at)} · {SESSION_TYPE_LABEL[s.type]}
                {s.is_updated && <span className="ml-2 rounded-full bg-coral-deep px-2 py-0.5 text-white">Updated</span>}
              </p>
              <Link href={`/admin/programme/${s.id}`} className="block truncate text-lg font-semibold underline">{s.title}</Link>
              {(s.speaker || s.venue) && <p className="truncate text-sm">{[s.speaker, s.venue].filter(Boolean).join(" · ")}</p>}
            </div>
            <div className="flex shrink-0 gap-1">
              <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0 || pending} aria-label={`Move ${s.title} earlier`} className="flex size-11 items-center justify-center rounded-full border-2 border-teal/25 disabled:opacity-30">
                <ArrowUp aria-hidden className="size-5" />
              </button>
              <button type="button" onClick={() => move(i, i + 1)} disabled={i === list.length - 1 || pending} aria-label={`Move ${s.title} later`} className="flex size-11 items-center justify-center rounded-full border-2 border-teal/25 disabled:opacity-30">
                <ArrowDown aria-hidden className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!confirm(`Delete "${s.title}"?`)) return;
                  setList(list.filter((x) => x.id !== s.id));
                  start(async () => setState(await remove(s.id)));
                }}
                className="hidden min-h-11 rounded-full px-3 font-semibold underline sm:block"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-2 min-h-6"><Status state={pending ? { ok: "Saving…" } : state} /></div>
    </div>
  );
}
