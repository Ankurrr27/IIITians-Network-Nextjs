"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowUp,
  BadgeCheck,
  Eye,
  ImagePlus,
  Instagram,
  Linkedin,
  Link as LinkIcon,
  LogOut,
  MessageCircle,
  Pencil,
  Save,
  ShieldCheck,
  Twitter,
  UserCircle,
} from "lucide-react";
import api from "@/lib/apiClient";
import type { IAlumni, IDiscussPost } from "@/types";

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

type ProfileForm = {
  name: string;
  iiit: string;
  graduationYear: string;
  generation: string;
  branch: string;
  networkPost: string;
  currentRole: string;
  currentCompany: string;
  location: string;
  linkedin: string;
  instagram: string;
  twitter: string;
  bio: string;
  contribution: string;
};

const emptyForm: ProfileForm = {
  name: "",
  iiit: "",
  graduationYear: "",
  generation: "",
  branch: "",
  networkPost: "",
  currentRole: "",
  currentCompany: "",
  location: "",
  linkedin: "",
  instagram: "",
  twitter: "",
  bio: "",
  contribution: "",
};

function updateNavbarPhoto(photoUrl?: string) {
  if (photoUrl) localStorage.setItem("legacyProfilePhoto", photoUrl);
  else localStorage.removeItem("legacyProfilePhoto");
  window.dispatchEvent(new Event("legacy-profile-updated"));
}

type ProfileField = {
  key: keyof ProfileForm;
  label: string;
  type?: "text" | "number" | "url";
  multiline?: boolean;
  wide?: boolean;
};

const fieldGroups: Array<{ title: string; description: string; fields: ProfileField[] }> = [
  {
    title: "Profile & education",
    description: "Keep your name, campus, and batch details up to date.",
    fields: [
      { key: "name", label: "Full name" },
      { key: "iiit", label: "College / IIIT" },
      { key: "generation", label: "Team term or batch" },
      { key: "graduationYear", label: "Graduation year", type: "number" },
      { key: "branch", label: "Branch" },
    ],
  },
  {
    title: "Network & career",
    description: "Share your network role and what you are working on now.",
    fields: [
      { key: "networkPost", label: "Latest network post" },
      { key: "currentRole", label: "Current role / designation" },
      { key: "currentCompany", label: "Current company / organization" },
      { key: "location", label: "Current location" },
    ],
  },
  {
    title: "Links & story",
    description: "Add ways to connect and a short introduction.",
    fields: [
      { key: "linkedin", label: "LinkedIn profile URL", type: "url", wide: true },
      { key: "instagram", label: "Instagram profile URL", type: "url", wide: true },
      { key: "twitter", label: "X / Twitter profile URL", type: "url", wide: true },
      { key: "bio", label: "About you", multiline: true, wide: true },
      { key: "contribution", label: "Network contribution", multiline: true, wide: true },
    ],
  },
];

function profileToForm(profile: IAlumni): ProfileForm {
  return {
    name: profile.name || "",
    iiit: profile.iiit || "",
    graduationYear: profile.graduationYear ? String(profile.graduationYear) : "",
    generation: profile.generation || "",
    branch: profile.branch || "",
    networkPost: profile.networkPost || "",
    currentRole: profile.currentRole || "",
    currentCompany: profile.currentCompany || "",
    location: profile.location || "",
    linkedin: profile.linkedin || "",
    instagram: profile.instagram || "",
    twitter: profile.twitter || "",
    bio: profile.bio || "",
    contribution: profile.contribution || "",
  };
}

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: unknown } } }).response;
    if (typeof response?.data?.message === "string") return response.data.message;
  }
  return error instanceof Error ? error.message : fallback;
}

function getSafeExternalUrl(value?: string) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

function ProfileDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-slate-100 px-0 py-3 sm:rounded-xl sm:border sm:border-slate-200 sm:bg-slate-50/70 sm:px-4 sm:py-3">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function LegacyDiscussPostCard({ post, profile }: { post: IDiscussPost; profile: IAlumni }) {
  const [expanded, setExpanded] = useState(false);
  const images = [
    ...(post.banner?.url ? [post.banner] : []),
    ...(post.photos || []),
  ].filter((image, index, list) => image?.url && list.findIndex((item) => item?.url === image.url) === index);
  const coverUrl = images[0]?.url;
  const date = post.createdAt
    ? new Date(post.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" })
    : "Recent";

  return (
    <article className="border-b border-slate-200 py-4 last:border-b-0 sm:py-5">
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="shrink-0 pt-1">
          {profile.photo?.url ? (
            <Image src={profile.photo.url} alt={profile.name} width={40} height={40} unoptimized className="h-9 w-9 rounded-full object-cover sm:h-10 sm:w-10" />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 text-xs font-bold text-white sm:h-10 sm:w-10">{profile.name?.[0] || "?"}</div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold leading-snug text-slate-950 sm:text-lg lg:text-xl">{post.title}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 sm:text-sm">
            <span className="font-semibold text-slate-800">{post.clubName || profile.name}</span>
            {post.isAuthorisedPost && <BadgeCheck className="h-3.5 w-3.5 fill-sky-500 text-white" />}
            <span>•</span>
            <span>{post.collegeName || profile.iiit}</span>
            <span>•</span>
            <span>{date}</span>
          </div>
          <p className={`mt-2 text-sm leading-relaxed text-slate-600 sm:text-base ${expanded ? "" : "line-clamp-3"}`}>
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
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500 sm:text-sm">
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5"><ArrowUp className="h-3.5 w-3.5" /> {post.upvotes || 0}</span>
            <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {(post.views || 0).toLocaleString("en-IN")}</span>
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

export default function LegacyProfilePage() {
  const router = useRouter();
  const params = useParams<{ emailid?: string }>();
  const profileSlug = typeof params?.emailid === "string" ? params.emailid : "";
  const [profile, setProfile] = useState<IAlumni | null>(null);
  const [discussPosts, setDiscussPosts] = useState<IDiscussPost[]>([]);
  const [hasClubAccount, setHasClubAccount] = useState(false);
  const [canEditProfile, setCanEditProfile] = useState(false);
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [isEditing, setIsEditing] = useState(false);
  const [activeSection, setActiveSection] = useState<"about" | "history" | "details">("about");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authenticating, setAuthenticating] = useState(false);
  const [clientId, setClientId] = useState("");
  const [scriptReady, setScriptReady] = useState(false);
  const [configError, setConfigError] = useState("");
  const [authError, setAuthError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const googleInitializedRef = useRef(false);
  const credentialHandlerRef = useRef<(credential: string) => void>(() => {});

  const handleGoogleCredential = useCallback(async (credential: string) => {
    setAuthenticating(true);
    setAuthError("");
    try {
      const response = await api.post<{ token: string; profile: IAlumni }>(
        "/alumni/profile/google",
        { credential }
      );
      localStorage.setItem("legacyProfileToken", response.data.token);
      localStorage.setItem("legacyProfileEmail", response.data.profile.email);
      setProfile(response.data.profile);
      setCanEditProfile(true);
      setForm(profileToForm(response.data.profile));
      setPhotoFile(null);
      setIsEditing(false);
      updateNavbarPhoto(response.data.profile.photo?.url);
      router.replace(`/profile/${encodeURIComponent(response.data.profile.email.split("@")[0])}`);
    } catch (error: unknown) {
      setAuthError(getErrorMessage(error, "Could not sign in with Google."));
    } finally {
      setAuthenticating(false);
    }
  }, [router]);

  useEffect(() => {
    credentialHandlerRef.current = handleGoogleCredential;
  }, [handleGoogleCredential]);

  useEffect(() => {
    let active = true;
    api.get("/discuss-accounts/google")
      .then((response) => {
        const nextClientId = response.data?.clientId;
        if (typeof nextClientId !== "string") throw new Error("Google sign-in is not configured.");
        if (active) setClientId(nextClientId);
      })
      .catch((error: unknown) => {
        if (active) setConfigError(getErrorMessage(error, "Google sign-in is unavailable."));
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const container = googleButtonRef.current;
    if (loading || profile || !clientId || !scriptReady || !window.google || !container) return;

    container.replaceChildren();
    if (!googleInitializedRef.current) {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response.credential) credentialHandlerRef.current(response.credential);
        },
        context: "signin",
      });
      googleInitializedRef.current = true;
    }
    window.google.accounts.id.renderButton(container, {
      theme: "outline",
      size: "large",
      text: "signin_with",
      shape: "rectangular",
      logo_alignment: "left",
      width: Math.min(400, Math.max(220, container.clientWidth)),
    });
  }, [clientId, scriptReady, loading, profile]);

  useEffect(() => {
    let active = true;
    setIsEditing(false);
    setCanEditProfile(false);
    setProfile(null);
    const token = localStorage.getItem("legacyProfileToken");
    if (!token) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    const profileEndpoint = profileSlug
      ? `/alumni/profile/${encodeURIComponent(profileSlug)}`
      : "/alumni/profile/me";

    api.get<{ profile: IAlumni }>("/alumni/profile/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((ownerResponse) => {
        if (!active) return null;
        localStorage.setItem("legacyProfileEmail", ownerResponse.data.profile.email);
        updateNavbarPhoto(ownerResponse.data.profile.photo?.url);
        if (!profileSlug) return ownerResponse;
        return api.get<{ profile: IAlumni }>(profileEndpoint, {
          headers: { Authorization: `Bearer ${token}` },
        });
      })
      .then((response) => {
        if (!active || !response) return;
        setProfile(response.data.profile);
        setCanEditProfile(
          !profileSlug || localStorage.getItem("legacyProfileEmail")?.toLowerCase() === response.data.profile.email.toLowerCase()
        );
        setForm(profileToForm(response.data.profile));
        setIsEditing(false);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const status = (error as { response?: { status?: number } }).response?.status;
        if (status === 401 || status === 404) {
          localStorage.removeItem("legacyProfileToken");
          localStorage.removeItem("legacyProfileEmail");
          updateNavbarPhoto();
        }
        setAuthError(getErrorMessage(error, "Could not load your legacy profile."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [profileSlug]);

  useEffect(() => {
    if (!profile?.email) {
      setDiscussPosts([]);
      return;
    }

    let active = true;
    api.get<IDiscussPost[]>("/discuss", { params: { email: profile.email } })
      .then((response) => {
        if (active) setDiscussPosts(response.data || []);
      })
      .catch(() => {
        if (active) setDiscussPosts([]);
      });

    return () => {
      active = false;
    };
  }, [profile?.email]);

  useEffect(() => {
    if (!profile?.email) {
      setHasClubAccount(false);
      return;
    }

    let active = true;
    api.get<{ exists: boolean }>("/discuss-accounts/public", { params: { email: profile.email } })
      .then((response) => {
        if (active) setHasClubAccount(Boolean(response.data?.exists));
      })
      .catch(() => {
        if (active) setHasClubAccount(false);
      });

    return () => {
      active = false;
    };
  }, [profile?.email]);

  const handleFieldChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const token = localStorage.getItem("legacyProfileToken");
    if (!token) {
      setAuthError("Sign in with Google before saving changes.");
      setProfile(null);
      return;
    }

    setSaving(true);
    setSaveMessage("");
    setAuthError("");
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => formData.append(key, value));
      if (photoFile) formData.append("photo", photoFile);

      const response = await api.put<{ message: string; profile: IAlumni }>(
        "/alumni/profile/me",
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setProfile(response.data.profile);
      setForm(profileToForm(response.data.profile));
      setPhotoFile(null);
      setIsEditing(false);
      updateNavbarPhoto(response.data.profile.photo?.url);
      setSaveMessage(response.data.message);
    } catch (error: unknown) {
      setAuthError(getErrorMessage(error, "Could not save your profile changes."));
    } finally {
      setSaving(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("legacyProfileToken");
    localStorage.removeItem("legacyProfileEmail");
    updateNavbarPhoto();
    setProfile(null);
    setCanEditProfile(false);
    setForm(emptyForm);
    setIsEditing(false);
    setPhotoFile(null);
    setSaveMessage("");
    setAuthError("");
    router.replace("/legacy/profile");
  };

  const inputClass =
    "mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";
  const isTeamMember = profile?.legacyType === "team_member";
  const educationDetails = profile
    ? [
        { label: "College / IIIT", value: profile.iiit },
        { label: "Branch", value: profile.branch || "" },
        { label: "Team term / batch", value: profile.generation || "" },
        { label: "Graduation year", value: profile.graduationYear ? String(profile.graduationYear) : "" },
      ].filter((detail) => detail.value)
    : [];
  const networkDetails = profile
    ? [
        { label: "Latest network post", value: profile.networkPost || "" },
        { label: "Current role", value: profile.currentRole || "" },
        { label: "Company / organization", value: profile.currentCompany || "" },
        { label: "Location", value: profile.location || "" },
      ].filter((detail) => detail.value)
    : [];
  const socialLinks = profile
    ? [
         { label: "LinkedIn", url: getSafeExternalUrl(profile.linkedin), icon: Linkedin },
         { label: "Instagram", url: getSafeExternalUrl(profile.instagram), icon: Instagram },
         { label: "X / Twitter", url: getSafeExternalUrl(profile.twitter), icon: Twitter },
      ].filter((link) => link.url)
    : [];

  return (
    <main className="min-h-screen bg-white pb-12 pt-24 text-slate-950 sm:pt-28">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
        onError={() => setConfigError("Google sign-in could not load. Check your connection and try again.")}
      />
      <div className="relative ui-page-shell space-y-5">
        <div className="pointer-events-none absolute left-1/2 top-8 h-72 w-72 -translate-x-1/2 rounded-full bg-indigo-100/50 blur-3xl" aria-hidden="true" />
        {loading && (
          <div className="mx-auto max-w-7xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" aria-label="Loading profile">
            <div className="flex flex-col gap-4 border-b border-indigo-100 bg-white px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <div className="flex items-center gap-5">
                <div className="h-24 w-24 shrink-0 animate-pulse rounded-3xl bg-slate-200 sm:h-28 sm:w-28" />
                <div className="space-y-2">
                  <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
                  <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />
                  <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-52 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
              <div className="flex gap-2">
                <div className="h-10 w-28 animate-pulse rounded-xl bg-slate-200" />
                <div className="h-10 w-24 animate-pulse rounded-xl bg-slate-100" />
              </div>
            </div>
            <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-2">
              {["Education & campus", "Network & career"].map((label) => (
                <div key={label} className="rounded-2xl border border-slate-200 p-4 sm:p-5">
                  <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
                  <div className="mt-2 h-3 w-64 animate-pulse rounded bg-slate-100" />
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {[1, 2, 3, 4].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}
                  </div>
                </div>
              ))}
              <div className="rounded-2xl border border-slate-200 p-4 sm:col-span-2 sm:p-5">
                <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
                <div className="mt-2 h-3 w-56 animate-pulse rounded bg-slate-100" />
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {[1, 2, 3, 4].map((item) => <div key={item} className="h-14 animate-pulse rounded-xl bg-slate-100" />)}
                </div>
              </div>
            </div>
          </div>
        )}

        <section className={`relative mx-auto max-w-2xl ${loading || profile ? "hidden" : ""}`}>
          <div className="px-1 py-5 sm:px-6 sm:py-14">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden">
                <Image src="/legacy-graduate-avatar.png" alt="" width={48} height={48} unoptimized className="h-full w-full object-contain" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">IIITians Network · Legacy</p>
                <p className="mt-1 text-sm font-semibold text-slate-700">Member-only profile access</p>
              </div>
            </div>

            <h1 className="mt-6 text-3xl font-black leading-tight tracking-tight text-slate-950 sm:mt-10 sm:text-5xl">Continue with Google</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600 sm:mt-4 sm:leading-7 sm:text-base">
              Use the Google account with the same verified email address as your existing legacy profile.
            </p>

            {(authError || configError) && (
              <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-700">
                {authError || configError}
              </p>
            )}

            <div className="mt-5 flex min-h-11 justify-start sm:mt-8 sm:min-h-12" aria-busy={authenticating}>
              {clientId && scriptReady ? (
                <div className={`w-full max-w-sm ${authenticating ? "pointer-events-none opacity-60" : ""}`}>
                  <div ref={googleButtonRef} className="flex min-h-11 w-full justify-center" />
                </div>
              ) : !configError ? (
                <p className="self-center text-sm font-medium text-slate-500">Loading Google sign-in...</p>
              ) : null}
            </div>

            <div className="hidden">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-indigo-600" /> Verified email</span>
              <span className="inline-flex items-center gap-1.5"><UserCircle className="h-4 w-4 text-indigo-600" /> Existing profile only</span>
              <span className="inline-flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-indigo-600" /> Secure access</span>
            </div>

            <div className="hidden">
              <p className="text-xs leading-5 text-slate-600">
                Only an existing profile linked to that email can be opened. Your profile email is verified by Google and cannot be changed here.
              </p>
            </div>
          </div>
        </section>

        {profile && !isEditing && (
          <section className="ui-panel mx-auto max-w-7xl overflow-hidden">
            <div className="flex flex-col gap-5 border-b border-indigo-100 bg-white px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-slate-100 text-slate-400 shadow-lg shadow-indigo-100/70 ring-1 ring-indigo-100 sm:h-28 sm:w-28">
                  {profile.photo?.url ? (
                    <Image src={profile.photo.url} alt={`${profile.name} profile`} width={144} height={144} unoptimized className="h-full w-full object-cover" />
                  ) : (
                    <UserCircle className="h-10 w-10" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <h1 className="break-words text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">{profile.name}</h1>
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-50 text-blue-600" title="Email verified" aria-label="Email verified">
                      <BadgeCheck className="h-3.5 w-3.5 fill-blue-500 text-white" />
                    </span>
                  </div>
                  <div className="mt-1 flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-600 sm:text-sm">
                    {profile.networkPost && <span>{profile.networkPost}</span>}
                    {profile.networkPost && profile.iiit && <span className="text-slate-300">·</span>}
                    {profile.iiit && <span>{profile.iiit}</span>}
                  </div>
                  {profile.email && <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">{profile.email}</p>}
                  {socialLinks.length > 0 && (
                    <div className="mt-2 flex items-center gap-2">
                      {socialLinks.map((link) => {
                        const SocialIcon = link.icon;
                        return (
                          <a key={link.label} href={link.url} target="_blank" rel="noreferrer" title={link.label} aria-label={link.label} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700">
                            <SocialIcon className={`h-4 w-4 ${link.label === "LinkedIn" ? "text-[#0A66C2]" : link.label === "Instagram" ? "text-[#E4405F]" : "text-slate-950"}`} />
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-nowrap">
                {hasClubAccount && (
                  <Link
                    href={`/club/${encodeURIComponent(profile.email.split("@")[0])}`}
                    className="ui-button ui-button-ghost inline-flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap px-2 text-[11px] font-bold sm:flex-none sm:gap-2 sm:px-4 sm:text-xs"
                  >
                    Discuss profile
                  </Link>
                )}
                {canEditProfile && (
                <button
                  type="button"
                  onClick={() => {
                    setForm(profileToForm(profile));
                    setPhotoFile(null);
                    setAuthError("");
                    setSaveMessage("");
                    setIsEditing(true);
                  }}
                  className="ui-button ui-button-primary inline-flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap px-2 text-[11px] font-bold sm:flex-none sm:gap-2 sm:px-4 sm:text-xs"
                >
                  <Pencil className="h-4 w-4" />
                  Edit profile
                </button>
                )}
                <button type="button" onClick={logout} className="inline-flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-[var(--ui-radius-control)] border border-rose-200 bg-rose-50 px-2 text-[11px] font-bold text-rose-700 transition hover:border-rose-300 hover:bg-rose-100 sm:flex-none sm:gap-2 sm:text-xs">
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            </div>

             <div className="border-b border-slate-200 bg-slate-50/60 px-4 py-0 sm:px-5">
               <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-white p-1">
                 {([
                   ["about", "About & contribution"],
                   ["history", "Network history"],
                   ["details", "Education & career"],
                 ] as const).map(([key, label]) => (
                   <button key={key} type="button" onClick={() => setActiveSection(key)} style={activeSection === key ? { backgroundColor: "#4f46e5", backgroundImage: "none" } : undefined} className={`rounded-lg px-2 py-2 text-[11px] font-bold transition sm:text-xs ${activeSection === key ? "text-white shadow-sm" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}>
                     {label}
                   </button>
                 ))}
               </div>
             </div>

             <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-2">
              {saveMessage && (
                <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 lg:col-span-2">
                  {saveMessage}
                </p>
              )}
              {authError && (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 lg:col-span-2">
                  {authError}
                </p>
              )}

              {activeSection === "details" && educationDetails.length > 0 && (
                <section className="border-t border-slate-200 px-1 py-5 order-3">
                  <div className="mb-3">
                    <h2 className="text-sm font-extrabold text-slate-900">Education & campus</h2>
                    <p className="mt-1 text-xs leading-5 text-slate-500">The academic details linked to your Legacy profile.</p>
                  </div>
                   <div className="grid gap-3 sm:grid-cols-2">
                    {educationDetails.map((detail) => (
                      <ProfileDetail key={detail.label} label={detail.label} value={detail.value} />
                    ))}
                  </div>
                </section>
              )}

              {activeSection === "details" && networkDetails.length > 0 && (
                <section className="border-t border-slate-200 px-1 py-5 order-4">
                  <div className="mb-3">
                    <h2 className="text-sm font-extrabold text-slate-900">Network & career</h2>
                    <p className="mt-1 text-xs leading-5 text-slate-500">Your latest network role and current professional details.</p>
                  </div>
                   <div className="grid gap-3 sm:grid-cols-2">
                    {networkDetails.map((detail) => (
                    <ProfileDetail key={detail.label} label={detail.label} value={detail.value} />
                    ))}
                  </div>
                </section>
              )}

              {activeSection === "history" && !!profile.roleHistory?.length && (
                <section className="border-t border-slate-200 px-1 py-5 lg:col-span-2 order-2">
                  <div className="mb-3">
                    <h2 className="text-sm font-extrabold text-slate-900">Network history</h2>
                    <p className="mt-1 text-xs leading-5 text-slate-500">Past teams and positions in the network.</p>
                  </div>
                   <div className="grid gap-2 sm:grid-cols-2">
                    {profile.roleHistory.map((item, index) => (
                       <div key={`${item.team}-${item.role}-${item.year}-${index}`} className="flex items-center gap-2 border-b border-slate-100 bg-transparent px-0 py-2 sm:rounded-xl sm:border-0 sm:bg-slate-50 sm:px-3 sm:py-2">
                         <span className={index === 0
                           ? "h-2 w-2 shrink-0 rounded-full bg-indigo-600 ring-4 ring-indigo-100"
                           : "h-2 w-2 shrink-0 rounded-full border-2 border-indigo-600 bg-transparent"} />
                         <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                          <div>
                             <p className="break-words text-xs font-bold text-slate-900 sm:text-sm">{item.role || "Team member"}</p>
                             <p className="text-[10px] font-medium text-slate-500 sm:text-xs">{item.team || "IIITians Network"}</p>
                          </div>
                          {item.year && (
                             <span className="inline-flex w-fit shrink-0 rounded-full bg-white px-2 py-1 text-[9px] font-bold text-indigo-700 ring-1 ring-indigo-100">
                              {item.year}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {activeSection === "about" && (profile.bio || profile.contribution) && (
                <section className="grid gap-4 sm:grid-cols-2 lg:col-span-2 order-1">
                  {profile.bio && (
                     <div className={`${profile.contribution ? "" : "sm:col-span-2"} border-t border-slate-200 px-1 py-5`}>
                      <h2 className="text-sm font-extrabold text-slate-900">About</h2>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{profile.bio}</p>
                    </div>
                  )}
                  {profile.contribution && (
                     <div className="border-t border-slate-200 px-1 py-5">
                      <h2 className="text-sm font-extrabold text-slate-900">Network contribution</h2>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{profile.contribution}</p>
                    </div>
                  )}
                </section>
              )}


              <section className="border-t border-slate-200 px-1 py-5 lg:col-span-2 order-6">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                      <MessageCircle className="h-4 w-4 text-indigo-600" />
                      Discuss posts
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-slate-500">Approved posts connected to this Legacy profile email.</p>
                  </div>
                  {discussPosts.length > 0 && <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-black text-indigo-700">{discussPosts.length}</span>}
                </div>
                <div className="mt-1">
                  {discussPosts.length > 0 ? discussPosts.map((post) => (
                    <LegacyDiscussPostCard key={post._id} post={post} profile={profile} />
                  )) : (
                    <p className="py-6 text-sm font-semibold text-slate-500">No approved Discuss posts are connected to this email yet.</p>
                  )}
                </div>
              </section>
            </div>
          </section>
        )}

        {profile && isEditing && (
          <section className="mx-auto max-w-6xl overflow-hidden bg-transparent">
            <div className="relative flex flex-col gap-4 overflow-hidden border-b border-slate-200 bg-transparent px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:border-indigo-100 sm:bg-white sm:px-8 sm:py-6">
              <div className="absolute -right-10 -top-20 h-56 w-56 rounded-full bg-indigo-100/60 blur-3xl" aria-hidden="true" />
              <div className="relative flex items-center gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-indigo-600">Your account</p>
                  <h1 className="mt-0.5 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">Edit your legacy profile</h1>
                  <p className="mt-1 text-sm text-slate-600">Keep your network profile current and easy to find.</p>
                </div>
              </div>
              <div className="relative flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setForm(profileToForm(profile));
                    setPhotoFile(null);
                    setIsEditing(false);
                  }}
                  className="ui-button ui-button-ghost inline-flex min-h-10 items-center justify-center px-3 text-xs"
                >
                  Cancel
                </button>
                <button type="button" onClick={logout} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[var(--ui-radius-control)] border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 transition hover:border-rose-300 hover:bg-rose-100">
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-4 px-4 py-4 sm:p-6">
              <div className="flex flex-row flex-wrap items-center gap-3 rounded-none border-0 border-b border-slate-200 bg-transparent px-0 pb-4 sm:rounded-2xl sm:border sm:border-indigo-100 sm:bg-slate-50 sm:p-5">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 text-slate-400 sm:border-2 sm:border-white sm:bg-white sm:shadow-sm sm:ring-1 sm:ring-indigo-100">
                  {profile.photo?.url ? (
                    <Image src={profile.photo.url} alt={`${profile.name} profile`} width={96} height={96} unoptimized className="h-full w-full object-cover" />
                  ) : (
                    <UserCircle className="h-10 w-10" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">Profile photo</p>
                  <p className="mt-0.5 text-xs text-slate-500">Shown beside your name on the Legacy page.</p>
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700">
                    <ImagePlus className="h-4 w-4" />
                    Choose image
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(event) => setPhotoFile(event.target.files?.[0] || null)}
                    />
                  </label>
                  <p className="mt-1 text-xs text-slate-500">{photoFile?.name || "Optional. Maximum 8 MB."}</p>
                </div>
                <div className="min-w-0 sm:ml-auto sm:text-right">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-700">
                    <BadgeCheck className="h-3.5 w-3.5 fill-blue-500 text-white" />
                    Verified email
                  </span>
                  <p className="mt-1.5 break-all text-sm font-semibold text-slate-800">{profile.email}</p>
                </div>
              </div>

              {saveMessage && (
                <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  {saveMessage}
                </p>
              )}
              {authError && (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {authError}
                </p>
              )}

              <div className="grid items-start gap-4 lg:grid-cols-2">
                {!!profile.roleHistory?.length && (
                <section className="order-2 rounded-none border-0 border-b border-slate-200 bg-transparent px-0 pb-4 lg:col-span-2 sm:rounded-2xl sm:border sm:bg-slate-50/60 sm:p-5">
                  <div className="mb-3">
                    <h2 className="text-sm font-extrabold text-slate-900">Network history</h2>
                    <p className="mt-1 text-xs leading-5 text-slate-500">Your network history is managed from active term records.</p>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {profile.roleHistory.map((item, index) => (
                      <div key={`edit-${item.team}-${item.role}-${item.year}-${index}`} className="flex items-center justify-between gap-3 border-b border-slate-200 px-0 py-2.5 last:border-b-0 sm:rounded-xl sm:border-0 sm:bg-white sm:px-3.5 sm:py-2.5 sm:ring-1 sm:ring-slate-200">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900">{item.role || "Team member"}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{item.team || "IIITians Network"}</p>
                        </div>
                        {item.year && <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-bold text-indigo-700">{item.year}</span>}
                      </div>
                    ))}
                  </div>
                </section>
                )}

                {[fieldGroups[2], fieldGroups[0], fieldGroups[1]].map((group, index) => (
                  <section key={group.title} className={`self-start rounded-none border-0 border-b border-slate-200 bg-transparent px-0 pb-4 sm:rounded-2xl sm:border sm:bg-white sm:p-5 ${group.title === "Links & story" ? "order-1 lg:col-span-2" : index === 1 ? "order-3" : "order-4"}`}>
                    <div className="mb-3 border-b border-slate-100 pb-3">
                      <h2 className="text-sm font-extrabold text-slate-900">{group.title}</h2>
                      <p className="mt-1 text-xs leading-5 text-slate-500">{group.description}</p>
                    </div>
                    <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                      {group.fields.map((field) => {
                        const required = field.key === "name" || field.key === "iiit" ||
                          (!isTeamMember && ["generation", "branch", "graduationYear"].includes(field.key));
                        return (
                          <label key={field.key} className={`block text-sm font-semibold text-slate-700 ${field.wide ? "sm:col-span-2" : ""}`}>
                            {field.label}
                            {field.multiline ? (
                              <textarea
                                name={field.key}
                                value={form[field.key]}
                                onChange={handleFieldChange}
                                rows={4}
                                maxLength={field.key === "bio" ? 500 : 800}
                                className={`${inputClass} min-h-28 resize-y`}
                              />
                            ) : (
                              <input
                                name={field.key}
                                type={field.type || "text"}
                                value={form[field.key]}
                                onChange={handleFieldChange}
                                required={required}
                                min={field.key === "graduationYear" ? 2000 : undefined}
                                max={field.key === "graduationYear" ? 2100 : undefined}
                                className={inputClass}
                              />
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-5 text-slate-500">Your changes will update the information shown on your public Legacy profile.</p>
                <button type="submit" disabled={saving} className="ui-button ui-button-primary inline-flex min-h-11 w-full items-center justify-center gap-2 text-sm font-bold sm:w-auto sm:px-6">
                  <Save className="h-4 w-4" />
                  {saving ? "Saving profile..." : "Save changes"}
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </main>
  );
}
