"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowUp,
  BadgeCheck,
  CalendarPlus,
  Eye,
  LogIn,
  Link as LinkIcon,
  LogOut,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Save,
  X,
  UserCircle,
  UserPlus,
} from "lucide-react";
import api from "@/lib/apiClient";
import AddEventForm from "@/components/events/AddEventForm";
import type { IDiscussAccount, IDiscussPost } from "@/types";

function ProfilePostCard({ post, account, canEdit, onEditAccount }: { post: IDiscussPost; account: IDiscussAccount; canEdit: boolean; onEditAccount: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [promoting, setPromoting] = useState(false);
  const images = [
    ...(post.banner?.url ? [post.banner] : []),
    ...(post.photos || []),
  ].filter((image, index, list) => image?.url && list.findIndex((item) => item?.url === image.url) === index);
  const coverUrl = images[0]?.url;
  const clubProfileHref = `/club/${encodeURIComponent(account.email.split("@")[0])}`;
  const date = post.createdAt
    ? new Date(post.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" })
    : "Recent";
  const promoteToEvent = async () => {
    let date = post.eventDate ? String(post.eventDate).slice(0, 10) : "";
    if (!date) {
      date = window.prompt("Event date (YYYY-MM-DD)", new Date().toISOString().slice(0, 10))?.trim() || "";
    }
    if (!date) return;
    setPromoting(true);
    try {
      await api.post(`/discuss/mine/${post._id}/promote-event`, { date });
      window.alert("Event submitted for approval.");
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message || "Could not promote this post to an event.";
      window.alert(message);
    } finally {
      setPromoting(false);
    }
  };

  return (
    <article className="border-b border-slate-200 py-3 last:border-b-0 sm:py-4">
      <div className="flex items-start gap-3 sm:gap-4">
        <Link href={clubProfileHref} className="block shrink-0 rounded-full pt-1" aria-label={`Open ${account.clubName} profile`}>
          {account.logo?.url ? (
            <img src={account.logo.url} alt={account.clubName} className="h-8 w-8 rounded-full object-cover transition hover:ring-2 hover:ring-indigo-300 sm:h-10 sm:w-10" />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950 text-xs font-bold text-white transition hover:ring-2 hover:ring-indigo-300 sm:h-10 sm:w-10 sm:text-sm">
              {account.clubName?.[0] || "?"}
            </div>
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <h3 className="min-w-0 flex-1 text-base font-bold leading-snug text-slate-950 sm:text-lg lg:text-xl">{post.title}</h3>
            {canEdit && <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowActions((value) => !value)}
                aria-label="More post actions"
                aria-expanded={showActions}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
              {showActions && (
                <div className="absolute right-0 top-full z-20 mt-2 min-w-52 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 text-left shadow-lg shadow-slate-900/10">
                  <Link href="/discuss?clubAccount=true" onClick={() => setShowActions(false)} className="flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold leading-5 whitespace-nowrap text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700">
                    <Pencil className="h-4 w-4 shrink-0" /> Edit
                  </Link>
                  <button type="button" onClick={() => { setShowActions(false); onEditAccount(); }} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold leading-5 whitespace-nowrap text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700">
                    <UserCircle className="h-4 w-4 shrink-0" /> Edit account
                  </button>
                  {account.isAuthorized && (
                    <button type="button" onClick={() => { setShowActions(false); void promoteToEvent(); }} disabled={promoting} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold leading-5 whitespace-nowrap text-indigo-700 transition hover:bg-indigo-50 disabled:opacity-60">
                      <CalendarPlus className="h-4 w-4 shrink-0" /> {promoting ? "Submitting..." : "Promote to event"}
                    </button>
                  )}
                </div>
              )}
            </div>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 sm:text-sm">
            <Link href={clubProfileHref} className="inline-flex items-center gap-1 font-semibold text-slate-800 transition hover:text-indigo-600 hover:underline" aria-label={`Open ${account.clubName} profile`}>
              {account.clubName}
              {account.isAuthorized && <BadgeCheck className="h-3.5 w-3.5 fill-sky-500 text-white" />}
            </Link>
            <span>•</span>
            <span>{account.collegeName}</span>
            <span>•</span>
            <span>{date}</span>
          </div>
          <p className={`mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm md:text-base ${expanded ? "" : "line-clamp-3"}`}>
            {post.description.split(/(\[.*?\]\(.*?\))/g).map((part, index) => {
              const match = part.match(/\[(.*?)\]\((.*?)\)/);
              return match ? (
                <a key={index} href={match[2]} target="_blank" rel="noreferrer" className="font-bold text-indigo-600 hover:underline">{match[1]}</a>
              ) : <span key={index}>{part}</span>;
            })}
          </p>
          {post.description.length > 180 && (
            <button onClick={() => setExpanded((value) => !value)} className="mt-1 text-xs font-bold text-indigo-600 hover:underline">
              {expanded ? "Show less" : "See more"}
            </button>
          )}
          {coverUrl && (
            <div className="mt-3 block w-full overflow-hidden rounded-xl bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={coverUrl} alt={post.title} className="h-auto max-h-[28rem] w-full object-contain" />
            </div>
          )}
          <div className="mt-3 flex flex-nowrap items-center gap-2 overflow-hidden text-xs text-slate-500 sm:gap-3 sm:text-sm">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5"><ArrowUp className="h-3.5 w-3.5" /> {post.upvotes || 0}</span>
            <span className="inline-flex shrink-0 items-center gap-1"><Eye className="h-3.5 w-3.5" /> {(post.views || 0).toLocaleString("en-IN")}</span>
            {post.actionLink && (
              <a href={post.actionLink} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-950 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-white transition hover:bg-slate-800">
                Open link <LinkIcon className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function ProfilePage() {
  const params = useParams<{ slug?: string }>();
  const publicSlug = params.slug ? decodeURIComponent(params.slug) : "";
  const isPublicClub = Boolean(publicSlug);
  const [account, setAccount] = useState<IDiscussAccount | null>(null);
  const [isOwner, setIsOwner] = useState(!isPublicClub);
  const [posts, setPosts] = useState<IDiscussPost[]>([]);
  const [hasLegacyProfile, setHasLegacyProfile] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);
  const [showAccountEditor, setShowAccountEditor] = useState(false);
  const [accountSaving, setAccountSaving] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [accountForm, setAccountForm] = useState({ clubName: "", contactName: "", contactPhone: "", website: "", instagramHandle: "", description: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("discussToken");
    if (!token && !isPublicClub) {
      setLoading(false);
      return;
    }

    const accountRequest = isPublicClub
      ? api.get("/discuss-accounts/public/profile", { params: { handle: publicSlug } })
      : api.get("/discuss-accounts/me", { headers: { Authorization: `Bearer ${token}` } });
    const postsRequest = isPublicClub
      ? accountRequest.then((response) => api.get("/discuss", { params: { email: response.data.email } }).then((postsResponse) => [response, postsResponse]))
      : Promise.all([
          accountRequest,
          api.get("/discuss/mine", { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] })),
        ]);

    postsRequest
      .then(([accountResponse, postsResponse]) => {
        setAccount(accountResponse.data);
        setPosts(postsResponse.data || []);
        setIsOwner(!isPublicClub);
        if (isPublicClub && token) {
          api.get("/discuss-accounts/me", { headers: { Authorization: `Bearer ${token}` } })
            .then((ownerResponse) => setIsOwner(ownerResponse.data?._id === accountResponse.data?._id))
            .catch(() => setIsOwner(false));
        }
        api.get("/alumni", { params: { email: accountResponse.data.email, limit: 1 } })
          .then((legacyResponse) => {
            const legacyProfiles = Array.isArray(legacyResponse.data?.alumni)
              ? legacyResponse.data.alumni
              : Array.isArray(legacyResponse.data) ? legacyResponse.data : [];
            setHasLegacyProfile(legacyProfiles.length > 0);
          })
          .catch(() => setHasLegacyProfile(false));
      })
      .catch(() => {
        if (!isPublicClub) localStorage.removeItem("discussToken");
        setAccount(null);
      })
      .finally(() => setLoading(false));
  }, [isPublicClub, publicSlug]);

  const logout = () => {
    localStorage.removeItem("discussToken");
    setAccount(null);
    setPosts([]);
    setShowEventForm(false);
    setShowAccountEditor(false);
  };

  const openAccountEditor = () => {
    if (!account) return;
    setAccountError("");
    setAccountForm({
      clubName: account.clubName || "",
      contactName: account.contactName || "",
      contactPhone: account.contactPhone || "",
      website: account.website || "",
      instagramHandle: account.instagramHandle || "",
      description: account.description || "",
    });
    setShowAccountEditor(true);
  };

  const saveAccount = async (event: React.FormEvent) => {
    event.preventDefault();
    const token = localStorage.getItem("discussToken");
    if (!token) return;
    setAccountSaving(true);
    setAccountError("");
    try {
      const formData = new FormData();
      Object.entries(accountForm).forEach(([key, value]) => formData.append(key, value));
      const response = await api.patch("/discuss-accounts/me", formData, { headers: { Authorization: `Bearer ${token}` } });
      setAccount(response.data);
      setShowAccountEditor(false);
    } catch (error: unknown) {
      setAccountError((error as { response?: { data?: { message?: string } } }).response?.data?.message || "Could not update account.");
    } finally {
      setAccountSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="ui-page-bg min-h-screen pt-16 sm:pt-20">
        <div className="ui-page-shell py-8">
          <div className="ui-card h-48 animate-pulse" />
        </div>
      </main>
    );
  }

  if (!account) {
    return (
      <main className="ui-page-bg min-h-screen pt-16 text-slate-950 sm:pt-20">
        <section className="ui-page-shell py-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <UserCircle className="h-8 w-8" />
          </div>
          <h1 className="ui-title mt-5">Your <span className="ui-title-accent">Profile</span></h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600">
            Login or create a Discuss account to view your profile, verification status, and your club posts.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/discuss?account=true&mode=login" className="ui-button inline-flex items-center gap-2 bg-slate-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800">
              <LogIn className="h-4 w-4" />
              Login
            </Link>
            <Link href="/discuss?account=true&mode=register&type=member" className="ui-button ui-button-primary inline-flex items-center gap-2 px-5 py-3 text-sm font-bold">
              <UserPlus className="h-4 w-4" />
              Register
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const isMember = account.role === "club_member";
  const canEdit = isOwner;
  const title = isMember ? account.contactName : account.clubName;
  const publishedPosts = posts.filter((post) => post.status === "approved").length;
  const pendingPosts = posts.filter((post) => post.status === "pending").length;

  return (
    <main className="profile-page min-h-screen w-full max-w-full overflow-x-clip bg-white pt-24 text-slate-950 sm:pt-28">
      <section className="ui-page-shell py-6 sm:py-8">
        <div className="-mx-[0.875rem] mt-4 grid min-w-0 items-start gap-4 overflow-x-clip sm:mx-0 sm:w-full lg:grid-cols-[minmax(0,1fr)_26rem]">
          <section className="order-2 ui-panel overflow-hidden rounded-none p-0 sm:rounded-2xl lg:order-1 lg:col-start-1 lg:row-start-1">
            <div className="border-b border-indigo-100 bg-white px-4 py-4 sm:px-5">
              <h2 className="flex items-center gap-2 text-lg font-black">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20"><MessageCircle className="h-4 w-4" /></span>
                Discuss activity
              </h2>
              <p className="mt-1 pl-10 text-xs font-medium text-slate-500">Official updates published by this club account.</p>
            </div>
            <div className="px-4 sm:px-5">
              {posts.length > 0 ? posts.map((post) => (
                <ProfilePostCard key={post._id} post={post} account={account} canEdit={canEdit} onEditAccount={openAccountEditor} />
              )) : (
                <p className="ui-empty px-4 py-8 text-sm font-semibold">
                  {isMember ? "No posts published from this legacy account yet." : "No official club posts yet."}
                </p>
              )}
            </div>
          </section>

          <aside className="relative z-20 order-1 mx-auto w-full max-w-2xl self-start lg:sticky lg:top-24 lg:order-2 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:max-h-[calc(100vh-7rem)] lg:max-w-none lg:overflow-y-auto lg:pr-1">
            <div className="relative overflow-hidden bg-transparent p-4 sm:p-4">
          <div className="relative flex flex-col gap-3">
            <div className="grid min-w-0 grid-cols-[7.5rem_minmax(0,1fr)] items-start gap-x-2.5 gap-y-3 sm:grid-cols-[6rem_minmax(0,1fr)]">
              <div className="relative col-start-1 row-start-1 flex h-[7.5rem] w-[7.5rem] shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-600 text-xl font-black uppercase text-white shadow-lg shadow-indigo-600/20 ring-4 ring-white sm:h-24 sm:w-24">
                {title.slice(0, 1)}
                {account.logo?.url && (
                  <img
                    src={account.logo.url}
                    alt={`${title} profile`}
                    className="absolute inset-0 h-full w-full object-cover"
                    onError={(event) => { event.currentTarget.style.display = "none"; }}
                  />
                )}
              </div>
              <div className="col-start-2 row-start-1 min-w-0 pt-1">
                <h1 className="min-w-0 break-words text-[clamp(1.35rem,6vw,1.7rem)] font-black leading-[1.05] tracking-tight text-slate-950 sm:text-[1.45rem]">
                  {title}
                  {(isMember || account.isAuthorized) && <BadgeCheck aria-label="Verified club" className="ml-1 inline-block h-4 w-4 align-[0.08em] fill-sky-500 text-white sm:h-4 sm:w-4" />}
                </h1>
                <p className="mt-1 truncate text-sm font-semibold text-slate-600">{account.email}</p>
                <div className="mt-1 flex items-center gap-2 whitespace-nowrap text-sm font-bold">
                  <span className="text-emerald-600">{publishedPosts} published</span>
                  <span className="font-normal text-slate-300">|</span>
                  <span className="text-amber-600">{pendingPosts} pending</span>
                </div>
              </div>
            </div>
            {canEdit && <div className="mt-2 grid gap-2">
              <button type="button" onClick={openAccountEditor} className="ui-button ui-button-ghost inline-flex min-h-12 w-full items-center justify-center gap-1.5 px-2 text-xs font-bold">
                <Pencil className="h-4 w-4" />
                Edit account
              </button>
              <button onClick={logout} className="inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-[var(--ui-radius-control)] border border-rose-200 bg-rose-50 px-2 text-xs font-bold text-rose-700 transition hover:border-rose-300 hover:bg-rose-100">
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>}
            {account.description?.trim() && <p className="mt-3 px-1 text-sm leading-6 text-slate-600">{account.description}</p>}
            {canEdit && <div className="mt-3 grid grid-cols-2 gap-2">
              {hasLegacyProfile && (
                <Link href={`/profile/${encodeURIComponent(account.email.split("@")[0])}`} className="ui-button ui-button-ghost inline-flex min-h-12 w-full items-center justify-center gap-1.5 px-2 text-xs font-bold">
                  <UserCircle className="h-4 w-4" /> Legacy profile
                </Link>
              )}
              <button type="button" onClick={() => setShowEventForm(true)} className={`ui-button ui-button-primary inline-flex min-h-12 w-full items-center justify-center gap-1.5 px-2 text-xs font-bold shadow-md shadow-indigo-600/15 ${hasLegacyProfile ? "" : "col-span-2"}`}>
                <CalendarPlus className="h-4 w-4" /> Register event
              </button>
            </div>}
          </div>

          {showEventForm && (
            <div className="fixed inset-0 z-[200] flex overflow-y-auto bg-slate-950/55 p-3 sm:p-6" onClick={() => setShowEventForm(false)}>
              <div className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:max-h-[calc(100dvh-3rem)] sm:p-6" onClick={(event) => event.stopPropagation()}>
                <AddEventForm
                  editingEvent={null}
                  discussAccount={account}
                  onSuccess={() => {
                    setShowEventForm(false);
                    window.alert("Event submitted for approval. It will appear after admin approval.");
                  }}
                  onCancel={() => setShowEventForm(false)}
                />
              </div>
            </div>
          )}

          {showAccountEditor && (
            <div className="fixed inset-0 z-[210] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4 sm:p-6" onClick={() => setShowAccountEditor(false)}>
              <form onSubmit={saveAccount} onClick={(event) => event.stopPropagation()} className="my-0 max-h-[calc(100dvh-2rem)] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:max-h-[calc(100dvh-3rem)] sm:p-8">
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-2xl font-black text-slate-950">Edit account</h2>
                    <p className="mt-1 text-sm text-slate-500">Update your public account details and description.</p>
                  </div>
                  <button type="button" onClick={() => setShowAccountEditor(false)} className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" aria-label="Close editor">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {accountError && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-semibold text-rose-700">{accountError}</p>}
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {([
                    ["clubName", "Club name"],
                    ["contactName", "Contact name"],
                    ["contactPhone", "Phone"],
                    ["website", "Website"],
                    ["instagramHandle", "Instagram handle"],
                  ] as const).map(([field, label]) => (
                    <label key={field} className="text-sm font-bold text-slate-700">
                      {label}
                      <input
                        type={field === "contactPhone" ? "tel" : field === "website" ? "url" : "text"}
                        inputMode={field === "contactPhone" ? "tel" : undefined}
                        autoComplete={field === "contactPhone" ? "tel" : field === "website" ? "url" : "off"}
                        value={accountForm[field]}
                        onChange={(event) => setAccountForm((current) => ({ ...current, [field]: event.target.value }))}
                        className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base font-medium text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                      />
                    </label>
                  ))}
                  <label className="text-sm font-bold text-slate-700 sm:col-span-2">
                    Account description
                    <textarea rows={5} maxLength={500} value={accountForm.description} onChange={(event) => setAccountForm((current) => ({ ...current, description: event.target.value }))} placeholder="Tell people about your club or account..." className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base font-medium leading-6 text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100" />
                    <span className="mt-1.5 block text-xs font-medium text-slate-400">{accountForm.description.length}/500</span>
                  </label>
                </div>
                <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
                  <button type="button" onClick={() => setShowAccountEditor(false)} className="ui-button ui-button-ghost px-5 py-3 text-base font-bold">Cancel</button>
                  <button type="submit" disabled={accountSaving} className="ui-button ui-button-primary inline-flex items-center gap-2 px-5 py-3 text-base font-bold disabled:opacity-60">
                    <Save className="h-4 w-4" /> {accountSaving ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </form>
            </div>
          )}

            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
