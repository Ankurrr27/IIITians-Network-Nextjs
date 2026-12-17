import React, { useState, useMemo } from "react";
import { Building2, Images, Users, Pencil, Trash2, ExternalLink, Link2 } from "lucide-react";
import api from "@/lib/apiClient";
import type { ICollege, ClubLink, ITeamMember } from "@/types";
import StatusMessage from "./StatusMessage";
import { AssetPicker, MultiAssetPicker } from "./AssetPicker";

function responseMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: unknown } } }).response;
    if (typeof response?.data?.message === "string") return response.data.message;
  }
  return fallback;
}

interface EditCollegeSectionProps {
  colleges: ICollege[];
  collegeLoading: boolean;
  teamMembers: ITeamMember[];
  onSuccess: () => void;
}

const COLLEGE_PLACEHOLDER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'><rect width='100' height='100' fill='%23f1f5f9'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='14' fill='%2394a3b8'>No Image</text></svg>";

const initialCollegeForm = {
  name: "",
  website: "",
  clubLink: "",
  clubLinks: [{ name: "", url: "" }] as ClubLink[],
  description: "",
};

export default function EditCollegeSection({
  colleges,
  collegeLoading,
  teamMembers,
  onSuccess,
}: EditCollegeSectionProps) {
  const [editId, setEditId] = useState("");
  const [form, setForm] = useState(initialCollegeForm);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [logoFile, setLogoFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const teamCountMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    teamMembers.forEach((member) => {
      const key = (member.iiit || "").trim().toLowerCase();
      if (!key) return;
      const uniqueMemberKey =
        (member.email || "").trim().toLowerCase() ||
        `${(member.name || "").trim().toLowerCase()}::${key}`;
      if (!uniqueMemberKey) return;
      if (!map.has(key)) {
        map.set(key, new Set());
      }
      map.get(key)!.add(uniqueMemberKey);
    });
    return map;
  }, [teamMembers]);

  const getCollegeTeamCount = (collegeName: string) =>
    teamCountMap.get((collegeName || "").trim().toLowerCase())?.size || 0;

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleClubLinkChange = (index: number, field: keyof ClubLink, value: string) => {
    setForm((prev) => ({
      ...prev,
      clubLinks: prev.clubLinks.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const addClubLinkRow = () => {
    setForm((prev) => ({
      ...prev,
      clubLinks: [...prev.clubLinks, { name: "", url: "" }],
    }));
  };

  const removeClubLinkRow = (index: number) => {
    setForm((prev) => ({
      ...prev,
      clubLinks:
        prev.clubLinks.length === 1
          ? [{ name: "", url: "" }]
          : prev.clubLinks.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const sanitizeClubLinks = (links: ClubLink[] = []) =>
    links
      .map((item) => ({
        name: (item?.name || "").trim(),
        url: (item?.url || "").trim(),
      }))
      .filter((item) => item.name && item.url);

  const uploadAsset = async (collegeId: string, type: "photo" | "logo", file: File | null) => {
    if (!file) return;
    const formData = new FormData();
    formData.append(type, file);
    await api.patch(`/colleges/${collegeId}/${type}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  };

  const uploadGallery = async (collegeId: string, files: File[]) => {
    if (!files?.length) return;
    const formData = new FormData();
    files.forEach((file) => formData.append("images", file));
    await api.patch(`/colleges/${collegeId}/gallery`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  };

  const startEdit = (college: ICollege) => {
    setEditId(college._id);
    setForm({
      name: college.name || "",
      website: college.website || "",
      clubLink: college.clubLink || "",
      clubLinks:
        college.clubLinks && college.clubLinks.length > 0
          ? college.clubLinks.map((item) => ({
              name: item.name || "",
              url: item.url || "",
            }))
          : [{ name: "", url: "" }],
      description: college.description || "",
    });
    setPhotoFile(null);
    setGalleryFiles([]);
    setLogoFile(null);
    setError("");
    setSuccess("");
  };

  const cancelEdit = () => {
    setEditId("");
    setForm(initialCollegeForm);
    setPhotoFile(null);
    setGalleryFiles([]);
    setLogoFile(null);
  };

  const handleUpdate = async (id: string) => {
    if (loading) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await api.patch(`/colleges/${id}`, {
        name: form.name,
        website: form.website,
        clubLink: form.clubLink,
        clubLinks: sanitizeClubLinks(form.clubLinks),
        description: form.description,
      });

      await uploadAsset(id, "photo", photoFile);
      await uploadGallery(id, galleryFiles);
      await uploadAsset(id, "logo", logoFile);

      setEditId("");
      setForm(initialCollegeForm);
      setPhotoFile(null);
      setGalleryFiles([]);
      setLogoFile(null);
      setSuccess("College updated successfully.");
      onSuccess();
    } catch (err: unknown) {
      setError(responseMessage(err, "Could not update college."));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}" permanently?`))
      return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`/colleges/${id}`);
      setSuccess("College removed successfully.");
      onSuccess();
    } catch (err: unknown) {
      setError(responseMessage(err, "Could not remove college."));
    }
  };

  return (
    <section className="bg-white">
      <div className="mb-3 flex items-center gap-2 border-b border-slate-300 pb-2">
        <Building2 className="h-4 w-4 text-slate-600" />
        <h2 className="text-lg font-semibold text-slate-900">College directory</h2>
      </div>

      {error && <StatusMessage tone="error">{error}</StatusMessage>}
      {success && <StatusMessage tone="success">{success}</StatusMessage>}

      <div className="divide-y-2 divide-slate-300">
        {collegeLoading ? (
          <StatusMessage>Loading colleges...</StatusMessage>
        ) : colleges.length === 0 ? (
          <StatusMessage>No colleges found yet.</StatusMessage>
        ) : (
          colleges.map((college) => {
            const isEditing = editId === college._id;
            const existingGallery = college.gallery || [];
            const coverPhotos = [
              ...(college.photo?.url ? [college.photo] : []),
              ...existingGallery,
            ];
            const mainPhotoUrl =
              (photoFile && isEditing
                ? URL.createObjectURL(photoFile)
                : college.photo?.url) || COLLEGE_PLACEHOLDER;
            const logoUrl =
              (logoFile && isEditing
                ? URL.createObjectURL(logoFile)
                : college.logo?.url) || COLLEGE_PLACEHOLDER;

            return (
              <div
                key={college._id}
                className="py-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={logoUrl}
                            alt={`${college.name} logo`}
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div>
                          <div className="text-lg font-bold leading-tight text-slate-900 sm:text-xl">
                            {college.name}
                          </div>
                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Images className="h-3 w-3 text-indigo-500" />
                              {coverPhotos.length
                                ? `${coverPhotos.length} photo${coverPhotos.length > 1 ? "s" : ""}`
                                : "No college photos"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="h-3 w-3 text-emerald-600" />
                              {getCollegeTeamCount(college.name)} team members
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          isEditing ? cancelEdit() : startEdit(college)
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                          isEditing
                            ? "text-slate-600 hover:bg-slate-100"
                            : "text-indigo-700 hover:bg-indigo-50"
                        }`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        {isEditing ? "Cancel" : "Edit"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(college._id, college.name)}
                        aria-label={`Delete ${college.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-600 transition hover:bg-rose-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="space-y-4 pt-2 border-t border-slate-100">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <AssetPicker
                          title="Main college photo"
                          helper="This is the large public cover image."
                          file={photoFile}
                          existingUrl={mainPhotoUrl}
                          fallback={COLLEGE_PLACEHOLDER}
                          onPick={(file) => setPhotoFile(file)}
                        />
                        <AssetPicker
                          title="College logo"
                          helper="Smaller identity mark used near the college name."
                          file={logoFile}
                          existingUrl={logoUrl}
                          fallback={COLLEGE_PLACEHOLDER}
                          onPick={(file) => setLogoFile(file)}
                        />
                      </div>

                      <MultiAssetPicker
                        title="Extra gallery photos"
                        helper="Add more campus visuals."
                        files={galleryFiles}
                        existingUrls={existingGallery.map((item) => item.url)}
                        onPick={(files) => setGalleryFiles((prev) => [...prev, ...files])}
                      />

                      <div className="space-y-3">
                        <input
                          type="text"
                          name="name"
                          value={form.name}
                          onChange={handleChange}
                          placeholder="College name (e.g. IIIT Kota)"
                          className="w-full rounded-2xl border border-stone-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/10"
                        />
                        <input
                          type="text"
                          name="website"
                          value={form.website}
                          onChange={handleChange}
                          placeholder="Official website url"
                          className="w-full rounded-2xl border border-stone-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/10"
                        />
                        <input
                          type="text"
                          name="clubLink"
                          value={form.clubLink}
                          onChange={handleChange}
                          placeholder="Student Portal / Login Link"
                          className="w-full rounded-2xl border border-stone-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/10"
                        />
                      </div>

                      <div className="border-y border-slate-200 py-3">
                        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2">
                          <div>
                            <div className="text-sm font-bold text-slate-900">Clubs and societies</div>
                            <div className="text-xs text-slate-500 font-semibold">Named links shown on the public college card.</div>
                          </div>
                          <button
                            type="button"
                            onClick={addClubLinkRow}
                            className="text-xs font-semibold text-indigo-700 hover:text-indigo-900"
                          >
                            Add Link
                          </button>
                        </div>

                        <div className="mt-2 space-y-2">
                          {form.clubLinks.map((item, index) => (
                            <div key={`edit-club-link-${index}`} className="grid gap-3 md:grid-cols-[0.8fr_1.2fr_auto]">
                              <input
                                type="text"
                                placeholder="e.g. E-Cell IIIT Kota"
                                value={item.name}
                                onChange={(event) =>
                                  handleClubLinkChange(index, "name", event.target.value)
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-2"
                              />
                              <input
                                type="text"
                                placeholder="e.g. https://linktr.ee/ecelliiitkota"
                                value={item.url}
                                onChange={(event) =>
                                  handleClubLinkChange(index, "url", event.target.value)
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-2"
                              />
                              <button
                                type="button"
                                onClick={() => removeClubLinkRow(index)}
                                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                              >
                                Remove
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <textarea
                        name="description"
                        rows={4}
                        value={form.description}
                        onChange={handleChange}
                        placeholder="College description..."
                        className="w-full rounded-2xl border border-stone-200 bg-slate-50 px-4 py-3 text-sm font-semibold leading-relaxed text-slate-700 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/10"
                      />

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdate(college._id)}
                          disabled={loading}
                          className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-6 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 shadow-sm"
                        >
                          <Pencil className="h-4 w-4" />
                          Save Changes
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {college.description ? (
                        <p className="text-sm leading-relaxed text-slate-600">
                          {college.description}
                        </p>
                      ) : (
                        <p className="text-sm text-slate-400 italic">
                          No description added yet.
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {college.website && (
                          <a
                            href={college.website}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Website
                          </a>
                        )}
                        {college.clubLinks && college.clubLinks.length > 0
                          ? college.clubLinks
                              .filter((item) => item?.name && item?.url)
                              .map((item, index) => (
                                <a
                                  key={`${item.name}-${index}`}
                                  href={item.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline"
                                >
                                  <Link2 className="h-3.5 w-3.5 text-slate-400" />
                                  {item.name}
                                </a>
                              ))
                          : college.clubLink && (
                              <a
                                href={college.clubLink}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline"
                              >
                                <Link2 className="h-3.5 w-3.5 text-slate-400" />
                                Club link
                              </a>
                            )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
