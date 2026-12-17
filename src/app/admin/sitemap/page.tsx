"use client";

import { useEffect, useState } from "react";
import {
  FolderTree,
  Settings,
  Users2,
  Building2,
  ArrowRight,
  Camera,
  Calendar,
  Briefcase,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import api from "@/lib/apiClient";
import type { ICollege } from "@/types";
import AdminLayout from "@/components/AdminLayout";
import { AdminHeader } from "@/components/admin/AdminHeader";

export default function AdminSitemapPage() {
  const [colleges, setColleges] = useState<ICollege[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchColleges = async () => {
      try {
        const res = await api.get<ICollege[]>("/colleges");
        setColleges(res.data || []);
      } catch (error) {
        console.error("Error fetching colleges for admin sitemap:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchColleges();
  }, []);

  const adminSections = [
    {
      title: "Content & Assets",
      icon: Building2,
      links: [
        { name: "Colleges Directory", path: "/colleges/admin", desc: "Manage IIITs and their details" },
        { name: "Global Events", path: "/events/admin", desc: "Create and update events" },
        { name: "Platform Gallery", path: "/admin/gallery", desc: "Review and manage site images" },
        { name: "Opportunities Desk", path: "/admin/opportunities", desc: "Post and review career opportunities" },
      ],
    },
    {
      title: "Users & Community",
      icon: Users2,
      links: [
        { name: "Team Directory", path: "/team/admin", desc: "Manage core team members" },
        { name: "Network Legacy", path: "/legacy/admin", desc: "Approve legacy/alumni submissions" },
        { name: "Alumni Applications", path: "/alumni/admin", desc: "Approve and manage alumni accounts" },
        { name: "Student Discuss", path: "/discuss/admin", desc: "Moderate student discussions" },
      ],
    },
    {
      title: "System & Operations",
      icon: Settings,
      links: [
        { name: "Placement Records", path: "/placement/admin", desc: "Update placement stats" },
        { name: "System Notifications", path: "/admin/notifications", desc: "Broadcast app notifications" },
        { name: "System Logs", path: "/admin/logs", desc: "View administrative activity logs" },
        { name: "Platform Analytics", path: "/admin/stats", desc: "View real-time traffic and database stats" },
      ],
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-5">
        <AdminHeader
          title="Admin Sitemap"
          description="A centralized overview of the administrative workflow and management routes."
          badge="Workflow overview"
          icon={FolderTree}
        />

        <div className="grid gap-6 lg:grid-cols-3">
          {adminSections.map((section) => (
            <section key={section.title} className="border-t border-slate-200 pt-3">
              <div className="mb-1 flex items-center gap-2">
                <section.icon size={16} className="text-indigo-600" />
                <h2 className="text-sm font-semibold text-slate-900">{section.title}</h2>
              </div>
              <nav className="divide-y divide-slate-200">
                {section.links.map((link) => (
                  <Link
                    key={link.path}
                    href={link.path}
                    className="group flex items-start justify-between gap-3 py-3"
                  >
                    <span>
                      <span className="block text-sm font-medium text-slate-800 transition-colors group-hover:text-indigo-700">
                        {link.name}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">{link.desc}</span>
                    </span>
                    <ArrowRight
                      size={15}
                      className="mt-0.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600"
                    />
                  </Link>
                ))}
              </nav>
            </section>
          ))}
        </div>

        <section className="border-t border-slate-200 pt-3">
          <div className="mb-3 flex items-center gap-2 border-b border-slate-200 pb-2">
            <Building2 size={16} className="text-indigo-600" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Detailed college management</h2>
              <p className="mt-0.5 text-xs text-slate-500">Direct administrative workflows for individual IIITs.</p>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <div className="h-7 w-7 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
            </div>
          ) : colleges.length > 0 ? (
            <div className="divide-y-2 divide-slate-200 border-y border-slate-200">
              {colleges.map((college) => {
                const encodeName = encodeURIComponent(college.name);

                return (
                  <div key={college._id} className="flex flex-col gap-3 px-3 py-3 lg:flex-row lg:items-center">
                    <h3 className="text-sm font-bold text-slate-900 lg:w-1/4">{college.name}</h3>
                    <nav className="grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:ml-auto lg:w-3/4 lg:grid-cols-4">
                      <Link href={`/colleges/admin?college=${encodeName}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-indigo-700">
                        <Building2 size={14} className="text-indigo-600" /> Manage Details & Clubs
                      </Link>
                      <Link href={`/admin/gallery?college=${encodeName}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-indigo-700">
                        <Camera size={14} className="text-sky-600" /> Manage Gallery
                      </Link>
                      <Link href={`/events/admin?college=${encodeName}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-indigo-700">
                        <Calendar size={14} className="text-amber-600" /> Manage Events
                      </Link>
                      <Link href={`/placement/admin?college=${encodeName}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-indigo-700">
                        <Briefcase size={14} className="text-emerald-600" /> Manage Placements
                      </Link>
                    </nav>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
              <AlertCircle size={16} />
              No colleges found in the system to manage.
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
