"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  BadgeCheck,
  CalendarPlus,
  ChevronDown,
  Eye,
  LogIn,
  Link as LinkIcon,
  LogOut,
  Mail,
  MessageCircle,
  UserCircle,
  UserPlus,
} from "lucide-react";
import api from "@/lib/apiClient";
import AddEventForm from "@/components/events/AddEventForm";
import type { IDiscussAccount, IDiscussPost } from "@/types";

function ProfilePostCard({ post, account }: { post: IDiscussPost; account: IDiscussAccount }) {
  const [expanded, setExpanded] = useState(false);
  const [promoting, setPromoting] = useState(false);
  const images = [
    ...(post.banner?.url ? [post.banner] : []),
    ...(post.photos || []),
  ].filter((image, index, list) => image?.url && list.findIndex((item) => item?.url === image.url) === index);
  const coverUrl = images[0]?.url;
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
        <div className="block shrink-0 pt-1">
          {account.logo?.url ? (
            <img src={account.logo.url} alt={account.clubName} className="h-8 w-8 rounded-full object-cover sm:h-10 sm:w-10" />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950 text-xs font-bold text-white sm:h-10 sm:w-10 sm:text-sm">
              {account.clubName?.[0] || "?"}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold leading-snug text-slate-950 sm:text-lg lg:text-xl">{post.title}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 sm:text-sm">
            <span className="font-semibold text-slate-800">{account.clubName}</span>
            {account.isAuthorized && <BadgeCheck className="h-3.5 w-3.5 fill-sky-500 text-white" />}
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
            <a href={coverUrl} target="_blank" rel="noreferrer" className="mt-3 block w-full overflow-hidden rounded-xl bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={coverUrl} alt={post.title} className="h-auto max-h-[28rem] w-full object-contain" />
            </a>
          )}
          <div className="mt-3 flex flex-nowrap items-center gap-2 overflow-hidden text-xs text-slate-500 sm:gap-3 sm:text-sm">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5"><ArrowUp className="h-3.5 w-3.5" /> {post.upvotes || 0}</span>
            <span className="inline-flex shrink-0 items-center gap-1"><Eye className="h-3.5 w-3.5" /> {(post.views || 0).toLocaleString("en-IN")}</span>
            {post.actionLink && (
              <a href={post.actionLink} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-950 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-white transition hover:bg-slate-800">
                Open link <LinkIcon className="h-3 w-3" />
              </a>
            )}
            {account.isAuthorized && (
              <button
                type="button"
                onClick={promoteToEvent}
                disabled={promoting}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60"
              >
                <CalendarPlus className="h-3 w-3" />
                {promoting ? "Submitting..." : "Promote to event"}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function ProfilePage() {
  const [account, setAccount] = useState<IDiscussAccount | null>(null);
  const [posts, setPosts] = useState<IDiscussPost[]>([]);
  const [hasLegacyProfile, setHasLegacyProfile] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);
  const [showContact, setShowContact] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches);
  const [showClubStatus, setShowClubStatus] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("discussToken");
    if (!token) {
      setLoading(false);
      return;
    }

    Promise.all([
      api.get("/discuss-accounts/me", { headers: { Authorization: `Bearer ${token}` } }),
      api.get("/discuss/mine", { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] })),
    ])
      .then(([accountResponse, postsResponse]) => {
        setAccount(accountResponse.data);
        setPosts(postsResponse.data || []);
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
        localStorage.removeItem("discussToken");
        setAccount(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const logout = () => {
    localStorage.removeItem("discussToken");
    setAccount(null);
    setPosts([]);
    setShowEventForm(false);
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
                <ProfilePostCard key={post._id} post={post} account={account} />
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
            <div className="flex min-w-0 items-start gap-2.5">
              <div className="relative flex h-[7.5rem] w-[7.5rem] shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-600 text-xl font-black uppercase text-white shadow-lg shadow-indigo-600/20 ring-4 ring-white sm:h-24 sm:w-24">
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
              <div className="min-w-0 flex-1 pt-1">
                <h1 className="min-w-0 break-words text-[clamp(1.35rem,6vw,1.7rem)] font-black leading-[1.05] tracking-tight text-slate-950 sm:text-[1.45rem]">
                  {title}
                  {(isMember || account.isAuthorized) && <BadgeCheck aria-label="Verified club" className="ml-1 inline-block h-4 w-4 align-[0.08em] fill-sky-500 text-white sm:h-4 sm:w-4" />}
                </h1>
                <p className="mt-1 truncate text-sm font-semibold text-slate-600">{account.email}</p>
                <p className="mt-1 text-xs leading-4 text-slate-500 sm:max-w-sm">Official updates published by this club account.</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-0 text-[11px] font-semibold text-slate-500">
                    <span className="h-1 w-1 rounded-full bg-slate-400" />
                    {publishedPosts} published
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-0 text-[11px] font-semibold text-slate-500">
                    <span className="h-1 w-1 rounded-full bg-slate-400" />
                    {pendingPosts} pending
                  </span>
                </div>
              </div>
            </div>
            <div className="relative hidden grid-cols-2 gap-2 sm:grid">
              <button
                type="button"
                onClick={() => setShowEventForm(true)}
                className="ui-button ui-button-primary inline-flex min-h-12 w-full items-center justify-center gap-1.5 px-2 text-xs font-bold shadow-md shadow-indigo-600/15"
              >
                <CalendarPlus className="h-4 w-4" />
                Register event
              </button>
              {hasLegacyProfile && (
                <Link
                  href={`/profile/${encodeURIComponent(account.email.split("@")[0])}`}
                  className="ui-button ui-button-ghost inline-flex min-h-12 w-full items-center justify-center gap-1.5 px-2 text-xs font-bold"
                >
                  <UserCircle className="h-4 w-4" />
                  Legacy profile
                </Link>
              )}
              <button onClick={logout} className="ui-button ui-button-ghost inline-flex min-h-11 w-full items-center justify-center gap-1.5 px-2 text-xs font-bold">
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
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

            </div>
            <div className="hidden border-t border-slate-200 bg-transparent sm:block">
              <button type="button" onClick={() => setShowContact((value) => !value)} className="flex min-h-12 w-full items-center justify-between gap-3 px-1 text-left">
                <span className="text-sm font-black text-slate-800">Contact</span>
                <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${showContact ? "rotate-180" : ""}`} />
              </button>
              {showContact && (
                <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <Mail className="h-4 w-4 shrink-0 text-indigo-600" />
                  <span className="truncate">{account.email}</span>
                </p>
              )}
            </div>

            {!isMember && (
              <div className="hidden border-b border-slate-200 bg-transparent sm:block">
                <button type="button" onClick={() => setShowClubStatus((value) => !value)} className="flex min-h-12 w-full items-center justify-between gap-3 px-1 text-left">
                  <span className="flex items-center gap-2 text-sm font-black text-slate-800"><BadgeCheck className="h-4 w-4 text-indigo-600" /> Club status</span>
                  <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${showClubStatus ? "rotate-180" : ""}`} />
                </button>
                {showClubStatus && (
                  <div className="pb-4">
                    <p className="text-sm leading-5 text-slate-600">
                      Verified club managers and publishers can create official announcements from the Discuss page.
                    </p>
                    <Link href="/discuss" className="ui-button ui-button-primary mt-4 inline-flex min-h-11 w-full items-center justify-center px-3 py-2 text-sm font-bold shadow-none hover:shadow-none">
                      Open Discuss
                    </Link>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}
