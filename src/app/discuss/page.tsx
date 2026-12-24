"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { Suspense, useCallback, useEffect, useMemo, useState, useRef, type MutableRefObject } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUp,
  AtSign,
  BadgeCheck,
  BookOpen,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  HelpCircle,
  Image as ImageIcon,
  Link as LinkIcon,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Pin,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  UserPlus,
  X,
} from "lucide-react";
import ImageCropModal from "@/components/ImageCropModal";
import api from "@/lib/apiClient";
import type { IDiscussAccount, IDiscussPost } from "@/types";

const POST_TYPES = ["announcement", "event", "campaign", "collaboration", "opportunity"] as const;
const TOPIC_FILTERS = ["For You", "Career", "Contest", "Club Help", "Collaboration", "Events"] as const;

const INIT_POST = {
  title: "",
  description: "",
  type: "announcement" as string,
  actionLink: "",
  eventDate: "",
};
const INIT_LOGIN = { email: "", password: "" };
const INIT_REG = {
  clubName: "",
  collegeName: "",
  email: "",
  handle: "",
  password: "",
};
const INIT_QUERY = {
  title: "",
  body: "",
  category: "Club Help",
};

type QueryPost = {
  id: string;
  title: string;
  body: string;
  author: string;
  college: string;
  category: string;
  createdAt: string;
  replies: number;
  views: string;
  votes: number;
};

type GoogleCredentialResponse = { credential?: string };

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
            context: "signin" | "signup";
          }) => void;
          renderButton: (
            target: HTMLElement,
            options: {
              theme: "outline";
              size: "large";
              text: "signin_with" | "signup_with";
              shape: "rectangular";
              logo_alignment: "left";
              width: number;
            }
          ) => void;
        };
      };
    };
  }
}

function Message({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  return (
    <p className={`rounded-xl border px-4 py-3 text-sm ${tone === "error" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
      {children}
    </p>
  );
}

function GoogleAuthButton({
  clientId,
  scriptReady,
  configError,
  mode,
  loading,
  initializedRef,
  activeModeRef,
  credentialHandlerRef,
}: {
  clientId: string;
  scriptReady: boolean;
  configError: string;
  mode: "login" | "register";
  loading: boolean;
  initializedRef: MutableRefObject<boolean>;
  activeModeRef: MutableRefObject<"login" | "register">;
  credentialHandlerRef: MutableRefObject<(mode: "login" | "register", credential: string) => void>;
}) {
  const buttonContainer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = buttonContainer.current;
    if (!clientId || !scriptReady || !window.google || !container) return;

    activeModeRef.current = mode;
    container.replaceChildren();
    if (!initializedRef.current) {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response.credential) {
            credentialHandlerRef.current(activeModeRef.current, response.credential);
          }
        },
        context: "signin",
      });
      initializedRef.current = true;
    }
    window.google.accounts.id.renderButton(container, {
      theme: "outline",
      size: "large",
      text: mode === "login" ? "signin_with" : "signup_with",
      shape: "rectangular",
      logo_alignment: "left",
      width: Math.min(400, Math.max(200, container.clientWidth)),
    });
  }, [clientId, scriptReady, mode, initializedRef, activeModeRef, credentialHandlerRef]);

  return (
    <div className={`w-full ${loading ? "pointer-events-none opacity-60" : ""}`} aria-busy={loading}>
      {clientId && scriptReady ? (
        <div ref={buttonContainer} className="flex min-h-10 w-full justify-center" />
      ) : (
        <button
          type="button"
          disabled
          className="flex min-h-10 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-500"
        >
          {configError || "Loading Google sign-in..."}
        </button>
      )}
      {configError && (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
          {configError}
        </p>
      )}
    </div>
  );
}

function FeaturedClubCard({ post, index }: { post: IDiscussPost; index: number }) {
  const imageUrl = post.banner?.url || post.photos?.[0]?.url || null;
  const fallbackTones = [
    "from-slate-950 via-indigo-950 to-sky-900",
    "from-emerald-900 via-teal-900 to-slate-950",
    "from-violet-900 via-fuchsia-900 to-slate-950",
  ];
  const fallbackPattern = fallbackTones[index % fallbackTones.length];

  return (
    <article className="group relative h-32 overflow-hidden rounded-2xl shadow-sm transition-shadow duration-300 hover:shadow-md sm:h-40 lg:h-44">
      {/* Background: real image or gradient fallback */}
      {imageUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={post.title}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {/* Multi-stop dark overlay: transparent top → heavy black bottom */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-black/20" />
        </>
      ) : (
        <div className={`absolute inset-0 bg-gradient-to-br ${fallbackPattern}`}>
          {/* Decorative logo watermark */}
          <div className="absolute inset-0 flex items-center justify-center opacity-[0.06]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/IIITians-Network-Logo-Dark.png" alt="" className="w-48 object-contain" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        </div>
      )}

      {/* Content overlay */}
      <div className="relative z-10 flex h-full flex-col justify-between p-4 sm:p-5">
        {/* Top: link only */}
        <div className="flex items-start justify-end">
          {post.actionLink && (
            <a
              href={post.actionLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm transition hover:bg-white/30 hover:scale-102 active:scale-98 ring-1 ring-white/10"
            >
              Link <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        <div>
          <h3 className="line-clamp-2 text-sm sm:text-base font-bold leading-snug !text-white drop-shadow-md">
            {post.title}
          </h3>
        </div>
      </div>
    </article>
  );
}

function getPostCollegeName(post: IDiscussPost): string {
  const accountCollegeName = typeof post.account === "object" ? post.account?.collegeName?.trim() : "";
  return accountCollegeName || post.collegeName || "";
}

function OfficialPostRow({
  post,
  isVoted,
  onVote,
}: {
  post: IDiscussPost;
  isVoted: boolean;
  onVote: (postId: string) => void;
}) {
  const [hasViewed, setHasViewed] = useState(false);
  const [viewsCount, setViewsCount] = useState(post.views || 0);
  const [isExpanded, setIsExpanded] = useState(false);
  const elementRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setViewsCount(post.views || 0);
  }, [post.views]);

  useEffect(() => {
    const el = elementRef.current;
    if (!el || hasViewed) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasViewed) {
            setHasViewed(true);
            api.post(`/discuss/${post._id}/view`)
              .then((res) => {
                if (res.data?.views !== undefined) {
                  setViewsCount(res.data.views);
                } else {
                  setViewsCount((prev) => prev + 1);
                }
              })
              .catch(() => {
                setViewsCount((prev) => prev + 1);
              });
          }
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => {
      if (el) observer.unobserve(el);
    };
  }, [post._id, hasViewed]);

  const images = [
    ...(post.banner?.url ? [post.banner] : []),
    ...(post.photos || []),
  ].filter((image, index, list) => image?.url && list.findIndex((item) => item?.url === image.url) === index);
  const coverUrl = images[0]?.url;
  const date = post.createdAt ? new Date(post.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" }) : "Recent";

  return (
    <article ref={elementRef} className={`border-b py-3 sm:py-4 ${post.isPinned ? "border-amber-100 bg-amber-50/40 -mx-4 px-4 sm:-mx-6 sm:px-6" : "border-slate-200"}`}>
      <div className="flex gap-3 sm:gap-4 items-start">
        <div className="block shrink-0 pt-1">
          {post.isPinned ? (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-white sm:h-10 sm:w-10">
              <Pin className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          ) : typeof post.account === "object" && post.account?.logo?.url ? (
            <img src={post.account.logo.url} alt={post.clubName} className="h-8 w-8 rounded-full object-cover sm:h-10 sm:w-10" />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950 text-xs font-bold text-white sm:h-10 sm:w-10 sm:text-sm">
              {post.clubName?.[0] || "?"}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
           <h3 className="text-base sm:text-lg lg:text-xl font-bold leading-snug text-slate-950">{post.title}</h3>
           <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-500">
             {post.isPinned && (
               <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-700">
                 <Pin className="h-2.5 w-2.5 fill-amber-500" /> Pinned
               </span>
             )}
             <span className="font-semibold text-slate-800">{post.clubName}</span>
             {post.badgeLabel && <BadgeCheck className="h-3.5 w-3.5 fill-sky-500 text-white" />}
             <span>•</span>
             <span>{getPostCollegeName(post)}</span>
             <span>•</span>
             <span>{date}</span>
           </div>
          <p className={`mt-2 text-xs sm:text-sm md:text-base leading-relaxed text-slate-600 ${!isExpanded ? "line-clamp-3" : ""}`}>
            {post.description.split(/(\[.*?\]\(.*?\))/g).map((part, i) => {
              const match = part.match(/\[(.*?)\]\((.*?)\)/);
              if (match) {
                return (
                  <a key={i} href={match[2]} target="_blank" rel="noreferrer" className="font-bold text-indigo-600 hover:underline">
                    {match[1]}
                  </a>
                );
              }
              return <span key={i}>{part}</span>;
            })}
          </p>
          {post.description.length > 180 && (
            <button onClick={() => setIsExpanded(!isExpanded)} className="text-indigo-600 text-xs font-bold mt-1 hover:underline">
              {isExpanded ? "Show less" : "See more"}
            </button>
          )}
           {coverUrl && (
             <a href={coverUrl} target="_blank" rel="noreferrer" className="mt-3 block w-full overflow-hidden rounded-xl bg-slate-100">
               {/* eslint-disable-next-line @next/next/no-img-element */}
               <img src={coverUrl} alt={post.title} className="h-auto max-h-[28rem] w-full object-contain" />
             </a>
           )}
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-500">
            <button
              onClick={() => onVote(post._id)}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition cursor-pointer hover:bg-slate-100 ${
                isVoted ? "bg-indigo-50 text-indigo-700 font-bold" : "text-slate-500"
              }`}
            >
              <ArrowUp className={`h-3.5 w-3.5 ${isVoted ? "stroke-[2.5px]" : ""}`} />
              {post.upvotes || 0}
            </button>
            <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {viewsCount.toLocaleString("en-IN")}</span>
            {post.actionLink && (
              <a href={post.actionLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800">
                Open link <LinkIcon className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function QueryRow({
  query,
  isVoted,
  onVote,
}: {
  query: QueryPost;
  isVoted: boolean;
  onVote: (queryId: string) => void;
}) {
  return (
    <article className="border-b border-slate-200 py-3 sm:py-4">
      <div className="flex gap-3 sm:gap-4 items-start">
        <div className="hidden pt-1 sm:block">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-indigo-600 ring-1 ring-slate-200">
            <HelpCircle className="h-5 w-5" />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-500">
            <span className="font-semibold text-slate-800">{query.author}</span>
            <span>•</span>
            <span>{query.college}</span>
            <span>•</span>
            <span>{query.createdAt}</span>
          </div>
          <h3 className="mt-1 text-base sm:text-lg lg:text-xl font-bold leading-snug text-slate-950">{query.title}</h3>
          <p className="mt-2 text-xs sm:text-sm md:text-base leading-relaxed text-slate-600">{query.body}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-500">
            <button
              onClick={() => onVote(query.id)}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition cursor-pointer hover:bg-slate-100 ${
                isVoted ? "bg-indigo-50 text-indigo-700 font-bold" : "text-slate-500"
              }`}
            >
              <ArrowUp className={`h-3.5 w-3.5 ${isVoted ? "stroke-[2.5px]" : ""}`} />
              {query.votes}
            </button>
            <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {query.views}</span>
            <span className="inline-flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" /> {query.replies}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">#{query.category}</span>
          </div>
        </div>
      </div>
    </article>
  );
}

function DiscussSkeleton() {
  return (
    <section className="ui-page-bg min-h-screen pb-10 pt-24 sm:pb-12 sm:pt-28">
      <div className="ui-page-shell space-y-4 sm:space-y-5">
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:pb-3">
          {[...Array(3)].map((_, index) => (
            <div key={index} className="h-32 w-[75vw] max-w-[28rem] shrink-0 snap-start rounded-2xl bg-slate-100 animate-pulse sm:h-40 sm:w-[48%] sm:max-w-none lg:h-44 lg:w-[31%]" />
          ))}
        </div>
      </div>
      <div className="mx-auto mt-4 grid w-full min-w-0 max-w-7xl gap-4 px-0 pb-6 pt-1 sm:mt-6 sm:gap-6 sm:px-5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:px-6">
        <main className="min-w-0 space-y-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white shadow-sm animate-pulse" />
            <div className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 bg-white animate-pulse" />
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:hidden">
            <div className="h-4 w-36 animate-pulse rounded bg-slate-100" />
            <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-slate-100" />
          </div>
          {/* Feed rows skeleton */}
          <div className="rounded-none border-x-0 border-slate-200 bg-white px-4 shadow-none sm:rounded-xl sm:border sm:px-6 sm:shadow-sm">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="border-b border-slate-100 py-4 sm:py-5 last:border-0">
                <div className="flex gap-3 sm:gap-4">
                  <div className="hidden h-10 w-10 shrink-0 rounded-full bg-slate-100 animate-pulse sm:block" />
                  <div className="flex-1 space-y-2.5">
                    <div className="flex gap-2">
                      <div className="h-3 w-24 rounded bg-slate-100 animate-pulse" />
                      <div className="h-3 w-16 rounded bg-slate-100 animate-pulse" />
                    </div>
                    <div className="h-5 w-3/4 rounded-lg bg-slate-100 animate-pulse" />
                    <div className="h-3 w-full rounded bg-slate-100 animate-pulse" />
                    <div className="h-3 w-5/6 rounded bg-slate-100 animate-pulse" />
                    <div className="flex gap-3 pt-1">
                      <div className="h-6 w-14 rounded-full bg-slate-100 animate-pulse" />
                      <div className="h-6 w-14 rounded-full bg-slate-100 animate-pulse" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </main>
        <aside className="min-w-0 space-y-3 px-4 sm:px-0">
          <div className="hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:block">
            <div className="h-4 w-36 animate-pulse rounded bg-slate-100" />
            <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-slate-100" />
          </div>
          {/* Sidebar explore skeleton */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
            <div className="h-5 w-24 rounded bg-slate-100 animate-pulse" />
            {[...Array(4)].map((_, i) => (
              <div key={i} className="space-y-1.5 border-b border-slate-100 pb-3 last:border-0">
                <div className="h-2.5 w-12 rounded bg-slate-100 animate-pulse" />
                <div className="h-3.5 w-4/5 rounded bg-slate-100 animate-pulse" />
                <div className="h-3 w-1/2 rounded bg-slate-100 animate-pulse" />
              </div>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}

export default function DiscussPage() {
  return (
    <Suspense fallback={<DiscussSkeleton />}>
      <DiscussPageClient />
    </Suspense>
  );
}

function DiscussPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [posts, setPosts] = useState<IDiscussPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [account, setAccount] = useState<IDiscussAccount | null>(null);
  const [accountLoading, setAccountLoading] = useState(true);
  const [myPosts, setMyPosts] = useState<IDiscussPost[]>([]);
  const [panelMode, setPanelMode] = useState<"" | "composer" | "auth">("");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [editingId, setEditingId] = useState("");
  const [postForm, setPostForm] = useState(INIT_POST);
  const [loginForm, setLoginForm] = useState(INIT_LOGIN);
  const [regForm, setRegForm] = useState(INIT_REG);
  const [queryForm, setQueryForm] = useState(INIT_QUERY);
  const [queries, setQueries] = useState<QueryPost[]>([]);
  const [querySort, setQuerySort] = useState<"votes" | "newest">("newest");
  const [activeTopic, setActiveTopic] = useState<(typeof TOPIC_FILTERS)[number]>("For You");
  const [search, setSearch] = useState("");
  const [postState, setPostState] = useState({ loading: false, error: "", success: "" });
  const [authState, setAuthState] = useState({ loading: false, error: "", success: "" });
  const [googleClientId, setGoogleClientId] = useState("");
  const [googleScriptReady, setGoogleScriptReady] = useState(false);
  const [googleConfigError, setGoogleConfigError] = useState("");
  const googleInitializedRef = useRef(false);
  const googleActiveModeRef = useRef<"login" | "register">("login");
  const googleCredentialHandlerRef = useRef<
    (mode: "login" | "register", credential: string) => void
  >(() => undefined);
  const [queryState, setQueryState] = useState("");
  const [colleges, setColleges] = useState<string[]>([]);
  const [postPhotos, setPostPhotos] = useState<File[]>([]);
  const [rawCropFile, setRawCropFile] = useState<File | null>(null);
  const [showQueryForm, setShowQueryForm] = useState(false);
  const [votedPostIds, setVotedPostIds] = useState<Set<string>>(new Set());
  const [logoUploading, setLogoUploading] = useState(false);

  useEffect(() => {
    if (!panelMode) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [panelMode]);

  useEffect(() => {
    let active = true;

    fetch("/api/discuss-accounts/google")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || typeof result.clientId !== "string") {
          throw new Error(result.message || "Google sign-in is not configured");
        }
        if (active) setGoogleClientId(result.clientId);
      })
      .catch((error: unknown) => {
        console.error("Failed to load Google sign-in configuration:", error);
        if (active) setGoogleConfigError("Google sign-in is unavailable. Use email and password.");
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("votedPostIds");
        if (saved) {
          setVotedPostIds(new Set(JSON.parse(saved)));
        }
      } catch (e) {
        console.error("Failed to load voted post IDs", e);
      }
    }
  }, []);

  const approvedPosts = useMemo(() => posts.filter((p) => p.status === "approved"), [posts]);
  const featuredPosts = useMemo(
    () => approvedPosts.filter((post) => post.isFeatured && !post.isPinned),
    [approvedPosts],
  );

  const filteredOfficialPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return approvedPosts.filter((post) => {
      const topicMatch = activeTopic === "For You" || post.type === "event" && activeTopic === "Events" || post.type === "collaboration" && activeTopic === "Collaboration";
      const searchMatch = !q || [post.title, post.description, post.clubName, getPostCollegeName(post), post.type].join(" ").toLowerCase().includes(q);
      return topicMatch && searchMatch;
    });
  }, [activeTopic, approvedPosts, search]);

  const filteredPinnedPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return approvedPosts.filter((post) => {
      if (!post.isPinned) return false;
      return !q || [post.title, post.description, post.clubName, getPostCollegeName(post), post.type].join(" ").toLowerCase().includes(q);
    });
  }, [approvedPosts, search]);
  const filteredRegularPosts = useMemo(() => filteredOfficialPosts.filter((p) => !p.isPinned), [filteredOfficialPosts]);

  const filteredQueries = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result = queries.filter((query) => {
      const topicMatch = activeTopic === "For You" || query.category === activeTopic;
      const searchMatch = !q || [query.title, query.body, query.author, query.college, query.category].join(" ").toLowerCase().includes(q);
      return topicMatch && searchMatch;
    });
    if (querySort === "votes") {
      result.sort((a, b) => b.votes - a.votes);
    } else {
      result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return result;
  }, [activeTopic, queries, search, querySort]);

  const exploreItems = useMemo(() => [
    ...approvedPosts.map((post) => ({
      id: post._id,
      label: post.type,
      title: post.title,
      subtitle: post.clubName,
    })),
    ...queries.map((query) => ({
      id: query.id,
      label: query.category,
      title: query.title,
      subtitle: `${query.replies} replies`,
    })),
  ], [approvedPosts, queries]);

  const loadPosts = async () => {
    setLoading(true);
    try {
      setPosts((await api.get("/discuss")).data || []);
    } finally {
      setLoading(false);
    }
  };

  const setClubAccountQuery = (open: boolean) => {
    const params = new URLSearchParams(searchParams.toString());
    if (open) params.set("clubAccount", "true");
    else params.delete("clubAccount");
    const query = params.toString();
    router.replace(query ? `/discuss?${query}` : "/discuss", { scroll: false });
  };

  const openClubAccountPanel = () => {
    setPanelMode("auth");
    setClubAccountQuery(true);
  };

  const openComposer = () => {
    setEditingId("");
    setPostForm(INIT_POST);
    setPostState({ loading: false, error: "", success: "" });
    setPanelMode("composer");
  };

  const loadAccount = useCallback(async () => {
    const token = localStorage.getItem("discussToken");
    if (!token) {
      setAccount(null);
      setMyPosts([]);
      setAccountLoading(false);
      return;
    }
    setAccountLoading(true);
    try {
      const [accRes, myRes] = await Promise.all([
        api.get("/discuss-accounts/me", { headers: { Authorization: `Bearer ${token}` } }),
        api.get("/discuss/mine", { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setAccount(accRes.data);
      setMyPosts(myRes.data || []);
    } catch (err: unknown) {
      const response = (err as { response?: { status?: number } }).response;
      if (response && (response.status === 401 || response.status === 403)) {
        localStorage.removeItem("discussToken");
        setAccount(null);
        setMyPosts([]);
      }
    } finally {
      setAccountLoading(false);
    }
  }, []);

  const loadQueries = async () => {
    try {
      const res = await api.get("/discuss-queries");
      const raw = Array.isArray(res.data) ? res.data : [];
      setQueries(
        raw.map((q: Record<string, unknown>) => ({
          id: String(q._id ?? q.id ?? ""),
          title: String(q.title ?? ""),
          body: String(q.body ?? ""),
          author: String(q.clubName ?? q.author ?? "Anonymous"),
          college: String(q.collegeName ?? q.college ?? ""),
          category: String(q.category ?? "Club Help"),
          createdAt: q.createdAt
            ? new Date(String(q.createdAt)).toLocaleDateString("en-IN", { month: "short", day: "numeric" })
            : "Recent",
          replies: Number(q.replies ?? 0),
          views: String(q.views ?? 0),
          votes: Number(q.upvotes ?? q.votes ?? 0),
        }))
      );
    } catch (err) {
      console.error("Failed to load queries:", err);
    }
  };

  useEffect(() => {
    loadPosts();
    loadQueries();
    loadAccount();
    api.get("/colleges").then((r) => setColleges((r.data || []).map((c: { name: string }) => c.name)));

    const refreshPosts = () => {
      if (document.visibilityState !== "visible") return;
      api.get("/discuss")
        .then((response) => setPosts(Array.isArray(response.data) ? response.data : []))
        .catch(() => {});
    };
    window.addEventListener("focus", refreshPosts);
    document.addEventListener("visibilitychange", refreshPosts);
    return () => {
      window.removeEventListener("focus", refreshPosts);
      document.removeEventListener("visibilitychange", refreshPosts);
    };
  }, [loadAccount]);

  useEffect(() => {
    if (searchParams.get("clubAccount") === "true") setPanelMode("auth");
  }, [searchParams]);

  const handleVote = async (postId: string) => {
    const isVoted = votedPostIds.has(postId);
    const newVoted = new Set(votedPostIds);
    const action = isVoted ? "down" : "up";

    if (isVoted) {
      newVoted.delete(postId);
    } else {
      newVoted.add(postId);
    }

    setVotedPostIds(newVoted);
    localStorage.setItem("votedPostIds", JSON.stringify(Array.from(newVoted)));

    // Optimistically update the UI count
    setPosts((prevPosts) =>
      prevPosts.map((p) => {
        if (p._id === postId) {
          const currentUpvotes = p.upvotes || 0;
          return {
            ...p,
            upvotes: Math.max(0, currentUpvotes + (action === "up" ? 1 : -1)),
          };
        }
        return p;
      })
    );

    try {
      const res = await api.post(`/discuss/${postId}/vote`, { action });
      const serverUpvotes = res.data.upvotes;
      setPosts((prevPosts) =>
        prevPosts.map((p) => {
          if (p._id === postId) {
            return { ...p, upvotes: serverUpvotes };
          }
          return p;
        })
      );
    } catch (err) {
      console.error("Failed to send vote to backend", err);
      // Revert state on error
      const revertedVoted = new Set(votedPostIds);
      setVotedPostIds(revertedVoted);
      localStorage.setItem("votedPostIds", JSON.stringify(Array.from(revertedVoted)));
      setPosts((prevPosts) =>
        prevPosts.map((p) => {
          if (p._id === postId) {
            const currentUpvotes = p.upvotes || 0;
            return {
              ...p,
              upvotes: Math.max(0, currentUpvotes + (action === "up" ? -1 : 1)),
            };
          }
          return p;
        })
      );
    }
  };

  const handleQueryVote = async (queryId: string) => {
    const isVoted = votedPostIds.has(queryId);
    const newVoted = new Set(votedPostIds);
    const action = isVoted ? "down" : "up";

    if (isVoted) {
      newVoted.delete(queryId);
    } else {
      newVoted.add(queryId);
    }

    setVotedPostIds(newVoted);
    localStorage.setItem("votedPostIds", JSON.stringify(Array.from(newVoted)));

    // Optimistic update
    setQueries((prevQueries) =>
      prevQueries.map((q) => {
        if (q.id === queryId) {
          return { ...q, votes: q.votes + (isVoted ? -1 : 1) };
        }
        return q;
      })
    );

    try {
      const res = await api.post(`/discuss-queries/${queryId}/vote`, { action });
      const serverVotes = res.data?.upvotes ?? res.data?.votes;
      if (serverVotes !== undefined) {
        setQueries((prevQueries) =>
          prevQueries.map((q) => (q.id === queryId ? { ...q, votes: serverVotes } : q))
        );
      }
    } catch (err) {
      console.error("Failed to send query vote:", err);
      // Revert
      setVotedPostIds(new Set(votedPostIds));
      setQueries((prevQueries) =>
        prevQueries.map((q) => {
          if (q.id === queryId) {
            return { ...q, votes: q.votes + (isVoted ? 1 : -1) };
          }
          return q;
        })
      );
    }
  };

  const closePanel = () => {
    setPanelMode("");
    setEditingId("");
    setPostForm(INIT_POST);
    setPostPhotos([]);
    setClubAccountQuery(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthState({ loading: true, error: "", success: "" });
    try {
      const r = await api.post("/discuss-accounts/login", loginForm);
      localStorage.setItem("discussToken", r.data.token);
      await loadAccount();
      setAuthState({ loading: false, error: "", success: "Logged in!" });
      setPanelMode("");
    } catch (err: unknown) {
      setAuthState({ loading: false, success: "", error: (err as { response?: { data?: { message?: string } } }).response?.data?.message || "Login failed." });
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = regForm.email.trim().toLowerCase();
    const instagramHandle = regForm.handle.trim().replace(/^@/, "");
    if (
      !regForm.clubName.trim() ||
      !regForm.collegeName.trim() ||
      !email ||
      !instagramHandle ||
      !regForm.password
    ) {
      setAuthState({
        loading: false,
        success: "",
        error: "Complete all five club details to create your account.",
      });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthState({ loading: false, success: "", error: "Enter a valid club email address." });
      return;
    }
    if (!/^[a-zA-Z0-9._]{1,30}$/.test(instagramHandle)) {
      setAuthState({ loading: false, success: "", error: "Enter a valid Instagram handle." });
      return;
    }

    setAuthState({ loading: true, error: "", success: "" });
    try {
      await api.post("/discuss-accounts/register", { ...regForm, email, handle: instagramHandle });
      setRegForm(INIT_REG);
      setAuthMode("login");
      setAuthState({ loading: false, error: "", success: "Request created! Await admin approval before logging in." });
    } catch (err: unknown) {
      setAuthState({ loading: false, success: "", error: (err as { response?: { data?: { message?: string } } }).response?.data?.message || "Registration failed." });
    }
  };

  const handleGoogleCredential = useCallback(async (mode: "login" | "register", credential: string) => {
    if (
      mode === "register" &&
      (!regForm.clubName.trim() ||
        !regForm.collegeName.trim() ||
        !regForm.email.trim() ||
        !regForm.handle.trim() ||
        !regForm.password)
    ) {
      setAuthState({
        loading: false,
        success: "",
        error: "Complete all five club details before creating your account with Google.",
      });
      return;
    }

    setAuthState({ loading: true, error: "", success: "" });
    try {
      const response = await api.post("/discuss-accounts/google", {
        credential,
        mode,
        ...(mode === "register" ? regForm : {}),
      });

      if (mode === "register") {
        setRegForm(INIT_REG);
        setAuthMode("login");
        setAuthState({
          loading: false,
          error: "",
          success: "Request created! Await admin approval before logging in.",
        });
        return;
      }

      localStorage.setItem("discussToken", response.data.token);
      await loadAccount();
      setAuthState({ loading: false, error: "", success: "Logged in with Google!" });
      setPanelMode("");
    } catch (error: unknown) {
      setAuthState({
        loading: false,
        success: "",
        error:
          (error as { response?: { data?: { message?: string } } }).response?.data?.message ||
          "Google sign-in failed.",
      });
    }
  }, [loadAccount, regForm]);

  useEffect(() => {
    googleCredentialHandlerRef.current = handleGoogleCredential;
  }, [handleGoogleCredential]);

  const handleLogout = () => {
    localStorage.removeItem("discussToken");
    setAccount(null);
    setMyPosts([]);
    closePanel();
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const token = localStorage.getItem("discussToken");
    if (!token) return;

    setLogoUploading(true);
    try {
      const fd = new FormData();
      fd.append("logo", file);
      
      const res = await api.patch("/discuss-accounts/me", fd, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAccount(res.data);
    } catch (err: unknown) {
      alert("Failed to upload logo.");
    } finally {
      setLogoUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmitPost = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem("discussToken");
    if (!token) return;
    setPostState({ loading: true, error: "", success: "" });
    try {
      const fd = new FormData();
      Object.entries(postForm).forEach(([k, v]) => fd.append(k, v));
      postPhotos.forEach((f) => fd.append("photos", f));
      const headers = { Authorization: `Bearer ${token}` };
      if (editingId) await api.patch(`/discuss/mine/${editingId}`, fd, { headers });
      else await api.post("/discuss", fd, { headers });
      closePanel();
      await Promise.all([loadPosts(), loadAccount()]);
      setPostState({ loading: false, error: "", success: editingId ? "Post updated." : "Submitted for review." });
    } catch (err: unknown) {
      setPostState({ loading: false, success: "", error: (err as { response?: { data?: { message?: string } } }).response?.data?.message || "Failed to save." });
    }
  };

  const handleSubmitQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem("discussToken");
    if (!token) return;
    if (!queryForm.title.trim() || !queryForm.body.trim()) return;
    setQueryState("posting");
    try {
      await api.post(
        "/discuss-queries",
        { title: queryForm.title.trim(), body: queryForm.body.trim(), category: queryForm.category },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setQueryForm(INIT_QUERY);
      setShowQueryForm(false);
      setQueryState("success");
      await loadQueries();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } }).response?.data?.message || "Failed to post query.";
      setQueryState(msg);
    }
    window.setTimeout(() => setQueryState(""), 3500);
  };

  const handleDeletePost = async (id: string) => {
    const token = localStorage.getItem("discussToken");
    if (!token || !confirm("Delete this post?")) return;
    await api.delete(`/discuss/mine/${id}`, { headers: { Authorization: `Bearer ${token}` } });
    await Promise.all([loadPosts(), loadAccount()]);
  };

  const input = "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100";

  const renderDiscussionSearch = () => (
    <div className="mb-3 flex min-w-0 items-start">
      <label className="ui-control flex h-11 min-w-0 flex-1 items-center gap-3 border border-slate-300 bg-white px-3.5 py-0 shadow-sm transition hover:border-slate-400 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
        <Search className="h-4 w-4 shrink-0 text-slate-500" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search discussions..."
          className="h-full w-full bg-transparent py-0 text-sm font-medium text-slate-800 outline-none placeholder:text-slate-500"
        />
      </label>
    </div>
  );

  const renderClubAccountCard = () => (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:rounded-xl max-sm:rounded-none max-sm:border-x-0">
      {accountLoading ? (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-slate-100" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-40 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-full max-w-xl animate-pulse rounded bg-slate-100" />
          </div>
          <div className="hidden h-10 w-28 animate-pulse rounded-xl bg-slate-100 sm:block" />
        </div>
      ) : account ? (
        <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-center md:justify-between lg:flex-col lg:items-stretch">
          <div className="flex min-w-0 items-center gap-3">
            {account.logo?.url ? (
              <img src={account.logo.url} alt="Club logo" className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-slate-200" />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-lg font-bold text-indigo-700">{account.clubName[0]}</div>
            )}
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 break-words text-sm font-bold leading-snug text-slate-950">{account.clubName}</p>
              <p className="mt-0.5 break-words text-xs leading-4 text-slate-600">{account.collegeName}</p>
              {account.isAuthorized && (
                <span title="Verified club" className="mt-1 inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                  <BadgeCheck className="h-3.5 w-3.5 fill-blue-500 text-white" />
                  Verified
                </span>
              )}
            </div>
          </div>
          <div className="grid w-full grid-cols-2 gap-2 md:w-auto md:shrink-0 lg:w-full">
            <button onClick={openComposer} className="inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-indigo-700">Post update</button>
            <button onClick={openClubAccountPanel} className="inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50">Account</button>
            <Link
              href={`/club/${encodeURIComponent(account.email.split("@")[0])}`}
              className="col-span-2 inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:border-indigo-200 hover:bg-indigo-100"
            >
              Open club profile <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-bold text-slate-950">Official club posts</p>
            <p className="mt-1 text-xs leading-5 text-slate-600">Club teams can publish announcements and appear as verified sources.</p>
          </div>
          <button onClick={openClubAccountPanel} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-950 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800">
            <ShieldCheck className="h-4 w-4" />
            Club account
          </button>
        </div>
      )}
    </div>
  );

  return (
    <section className="ui-page-bg relative min-h-screen pb-10 pt-24 sm:pb-12 sm:pt-28 text-slate-950">
      {panelMode === "auth" && !account && (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onReady={() => setGoogleScriptReady(true)}
          onError={() => setGoogleConfigError("Google sign-in couldn't load. Check your connection.")}
        />
      )}
      <div className="ui-page-shell relative z-10 space-y-4 sm:space-y-6">
        {filteredPinnedPosts.length > 0 && (
          <section className="overflow-hidden rounded-xl border border-amber-200/80 bg-white px-4 shadow-sm sm:px-6">
            <div className="flex items-center gap-2 pt-4 pb-1">
              <Pin className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-600">Pinned by admin</span>
            </div>
            {filteredPinnedPosts.map((post) => (
              <OfficialPostRow
                key={post._id}
                post={post}
                isVoted={votedPostIds.has(post._id)}
                onVote={handleVote}
              />
            ))}
          </section>
        )}

        {featuredPosts.length > 0 ? (
          <div>
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 scrollbar-none sm:pb-3">
              {featuredPosts.map((post, index) => (
                <div key={post._id} className="w-[75vw] max-w-[28rem] shrink-0 snap-start sm:w-[48%] sm:max-w-none lg:w-[31%]">
                  <FeaturedClubCard post={post} index={index} />
                </div>
              ))}
            </div>
          </div>
        ) : loading ? (
          <div>
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 scrollbar-none sm:pb-4">
              {[...Array(3)].map((_, index) => (
                <div key={index} className="h-32 w-[75vw] max-w-[28rem] shrink-0 snap-start rounded-2xl bg-slate-100 animate-pulse sm:h-40 sm:w-[48%] sm:max-w-none lg:h-44 lg:w-[31%]" />
              ))}
            </div>
          </div>
        ) : null}

      </div>

      <div className="mx-auto mt-4 grid w-full min-w-0 max-w-7xl gap-4 px-0 pb-6 pt-1 sm:mt-6 sm:gap-6 sm:px-5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:px-6">
        <main className="min-w-0">
          {renderDiscussionSearch()}
          <div className="mb-4 lg:hidden">{renderClubAccountCard()}</div>
          <div>
            <div className="flex items-center gap-5 text-sm font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5"><ArrowUp className="h-4 w-4" /> Most Votes</span>
              <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" /> Newest</span>
            </div>
          </div>

          <section className="mt-2 rounded-none border-x-0 border-slate-200 bg-white px-4 shadow-none sm:rounded-xl sm:border sm:px-6 sm:shadow-sm">
            {loading ? (
              <div>
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="border-b border-slate-100 py-6 last:border-0">
                    <div className="flex gap-4">
                      <div className="hidden h-10 w-10 shrink-0 rounded-full bg-slate-100 animate-pulse sm:block" />
                      <div className="flex-1 space-y-2.5">
                        <div className="flex gap-2">
                          <div className="h-3 w-24 rounded bg-slate-100 animate-pulse" />
                          <div className="h-3 w-16 rounded bg-slate-100 animate-pulse" />
                        </div>
                        <div className="h-5 w-3/4 rounded-lg bg-slate-100 animate-pulse" />
                        <div className="h-3 w-full rounded bg-slate-100 animate-pulse" />
                        <div className="h-3 w-5/6 rounded bg-slate-100 animate-pulse" />
                        <div className="flex gap-3 pt-1">
                          <div className="h-6 w-14 rounded-full bg-slate-100 animate-pulse" />
                          <div className="h-6 w-14 rounded-full bg-slate-100 animate-pulse" />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredRegularPosts.length === 0 && filteredQueries.length === 0 ? (
              <div className="py-14 text-center">
                <p className="font-bold text-slate-900">
                  {filteredPinnedPosts.length > 0 ? "No other discussions matched this view." : "No discussions matched this view."}
                </p>
                <p className="mt-2 text-sm text-slate-500">Try another topic or post a fresh query above.</p>
              </div>
            ) : (
              <>
                {/* Regular posts */}
                {filteredRegularPosts.map((post) => (
                  <OfficialPostRow
                    key={post._id}
                    post={post}
                    isVoted={votedPostIds.has(post._id)}
                    onVote={handleVote}
                  />
                ))}
                {filteredQueries.map((query) => (
                  <QueryRow
                    key={query.id}
                    query={query}
                    isVoted={votedPostIds.has(query.id)}
                    onVote={handleQueryVote}
                  />
                ))}
              </>
            )}
          </section>
        </main>
        <aside className="min-w-0 space-y-3 px-4 sm:px-0 lg:sticky lg:top-24 lg:self-start">
          <div className="hidden lg:block">{renderClubAccountCard()}</div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-950"><BookOpen className="h-5 w-5" /> Explore topics</h2>
            <div className="custom-scrollbar mt-4 max-h-[32rem] space-y-4 overflow-y-auto pr-1 overscroll-contain">
              {exploreItems.map((item) => (
                <div key={item.id} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                  {item.label !== "announcement" && (
                    <p className="text-xs font-bold text-slate-400">#{item.label}</p>
                  )}
                  <p className="mt-1 line-clamp-1 font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-1 text-sm text-slate-500">{item.subtitle}</p>
                </div>
              ))}
              {exploreItems.length === 0 && <p className="text-sm text-slate-500">Club announcements and active queries will show here.</p>}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500 shadow-sm">
            <Link href="/contact" className="font-bold text-indigo-600 hover:underline">Support</Link>
          </div>
        </aside>
      </div>

      {panelMode && (
        <div className="fixed inset-0 z-50 flex justify-end overflow-hidden bg-slate-950/30" onClick={closePanel}>
          <div className="h-[100dvh] max-h-[100dvh] w-full max-w-md overflow-y-auto overscroll-contain bg-white shadow-2xl sm:max-w-lg lg:max-w-xl" onClick={(e) => e.stopPropagation()}>
            <div className={`sticky top-0 z-10 flex items-center justify-between border-b px-4 py-3.5 shadow-sm backdrop-blur sm:px-6 sm:py-4 ${panelMode === "composer" && editingId ? "border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-violet-50/70" : "border-slate-100 bg-white/95"}`}>
              <div className="flex min-w-0 items-center gap-3">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${panelMode === "composer" && editingId ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20" : "bg-indigo-50 text-indigo-600"}`}>
                  {panelMode === "composer" ? <Send className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate font-bold text-slate-900">{panelMode === "composer" ? (editingId ? "Edit post" : "Post update") : "Club account"}</h2>
                    {panelMode === "composer" && editingId && <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-700">Draft refresh</span>}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">{panelMode === "composer" ? (editingId ? "Polish your update before saving" : "Share an update with the network") : "Manage your club presence and posts"}</p>
                </div>
              </div>
              <button onClick={closePanel} className="ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900" aria-label="Close panel"><X className="h-5 w-5" /></button>
            </div>
            <div className={`space-y-4 p-4 sm:p-6 ${panelMode === "composer" ? "bg-gradient-to-b from-slate-50/80 via-white to-white" : ""}`}>
              {panelMode === "composer" ? (
                <>
                  {postState.error && <Message tone="error">{postState.error}</Message>}
                  {postState.success && <Message tone="success">{postState.success}</Message>}
                  <form onSubmit={handleSubmitPost} className="space-y-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold text-slate-900">Tell the network</p>
                          <p className="mt-0.5 text-xs text-slate-500">Start with a clear headline and post type.</p>
                        </div>
                        <Sparkles className="h-4 w-4 text-indigo-500" />
                      </div>
                      <div className="space-y-3">
                        <input required placeholder="Give your post a headline" value={postForm.title} onChange={(e) => setPostForm({ ...postForm, title: e.target.value })} className={`${input} text-base font-semibold`} />
                        <div className="grid gap-3 sm:grid-cols-2">
                          <select value={postForm.type} onChange={(e) => setPostForm({ ...postForm, type: e.target.value })} className={input} aria-label="Post type">
                            {POST_TYPES.map((t) => <option key={t}>{t}</option>)}
                          </select>
                          <input placeholder="Action link (optional)" value={postForm.actionLink} onChange={(e) => setPostForm({ ...postForm, actionLink: e.target.value })} className={input} />
                        </div>
                      </div>
                    </div>
                    {postForm.type === "event" && (
                      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4"><label className="mb-2 block text-xs font-bold uppercase tracking-wider text-amber-800">Event date</label><input type="date" required value={postForm.eventDate} onChange={(e) => setPostForm({ ...postForm, eventDate: e.target.value })} className={`${input} border-amber-200 bg-white`} /></div>
                    )}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                      <div className="mb-3 flex items-center justify-between"><p className="text-sm font-bold text-slate-900">Your message</p><span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Markdown links supported</span></div>
                      <button type="button" onClick={() => {
                        const url = window.prompt("Enter link URL:");
                        const text = window.prompt("Enter link text:");
                        if (url && text) setPostForm((prev) => ({ ...prev, description: `${prev.description} [${text}](${url})` }));
                      }} className="mb-2 inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-xs font-bold text-indigo-600 transition hover:text-indigo-700">
                        <LinkIcon className="h-3.5 w-3.5" />
                        Add inline link
                      </button>
                      <textarea required rows={6} placeholder="What should the community know?" value={postForm.description} onChange={(e) => setPostForm({ ...postForm, description: e.target.value })} className={`${input} resize-none leading-6`} />
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                      <div className="mb-3 flex items-center justify-between"><div><p className="text-sm font-bold text-slate-900">Visuals</p><p className="mt-0.5 text-xs text-slate-500">Choose a crop style after selecting an image.</p></div><ImageIcon className="h-4 w-4 text-indigo-500" /></div>
                      <div className="flex flex-wrap gap-2">
                        {postPhotos.map((f, i) => (
                          <div key={`${f.name}-${i}`} className="relative h-16 w-16 overflow-hidden rounded-xl ring-1 ring-slate-200">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={URL.createObjectURL(f)} alt="" className="h-full w-full object-cover" />
                            <button type="button" onClick={() => setPostPhotos((ps) => ps.filter((_, j) => j !== i))} className="absolute right-1 top-1 rounded-full bg-rose-500 p-0.5 text-white" aria-label="Remove image"><Trash2 className="h-3 w-3" /></button>
                          </div>
                        ))}
                        <button type="button" onClick={() => document.getElementById("discuss-photo-input")?.click()} className="flex h-16 w-16 items-center justify-center rounded-xl border-2 border-dashed border-slate-200 text-slate-400 transition hover:border-indigo-400 hover:text-indigo-500" aria-label="Attach image"><ImageIcon className="h-5 w-5" /></button>
                        <input id="discuss-photo-input" type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setRawCropFile(f); e.target.value = ""; }} />
                      </div>
                    </div>
                    <button type="submit" disabled={postState.loading} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60">
                      <Send className="h-4 w-4" /> {postState.loading ? "Saving..." : editingId ? "Save changes" : "Publish"}
                    </button>
                  </form>
                </>
              ) : account ? (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 via-white to-white p-4 shadow-sm sm:p-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative group">
                        {account.logo?.url ? (
                          <img src={account.logo.url} alt="Club logo" className="h-14 w-14 rounded-2xl border border-white object-cover shadow-sm" />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-xl font-bold text-indigo-700">{account.clubName[0]}</div>
                        )}
                        <label title="Upload club logo" className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-2xl bg-black/45 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
                          {logoUploading ? <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <ImageIcon className="h-5 w-5 text-white" />}
                          <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} disabled={logoUploading} />
                        </label>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="min-w-0 break-words font-bold text-slate-950">{account.clubName}</p>
                          {account.isAuthorized && (
                            <BadgeCheck className="h-4 w-4 shrink-0 fill-blue-500 text-white" aria-label="Verified club" />
                          )}
                        </div>
                        <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span className="break-words">{account.collegeName}</span>
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 space-y-2 border-t border-indigo-100 pt-3">
                      <p className="flex min-w-0 items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-xs font-medium text-slate-700">
                        <Mail className="h-4 w-4 shrink-0 text-indigo-600" />
                        <span className="break-all">{account.email}</span>
                      </p>
                      {account.instagramHandle && (
                        <p className="flex min-w-0 items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-xs font-medium text-slate-700">
                          <AtSign className="h-4 w-4 shrink-0 text-indigo-600" />
                          <span className="break-all">@{account.instagramHandle.replace(/^@/, "")}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {myPosts.length > 0 && (
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-600">My posts</p>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{myPosts.length}</span>
                      </div>
                      <div className="custom-scrollbar max-h-60 space-y-2 overflow-y-auto">
                        {myPosts.map((p) => (
                          <div key={p._id} className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-sm">
                            <div className="min-w-0 flex-1">
                              <p className="line-clamp-2 text-sm font-semibold leading-5 text-slate-900">{p.title}</p>
                              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  p.status === "approved"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : p.status === "rejected"
                                      ? "bg-rose-100 text-rose-800"
                                      : "bg-amber-100 text-amber-800"
                                }`}>{p.status}</span>
                                {p.createdAt && <span className="text-[10px] font-medium text-slate-500">{new Date(p.createdAt).toLocaleDateString()}</span>}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button onClick={() => { setEditingId(p._id); setPostForm({ title: p.title, description: p.description, type: p.type, actionLink: p.actionLink || "", eventDate: p.eventDate ? String(p.eventDate).slice(0, 10) : "" }); setPanelMode("composer"); }} className="rounded-lg px-2.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50">Edit</button>
                              <button onClick={() => handleDeletePost(p._id)} className="rounded-lg p-2 text-rose-500 transition hover:bg-rose-50" aria-label={`Delete ${p.title}`}><Trash2 className="h-4 w-4" /></button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <button onClick={handleLogout} className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-50 py-3 text-sm font-bold text-rose-600 transition hover:bg-rose-100">
                    <LogOut className="h-4 w-4" /> Logout
                  </button>
                </div>
              ) : (
                <>
                  {authState.error && <Message tone="error">{authState.error}</Message>}
                  {authState.success && <Message tone="success">{authState.success}</Message>}
                  <div className="flex gap-2 rounded-xl bg-slate-100 p-1">
                    {(["login", "register"] as const).map((m) => (
                      <button key={m} onClick={() => setAuthMode(m)} className={`flex-1 rounded-lg py-2 text-sm font-semibold capitalize transition ${authMode === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>{m}</button>
                    ))}
                  </div>
                  {authMode === "login" ? (
                    <>
                    <div className="space-y-1">
                      <h3 className="text-xl font-bold tracking-tight text-slate-950">Welcome back</h3>
                      <p className="text-sm leading-5 text-slate-500">Sign in to manage your club&apos;s official updates.</p>
                    </div>
                    <GoogleAuthButton
                      clientId={googleClientId}
                      scriptReady={googleScriptReady}
                      configError={googleConfigError}
                      mode="login"
                      loading={authState.loading}
                      initializedRef={googleInitializedRef}
                      activeModeRef={googleActiveModeRef}
                      credentialHandlerRef={googleCredentialHandlerRef}
                    />
                    <div className="flex items-center gap-3 py-1">
                      <span className="h-px flex-1 bg-slate-200" />
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">or use your password</span>
                      <span className="h-px flex-1 bg-slate-200" />
                    </div>
                    <form onSubmit={handleLogin} className="space-y-4">
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input required type="email" autoComplete="email" placeholder="Email address" value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} className={`${input} pl-10`} />
                      </div>

                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input required type="password" placeholder="Password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} className={`${input} pl-10`} />
                      </div>
                      <button type="submit" disabled={authState.loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60">
                        {authState.loading ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <LogIn className="h-4 w-4" />} Login
                      </button>
                    </form>
                    </>
                  ) : (
                    <>
                    <div className="space-y-1">
                      <h3 className="text-xl font-bold tracking-tight text-slate-950">Create your club account</h3>
                      <p className="text-sm leading-5 text-slate-500">Register your club for verification and official posting access.</p>
                    </div>
                    <form noValidate onSubmit={handleRegister} className="space-y-4">
                      <div className="relative">
                        <ShieldCheck className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input required placeholder="Club / Society name" value={regForm.clubName} onChange={(e) => setRegForm({ ...regForm, clubName: e.target.value })} className={`${input} pl-10`} />
                      </div>
                      <div className="relative">
                        <MapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input required placeholder="College / IIIT" list="college-list" value={regForm.collegeName} onChange={(e) => setRegForm({ ...regForm, collegeName: e.target.value })} className={`${input} pl-10`} />
                      </div>
                      <datalist id="college-list">{colleges.map((c) => <option key={c} value={c} />)}</datalist>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input required type="email" autoComplete="email" placeholder="Email address" value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} className={`${input} pl-10`} />
                      </div>
                      <div className="relative">
                        <AtSign className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input required placeholder="Instagram handle (e.g. @ecelliiitd)" value={regForm.handle} onChange={(e) => setRegForm({ ...regForm, handle: e.target.value })} className={`${input} pl-10`} />
                      </div>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input required type="password" placeholder="Password" value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} className={`${input} pl-10`} />
                      </div>
                      <button type="submit" disabled={authState.loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60">
                        {authState.loading ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <UserPlus className="h-4 w-4" />} Create club account
                      </button>
                    </form>
                    <div className="flex items-center gap-3 py-1">
                      <span className="h-px flex-1 bg-slate-200" />
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">or create with Google</span>
                      <span className="h-px flex-1 bg-slate-200" />
                    </div>
                    <GoogleAuthButton
                      clientId={googleClientId}
                      scriptReady={googleScriptReady}
                      configError={googleConfigError}
                      mode="register"
                      loading={authState.loading}
                      initializedRef={googleInitializedRef}
                      activeModeRef={googleActiveModeRef}
                      credentialHandlerRef={googleCredentialHandlerRef}
                    />
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {account && !panelMode && (
        <button onClick={openComposer} className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-95 md:hidden" aria-label="New post">
          <Plus className="h-6 w-6" />
        </button>
      )}

      {rawCropFile && (
        <ImageCropModal
          file={rawCropFile}
          aspect={1}
          onClose={() => setRawCropFile(null)}
          onCrop={(cropped) => { setPostPhotos((ps) => [...ps, cropped]); setRawCropFile(null); }}
        />
      )}
    </section>
  );
}
