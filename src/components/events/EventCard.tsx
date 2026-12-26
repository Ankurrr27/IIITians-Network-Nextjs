"use client";
import React from "react";
import type { IEvent } from "@/types";
import { Calendar, Check, ExternalLink, Pencil, Trash2, X } from "lucide-react";

interface EventCardProps {
  event: IEvent;
  onEdit?: (event: IEvent) => void;
  onDelete?: (id: string) => void;
  onStatusChange?: (id: string, status: "approved" | "rejected") => void;
}

const FALLBACK_BANNER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='200' viewBox='0 0 400 200'><rect width='400' height='200' fill='%23f1f5f9'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='16' fill='%2394a3b8'>No Event Banner</text></svg>";

export default function EventCard({ event, onEdit, onDelete, onStatusChange }: EventCardProps) {
  const bannerUrl = event.banner?.url || FALLBACK_BANNER;
  const eventDate = new Date(event.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/5 transition duration-300 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-950/10">
      <div className="relative h-44 w-full flex-shrink-0 overflow-hidden bg-slate-100 sm:h-48">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bannerUrl} alt={event.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
        {event.type && <span className="absolute left-3 top-3 rounded-full border border-white/60 bg-white/95 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] text-indigo-700 shadow-sm">{event.type}</span>}
        {event.status && event.status !== "approved" && <span className={`absolute right-3 top-3 rounded-full border px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] shadow-sm backdrop-blur-sm ${event.status === "pending" ? "border-amber-200 bg-amber-50/95 text-amber-800" : "border-rose-200 bg-rose-50/95 text-rose-800"}`}>{event.status}</span>}
        <div className="absolute bottom-0 left-0 right-0 p-4"><h3 className="max-w-[94%] text-lg font-extrabold leading-tight !text-white drop-shadow-sm line-clamp-2">{event.title}</h3></div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-indigo-700"><Calendar className="h-3.5 w-3.5" />{eventDate}</span>
          {event.collegeName && <span className="text-slate-300">•</span>}
          {event.collegeName && <span className="font-semibold text-slate-500">{event.collegeName}</span>}
        </div>
        {event.clubName && <p className="mt-2 text-xs font-bold text-sky-700">{event.clubName}</p>}
        {event.description && <p className="mt-3 text-sm leading-5.5 text-slate-600 line-clamp-3">{event.description}</p>}

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
          {event.link ? (
            <a
              href={event.link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-700"
            >
              Open link <ExternalLink className="h-2.5 w-2.5" />
            </a>
          ) : (
            <div />
          )}

          {(onEdit || onDelete || onStatusChange) && (
            <div className="flex items-center gap-1.5">
              {onStatusChange && event.status === "pending" && (
                <>
                  <button onClick={() => onStatusChange(event._id, "approved")} className="ui-icon-button h-7 w-7 border-emerald-100 bg-emerald-50 text-emerald-600 hover:bg-emerald-100" title="Approve Event"><Check size={12} /></button>
                  <button onClick={() => onStatusChange(event._id, "rejected")} className="ui-icon-button h-7 w-7 border-rose-100 bg-rose-50 text-rose-600 hover:bg-rose-100" title="Reject Event"><X size={12} /></button>
                </>
              )}
              {onEdit && (
                <button
                  onClick={() => onEdit(event)}
                  className="ui-icon-button h-7 w-7"
                  title="Edit Event"
                >
                  <Pencil size={12} />
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => onDelete(event._id)}
                  className="ui-icon-button h-7 w-7 border-rose-100 bg-rose-50 text-rose-600 hover:bg-rose-100"
                  title="Delete Event"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          )}
          </div>
        </div>
    </article>
  );
}

