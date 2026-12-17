"use client";
import { createContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/apiClient";

export interface AdminIdentity {
  email: string;
  role: "super_admin" | "admin";
}

export const AdminIdentityContext = createContext<AdminIdentity | null>(null);

export default function RequireAdmin({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [identity, setIdentity] = useState<AdminIdentity | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("adminToken");
    if (!token) { router.replace("/admin"); return; }
    api.get<AdminIdentity>("/admin/me")
      .then((response) => {
        setIdentity(response.data);
        setAuthorized(true);
        setChecking(false);
      })
      .catch(() => { localStorage.removeItem("adminToken"); router.replace("/admin"); });
  }, [router]);

  if (checking) return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
    </div>
  );

  if (!authorized) return null;
  return (
    <AdminIdentityContext.Provider value={identity}>
      {children}
    </AdminIdentityContext.Provider>
  );
}
