"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { KeyRound, Mail, Pencil, Plus, RefreshCw, Save, ShieldAlert, ShieldCheck, Trash2, X } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { AdminButton } from "@/components/admin/AdminButton";
import { AdminCard } from "@/components/admin/AdminCard";
import { AdminHeader, AdminStatCard } from "@/components/admin/AdminHeader";
import { AdminInput, AdminSelect } from "@/components/admin/AdminInput";
import { AdminBadge } from "@/components/admin/AdminTable";
import api from "@/lib/apiClient";

type AdminAccount = {
  id: string;
  name?: string;
  email: string;
  role: "super_admin" | "admin";
  lastLogin?: string;
  createdAt?: string;
};

function getErrorMessage(error: unknown, fallback: string) {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

function formatDate(value?: string) {
  if (!value) return "Never";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return `${date.toISOString().slice(0, 10)} ${date.toISOString().slice(11, 16)} UTC`;
}

async function fetchAdminAccounts() {
  const [adminsResponse, currentAdminResponse] = await Promise.all([
    api.get<AdminAccount[]>("/admin"),
    api.get<AdminAccount>("/admin/me"),
  ]);
  return {
    admins: adminsResponse.data.filter((admin) => admin.id !== currentAdminResponse.data.id),
    currentAdmin: currentAdminResponse.data,
  };
}

export default function ManageAdminsPage() {
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [savingId, setSavingId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [creating, setCreating] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [currentAdmin, setCurrentAdmin] = useState<AdminAccount | null>(null);
  const [myName, setMyName] = useState("");
  const [savingMyName, setSavingMyName] = useState(false);
  const [newRole, setNewRole] = useState<"admin" | "super_admin">("admin");
  const [currentPassword, setCurrentPassword] = useState("");
  const [myNewPassword, setMyNewPassword] = useState("");
  const [confirmMyNewPassword, setConfirmMyNewPassword] = useState("");
  const [changingOwnPassword, setChangingOwnPassword] = useState(false);
  const [passwordCode, setPasswordCode] = useState("");
  const [otpNewPassword, setOtpNewPassword] = useState("");
  const [confirmOtpNewPassword, setConfirmOtpNewPassword] = useState("");
  const [passwordCodeSent, setPasswordCodeSent] = useState(false);
  const [requestingPasswordCode, setRequestingPasswordCode] = useState(false);
  const [changingPasswordWithCode, setChangingPasswordWithCode] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAdmins = useCallback(async () => {
    try {
      const accounts = await fetchAdminAccounts();
      setAdmins(accounts.admins);
      setCurrentAdmin(accounts.currentAdmin);
      setMyName(accounts.currentAdmin.name || "");
      setAccessDenied(false);
      setError("");
    } catch (requestError: unknown) {
      const isForbidden =
        isAxiosError(requestError) && requestError.response?.status === 403;
      setAccessDenied(isForbidden);
      setError(
        isForbidden
          ? "Only a super admin can manage administrator accounts."
          : getErrorMessage(requestError, "Could not load administrator accounts.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchAdminAccounts()
      .then((accounts) => {
        if (!active) return;
        setAdmins(accounts.admins);
        setCurrentAdmin(accounts.currentAdmin);
        setMyName(accounts.currentAdmin.name || "");
        setAccessDenied(false);
        setError("");
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        const isForbidden =
          isAxiosError(requestError) && requestError.response?.status === 403;
        setAccessDenied(isForbidden);
        setError(
          isForbidden
            ? "Only a super admin can manage administrator accounts."
            : getErrorMessage(requestError, "Could not load administrator accounts.")
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const cancelEdit = () => {
    setEditingId("");
    setEmail("");
    setName("");
    setPassword("");
  };

  const startEdit = (admin: AdminAccount) => {
    setEditingId(admin.id);
    setEmail(admin.email);
    setName(admin.name || "");
    setPassword("");
    setError("");
    setSuccess("");
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingId) return;

    setSavingId(editingId);
    setError("");
    setSuccess("");
    const update: { email: string; name: string; password?: string } = {
      email: email.trim(),
      name: name.trim(),
    };
    if (password.trim()) update.password = password.trim();

    try {
      const response = await api.patch<{ admin: AdminAccount; message: string }>(
        `/admin/${editingId}`,
        update
      );
      setAdmins((current) =>
        current.map((admin) => (admin.id === editingId ? response.data.admin : admin))
      );
      setSuccess(response.data.message || "Admin account updated.");
      cancelEdit();
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, "Could not update this admin account."));
    } finally {
      setSavingId("");
    }
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreating(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.post<{ admin: AdminAccount; message: string }>("/admin", {
        email: newEmail.trim(),
        name: newName.trim(),
        password: newPassword,
        role: newRole,
      });
      setAdmins((current) => [response.data.admin, ...current]);
      setSuccess(response.data.message || "Admin account created.");
      setNewEmail("");
      setNewName("");
      setNewPassword("");
      setNewRole("admin");
      setIsAddOpen(false);
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, "Could not create this admin account."));
    } finally {
      setCreating(false);
    }
  };

  const handleSaveMyName = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingMyName(true);
    setError("");
    setSuccess("");
    try {
      const response = await api.patch<AdminAccount>("/admin/me", { name: myName.trim() });
      setCurrentAdmin(response.data);
      setMyName(response.data.name || "");
      setSuccess("Your display name was updated.");
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, "Could not update your display name."));
    } finally {
      setSavingMyName(false);
    }
  };

  const handleChangeOwnPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (myNewPassword !== confirmMyNewPassword) {
      setError("The new passwords do not match.");
      return;
    }

    setChangingOwnPassword(true);
    setError("");
    setSuccess("");
    try {
      const response = await api.patch<{ message: string }>("/admin/me/password", {
        currentPassword,
        newPassword: myNewPassword,
      });
      setCurrentPassword("");
      setMyNewPassword("");
      setConfirmMyNewPassword("");
      setSuccess(response.data.message || "Your password was changed successfully.");
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, "Could not change your password."));
    } finally {
      setChangingOwnPassword(false);
    }
  };

  const handleRequestPasswordCode = async () => {
    setRequestingPasswordCode(true);
    setError("");
    setSuccess("");
    try {
      const response = await api.post<{ message: string }>("/admin/me/password-code");
      setPasswordCodeSent(true);
      setPasswordCode("");
      setSuccess(response.data.message || "A verification code was sent to your admin email.");
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, "Could not send a password verification code."));
    } finally {
      setRequestingPasswordCode(false);
    }
  };

  const handleChangePasswordWithCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (otpNewPassword !== confirmOtpNewPassword) {
      setError("The new passwords do not match.");
      return;
    }

    setChangingPasswordWithCode(true);
    setError("");
    setSuccess("");
    try {
      const response = await api.patch<{ message: string }>("/admin/me/password/otp", {
        code: passwordCode,
        newPassword: otpNewPassword,
      });
      setPasswordCode("");
      setOtpNewPassword("");
      setConfirmOtpNewPassword("");
      setPasswordCodeSent(false);
      setSuccess(response.data.message || "Your password was changed successfully.");
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, "Could not change your password."));
    } finally {
      setChangingPasswordWithCode(false);
    }
  };

  const handleDelete = async (admin: AdminAccount) => {
    if (!window.confirm(`Remove admin access for ${admin.email}? This cannot be undone.`)) {
      return;
    }

    setDeletingId(admin.id);
    setError("");
    setSuccess("");
    try {
      const response = await api.delete<{ message: string }>(`/admin/${admin.id}`);
      setAdmins((current) => current.filter((entry) => entry.id !== admin.id));
      if (editingId === admin.id) cancelEdit();
      setSuccess(response.data.message || "Admin account removed.");
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, "Could not remove this admin account."));
    } finally {
      setDeletingId("");
    }
  };

  return (
    <AdminLayout>
      <AdminHeader
        title="Manage Admins"
        description="Update another admin's email, set a new password, or remove their access."
        icon={ShieldCheck}
        badge="Super admin"
        badgeColor="indigo"
        stats={<AdminStatCard label="Admin accounts" value={admins.length} />}
        actions={
          <div className="flex flex-wrap gap-2">
            <AdminButton
              type="button"
              size="sm"
              variant="outline"
              icon={RefreshCw}
              isLoading={loading}
              onClick={() => {
                setLoading(true);
                setError("");
                void loadAdmins();
              }}
            >
              Refresh
            </AdminButton>
            <AdminButton
              type="button"
              size="sm"
              icon={Plus}
              disabled={loading || accessDenied}
              onClick={() => {
                setIsAddOpen((open) => !open);
                setError("");
                setSuccess("");
              }}
            >
              Add admin
            </AdminButton>
          </div>
        }
      />

      {error && (
        <div
          role="alert"
          className={`mb-4 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${
            accessDenied
              ? "border-amber-200 bg-amber-50 text-amber-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {accessDenied && <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{error}</span>
        </div>
      )}

      {success && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {success}
        </p>
      )}

      {!loading && !accessDenied && !editingId && (
        <AdminCard className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Your admin identity</h2>
            <p className="mt-1 text-xs text-slate-500">
              This name appears beside your email in the activity logs.
            </p>
          </div>
          <form onSubmit={handleSaveMyName} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <AdminInput
              label="Display name"
              maxLength={80}
              required
              value={myName}
              onChange={(event) => setMyName(event.target.value)}
              placeholder={currentAdmin?.email}
            />
              <AdminButton type="submit" size="sm" icon={Save} isLoading={savingMyName}>
              Save name
            </AdminButton>
          </form>
        </AdminCard>
      )}

      {!loading && !accessDenied && !editingId && (
        <AdminCard className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Your account password</h2>
            <p className="mt-1 text-xs text-slate-500">
              Confirm your current password before setting a new one.
            </p>
          </div>
          <form onSubmit={handleChangeOwnPassword} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <AdminInput
                label="Current password"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
              <AdminInput
                label="New password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                required
                value={myNewPassword}
                onChange={(event) => setMyNewPassword(event.target.value)}
              />
              <AdminInput
                label="Confirm new password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                required
                value={confirmMyNewPassword}
                onChange={(event) => setConfirmMyNewPassword(event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] text-slate-500">
                Use at least 12 characters; passwords are limited to 72 UTF-8 bytes.
              </p>
              <AdminButton type="submit" size="sm" icon={KeyRound} isLoading={changingOwnPassword}>
                Change my password
              </AdminButton>
            </div>
          </form>
          <div className="mt-5 border-t border-slate-200 pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Use an email verification code</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Send a one-time code to your super-admin email if you cannot use your current password.
                </p>
              </div>
              <AdminButton
                type="button"
                size="sm"
                variant="outline"
                icon={Mail}
                isLoading={requestingPasswordCode}
                onClick={() => void handleRequestPasswordCode()}
              >
                {passwordCodeSent ? "Resend code" : "Send email code"}
              </AdminButton>
            </div>

            {passwordCodeSent && (
              <form onSubmit={handleChangePasswordWithCode} className="mt-4 space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <AdminInput
                    label="6-digit email code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    value={passwordCode}
                    onChange={(event) => setPasswordCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  />
                  <AdminInput
                    label="New password"
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    maxLength={72}
                    required
                    value={otpNewPassword}
                    onChange={(event) => setOtpNewPassword(event.target.value)}
                  />
                  <AdminInput
                    label="Confirm new password"
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    maxLength={72}
                    required
                    value={confirmOtpNewPassword}
                    onChange={(event) => setConfirmOtpNewPassword(event.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[11px] text-slate-500">
                    The code expires in 10 minutes and can be used once.
                  </p>
                  <AdminButton type="submit" icon={KeyRound} isLoading={changingPasswordWithCode}>
                    Change password
                  </AdminButton>
                </div>
              </form>
            )}
          </div>
        </AdminCard>
      )}

      {isAddOpen && !loading && !accessDenied && (
        <AdminCard className="mb-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 shadow-sm sm:p-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Create an admin account</h2>
            <p className="mt-1 text-xs text-slate-500">
              New accounts can be regular admins or super admins.
            </p>
          </div>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-4">
              <AdminInput
                label="Display name"
                maxLength={80}
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
              />
              <AdminInput
                label="Email"
                type="email"
                autoComplete="email"
                maxLength={254}
                required
                value={newEmail}
                onChange={(event) => setNewEmail(event.target.value)}
              />
              <div className="space-y-1">
                <AdminInput
                  label="Temporary password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={72}
                  required
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                />
                <p className="flex items-center gap-1 text-[11px] text-slate-500">
                  <KeyRound className="h-3 w-3" />
                  At least 12 characters; 72 UTF-8 bytes maximum.
                </p>
              </div>
              <AdminSelect
                label="Access level"
                options={[
                  { label: "Admin", value: "admin" },
                  { label: "Super admin", value: "super_admin" },
                ]}
                value={newRole}
                onChange={(event) => setNewRole(event.target.value as "admin" | "super_admin")}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <AdminButton type="submit" isLoading={creating}>
                Create account
              </AdminButton>
              <AdminButton
                type="button"
                variant="secondary"
                disabled={creating}
                onClick={() => setIsAddOpen(false)}
              >
                Cancel
              </AdminButton>
            </div>
          </form>
        </AdminCard>
      )}

      {accessDenied ? (
        <AdminCard>
          <p className="text-sm text-slate-600">
            This page is restricted to super admins. Your account has not been changed.
          </p>
        </AdminCard>
      ) : loading ? (
        <AdminCard>
          <p className="text-sm font-medium text-slate-500">Loading admin accounts…</p>
        </AdminCard>
      ) : admins.length === 0 ? (
        <AdminCard>
          <p className="text-sm font-medium text-slate-500">
            There are no other admin accounts to manage.
          </p>
        </AdminCard>
      ) : (
        <div>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Access directory</p>
              <h2 className="mt-1 text-lg font-black tracking-tight text-slate-950">Other administrators</h2>
            </div>
            <p className="text-xs text-slate-500">Manage roles and access</p>
          </div>
          <div className="space-y-3">
          {admins.map((admin) => (
            <AdminCard key={admin.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-200 hover:shadow-md sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="break-all text-sm font-bold text-slate-900">
                      {admin.name || admin.email}
                    </h2>
                    <AdminBadge color={admin.role === "super_admin" ? "indigo" : "slate"}>
                      {admin.role === "super_admin" ? "Super admin" : "Admin"}
                    </AdminBadge>
                  </div>
                  {admin.name && <p className="mt-1 break-all text-xs text-slate-500">{admin.email}</p>}
                  <p className="mt-1 text-xs text-slate-500">
                    Last login: {formatDate(admin.lastLogin)}
                    {admin.createdAt && ` · Created: ${formatDate(admin.createdAt)}`}
                  </p>
                </div>
                {admin.role === "admin" && (
                  <div className="flex shrink-0 gap-2">
                    <AdminButton
                      type="button"
                      size="sm"
                      variant="outline"
                      icon={Pencil}
                      disabled={Boolean(savingId || deletingId || creating)}
                      onClick={() => startEdit(admin)}
                    >
                      Edit
                    </AdminButton>
                    <AdminButton
                      type="button"
                      size="sm"
                      variant="danger"
                      icon={Trash2}
                      isLoading={deletingId === admin.id}
                      disabled={Boolean(savingId || creating || (deletingId && deletingId !== admin.id))}
                      onClick={() => void handleDelete(admin)}
                    >
                      Remove
                    </AdminButton>
                  </div>
                )}
              </div>

              {admin.role === "admin" && editingId === admin.id && (
                <form
                  onSubmit={handleSave}
                  className="space-y-4 border-t border-slate-100 pt-4"
                >
                  <div className="grid gap-4 md:grid-cols-3">
                    <AdminInput
                      label="Display name"
                      maxLength={80}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                    />
                    <AdminInput
                      label="Admin email"
                      type="email"
                      autoComplete="email"
                      maxLength={254}
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                    <div className="space-y-1">
                      <AdminInput
                        label="New password (optional)"
                        type="password"
                        autoComplete="new-password"
                        minLength={12}
                        maxLength={72}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder="Leave blank to keep the current password"
                      />
                      <p className="flex items-center gap-1 text-[11px] text-slate-500">
                        <KeyRound className="h-3 w-3" />
                        At least 12 characters; 72 UTF-8 bytes maximum.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <AdminButton
                      type="submit"
                      icon={Save}
                      isLoading={savingId === admin.id}
                      disabled={Boolean(deletingId)}
                    >
                      Save changes
                    </AdminButton>
                    <AdminButton
                      type="button"
                      variant="secondary"
                      icon={X}
                      disabled={Boolean(savingId || deletingId)}
                      onClick={cancelEdit}
                    >
                      Cancel
                    </AdminButton>
                  </div>
                </form>
              )}
            </AdminCard>
          ))}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
