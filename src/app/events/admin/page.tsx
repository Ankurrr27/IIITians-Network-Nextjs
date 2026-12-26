"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  Plus,
} from "lucide-react";
import api from "@/lib/apiClient";
import AdminLayout from "@/components/AdminLayout";
import type { IEvent } from "@/types";
import EventCard from "@/components/events/EventCard";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminButton } from "@/components/admin/AdminButton";

// Import modular form component
import AddEventForm from "@/components/events/AddEventForm";

export default function EventsAdminPage() {
  const [events, setEvents] = useState<IEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ totalPages: 1 });
  const [refreshKey, setRefreshKey] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<IEvent | null>(null);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    let active = true;
    const fetchEvents = async () => {
      try {
        const res = await api.get("/events", {
          params: {
            page: currentPage,
            limit: itemsPerPage,
            search,
            sortBy,
            status: "all",
          },
        });
        if (!active) return;
        if (res.data && Array.isArray(res.data)) {
          setEvents(res.data);
          setPagination({ totalPages: Math.ceil(res.data.length / itemsPerPage) || 1 });
        } else if (res.data) {
          setEvents(res.data.events || []);
          setPagination(res.data.pagination || { totalPages: 1 });
        }
      } catch (err) {
        if (active) console.error("Could not load events:", err);
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchEvents();
    return () => {
      active = false;
    };
  }, [currentPage, itemsPerPage, refreshKey, search, sortBy]);

  const handleSearchChange = (value: string) => {
    setLoading(true);
    setCurrentPage(1);
    setSearch(value);
  };

  const handleSortChange = (value: string) => {
    setLoading(true);
    setCurrentPage(1);
    setSortBy(value);
  };

  const handleSuccess = () => {
    setEditingEvent(null);
    setShowForm(false);
    setLoading(true);
    setRefreshKey((current) => current + 1);
  };

  const handleEdit = (event: IEvent) => {
    setEditingEvent(event);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this event permanently?")) return;
    try {
      await api.delete(`/events/${id}`);
      setEvents((prev) => prev.filter((e) => e._id !== id));
      setEditingEvent(null);
      setShowForm(false);
      setLoading(true);
      setRefreshKey((current) => current + 1);
    } catch (err) {
      console.error("Failed to delete event:", err);
      alert("Failed to delete event.");
    }
  };

  const handleStatusChange = async (id: string, status: "approved" | "rejected") => {
    try {
      const formData = new FormData();
      formData.append("status", status);
      const response = await api.patch(`/events/${id}`, formData, { headers: { "Content-Type": "multipart/form-data" } });
      setEvents((current) => current.map((event) => event._id === id ? response.data : event));
    } catch (error) {
      console.error("Failed to update event status:", error);
      alert("Failed to update event status.");
    }
  };

  const totalPages = pagination.totalPages || 1;

  return (
    <AdminLayout>
      <div className="space-y-4">
        <AdminHeader
          title="Event Management"
          description="Add, configure, and coordinate community events, hackathons, and webinars across campuses."
          badge="Events"
          icon={Calendar}
          actions={
            <AdminButton
              size="sm"
              icon={Plus}
              onClick={() => {
                setEditingEvent(null);
                setShowForm(true);
              }}
            >
              Add Campus Event
            </AdminButton>
          }
        />

        {/* Filters */}
        <section className="flex flex-col gap-2 border-y border-slate-200 py-2 md:flex-row md:items-center md:justify-between">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search by title, description, or college name..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-sky-50/70 px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div className="flex items-center gap-3">
            <select
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
              className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </section>

        {/* Inline Edit/Add Form */}
        {showForm && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 p-3 sm:p-6"
            role="presentation"
            onClick={() => setShowForm(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="event-form-title"
              className="max-h-[92vh] w-full max-w-3xl overflow-y-auto bg-white p-4 shadow-2xl sm:p-6"
              onClick={(event) => event.stopPropagation()}
            >
              <AddEventForm
                editingEvent={editingEvent}
                onSuccess={handleSuccess}
                onCancel={() => {
                  setEditingEvent(null);
                  setShowForm(false);
                }}
              />
            </div>
          </div>
        )}

        {/* Loading Spinner / Grid View */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onStatusChange={handleStatusChange}
              />
            ))}
            {events.length === 0 && (
              <p className="col-span-3 py-10 text-center text-sm font-semibold text-slate-400">
                No events found matching your current query.
              </p>
            )}
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-6">
            <button
              onClick={() => {
                setLoading(true);
                setCurrentPage((prev) => Math.max(1, prev - 1));
              }}
              disabled={currentPage === 1}
              className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              Previous
            </button>
            <div className="text-xs font-bold text-slate-500">
              Page <span className="text-indigo-600 font-extrabold">{currentPage}</span> of {totalPages}
            </div>
            <button
              onClick={() => {
                setLoading(true);
                setCurrentPage((prev) => Math.min(totalPages, prev + 1));
              }}
              disabled={currentPage === totalPages}
              className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
