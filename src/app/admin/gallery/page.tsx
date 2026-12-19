"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Building2,
  Images,
  Trash2,
  Sparkles,
  AlertCircle,
  LayoutGrid,
  Filter,
  ImagePlus,
  Save,
} from "lucide-react";
import api from "@/lib/apiClient";
import AdminLayout from "@/components/AdminLayout";
import type { ICollege, GalleryImage } from "@/types";
import { AdminHeader, AdminStatCard } from "@/components/admin/AdminHeader";

const categoryOptions = [
  { value: "", label: "Uncategorized" },
  { value: "infrastructure", label: "Infrastructure" },
  { value: "clubs", label: "Clubs" },
  { value: "events", label: "Events" },
  { value: "others", label: "Others" },
];

interface FlatGalleryImage extends GalleryImage {
  collegeName: string;
  collegeId: string;
}

export default function AdminGalleryPage() {
  const [colleges, setColleges] = useState<ICollege[]>([]);
  const [selectedId, setSelectedId] = useState("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Upload States
  const [uploadTargetId, setUploadTargetId] = useState("");
  const [uploadPhotoFile, setUploadPhotoFile] = useState<File | null>(null);
  const [uploadCaption, setUploadCaption] = useState("");
  const [uploadCategory, setUploadCategory] = useState("others");
  const [uploadInProgress, setUploadInProgress] = useState(false);
  const [savingImageUrl, setSavingImageUrl] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  const loadColleges = async () => {
    try {
      setLoading(true);
      const res = await api.get<ICollege[]>("/colleges");
      setColleges(res.data || []);
    } catch {
      setError("Failed to load colleges.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    api.get<ICollege[]>("/colleges")
      .then((res) => {
        if (!cancelled) setColleges(res.data || []);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load colleges.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const galleryData = useMemo(() => {
    let data: FlatGalleryImage[] = [];
    if (selectedId === "all") {
      data = colleges.flatMap((c) =>
        (c.gallery || []).map((img) => ({
          ...img,
          category: img.category || "others",
          collegeName: c.name,
          collegeId: c._id,
        }))
      );
    } else {
      const college = colleges.find((c) => c._id === selectedId);
      data = (college?.gallery || []).map((img) => ({
        ...img,
        category: img.category || "others",
        collegeName: college?.name || "",
        collegeId: college?._id || "",
      }));
    }
    return data.sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  }, [colleges, selectedId]);

  const totalPages = Math.ceil(galleryData.length / itemsPerPage) || 1;
  const paginatedData = useMemo(() => {
    return galleryData.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [galleryData, currentPage]);

  const handleSelectedChange = (nextId: string) => {
    setSelectedId(nextId);
    setCurrentPage(1);
  };

  const handleUpload = async () => {
    if (!uploadTargetId || !uploadPhotoFile) {
      setError("Please select a college and a photo to upload.");
      return;
    }

    setUploadInProgress(true);
    setError("");
    setSuccess("");

    const formData = new FormData();
    formData.append("images", uploadPhotoFile);
    formData.append("caption", uploadCaption);
    formData.append("category", uploadCategory);

    try {
      await api.patch(`/colleges/${uploadTargetId}/gallery`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setSuccess("Asset published to gallery successfully.");
      setUploadPhotoFile(null);
      setUploadCaption("");
      loadColleges();
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(message || "Failed to upload gallery asset.");
    } finally {
      setUploadInProgress(false);
    }
  };

  const handleDelete = async (collegeId: string, imageUrl: string) => {
    if (!window.confirm("Are you sure you want to delete this photo permanently?"))
      return;

    try {
      await api.delete(`/colleges/${collegeId}/gallery`, { data: { imageUrl } });
      setSuccess("Image removed successfully.");

      setColleges((prev) =>
        prev.map((c) =>
          c._id === collegeId
            ? {
                ...c,
                gallery: (c.gallery || []).filter((img) => img.url !== imageUrl),
              }
            : c
        )
      );
      setTimeout(() => setSuccess(""), 3000);
    } catch {
      setError("Failed to remove image.");
    }
  };

  const handleGalleryFieldChange = (
    collegeId: string,
    imageUrl: string,
    field: keyof FlatGalleryImage,
    value: string
  ) => {
    setColleges((prev) =>
      prev.map((college) =>
        college._id !== collegeId
          ? college
          : {
              ...college,
              gallery: (college.gallery || []).map((img) =>
                img.url !== imageUrl ? img : { ...img, [field]: value }
              ),
            }
      )
    );
  };

  const handleSaveImageMeta = async (collegeId: string, image: FlatGalleryImage) => {
    setSavingImageUrl(image.url);
    setError("");
    setSuccess("");

    try {
      await api.patch(`/colleges/${collegeId}/gallery/meta`, {
        imageUrl: image.url,
        caption: image.caption || "",
        category: image.category || "",
      });
      setSuccess("Gallery image details updated.");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(message || "Failed to update gallery image.");
    } finally {
      setSavingImageUrl("");
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-4">
        <AdminHeader
          title="Manage Gallery"
          description="Review community uploads, organize categories, and publish official visuals across the network."
          badge="Gallery"
          icon={Images}
          stats={
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <AdminStatCard label="Images" value={colleges.flatMap((college) => college.gallery || []).length} />
              <AdminStatCard label="Institutes" value={colleges.length} />
            </div>
          }
        />

        {/* Compact Messages */}
        {(error || success) && (
          <div className="space-y-2">
            {error && (
              <div className="flex items-center gap-3 rounded-xl bg-rose-50 px-4 py-3 text-[13px] font-semibold text-rose-600 ring-1 ring-rose-200">
                <AlertCircle size={16} />
                {error}
              </div>
            )}
            {success && (
              <div className="flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-[13px] font-semibold text-emerald-600 ring-1 ring-emerald-200">
                <Sparkles size={16} />
                {success}
              </div>
            )}
          </div>
        )}

        {/* Compact Gallery Contributor */}
        <section className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4 border-b border-slate-200 pb-4">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
              <ImagePlus size={16} className="text-indigo-600" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Publish a gallery image</h2>
                <p className="mt-0.5 text-xs text-slate-500">Choose an institute, caption, and category.</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Institute
                </label>
                <select
                  value={uploadTargetId}
                  onChange={(e) => setUploadTargetId(e.target.value)}
                  className="w-full rounded-md border border-slate-200 bg-sky-50/70 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="">-- Select --</option>
                  {colleges.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Caption
                </label>
                <input
                  type="text"
                  placeholder="Brief description..."
                  value={uploadCaption}
                  onChange={(e) => setUploadCaption(e.target.value)}
                  className="w-full rounded-md border border-slate-200 bg-sky-50/70 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Category
                </label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  className="w-full rounded-md border border-slate-200 bg-sky-50/70 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="infrastructure">Infrastructure</option>
                  <option value="clubs">Clubs</option>
                  <option value="events">Events</option>
                  <option value="others">Others</option>
                </select>
              </div>
            </div>

            <CompactAssetPicker
              title="Asset"
              file={uploadPhotoFile}
              onPick={(file) => setUploadPhotoFile(file)}
            />

            <button
              onClick={handleUpload}
              disabled={uploadInProgress}
              className="w-full rounded-md bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {uploadInProgress ? "Publishing..." : "Publish Asset"}
            </button>
          </div>

          <div className="hidden border-l border-slate-200 pl-5 lg:flex lg:flex-col lg:justify-between">
            <div className="space-y-4">
              <Sparkles size={16} className="text-indigo-600" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-indigo-600">
                  Publishing Note
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-slate-900">
                  Official push appears first
                </h3>
              </div>
              <p className="text-sm leading-6 text-slate-600">
                Official uploads are treated as curated visuals for the network. Use clean, high-quality images and add captions that will still read well on the public site.
              </p>
            </div>
            <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
              <div className="flex items-center justify-between py-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Visible Items
                </div>
                <div className="text-sm font-semibold text-slate-900">
                  {galleryData.length}
                </div>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Institutes
                </div>
                <div className="text-sm font-semibold text-slate-900">
                  {colleges.length}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Grid View */}
        <section className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between px-1">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                Manage Library
              </h2>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 mt-1">
                Showing {selectedId === "all" ? "Entire Network" : "Target Institute"}
              </p>
            </div>

            <div className="group relative w-full sm:w-72">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-hover:text-indigo-600">
                {selectedId === "all" ? <LayoutGrid size={16} /> : <Building2 size={16} />}
              </div>
              <select
                value={selectedId}
                onChange={(e) => handleSelectedChange(e.target.value)}
                className="w-full appearance-none rounded-md border border-slate-200 bg-sky-50/70 py-2 pl-10 pr-9 text-sm font-medium text-slate-900 outline-none transition hover:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-100 cursor-pointer"
              >
                <option value="all">All Colleges (Entire Network)</option>
                <optgroup
                  label="Filter by College"
                  className="bg-white text-indigo-600 font-bold"
                >
                  {colleges.map((c) => (
                    <option
                      key={c._id}
                      value={c._id}
                      className="text-slate-900 font-medium"
                    >
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              </select>
              <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                <Filter size={14} />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            </div>
          ) : paginatedData.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {paginatedData.map((img, idx) => (
                <div
                  key={img.url + idx}
                  className="group relative flex flex-col justify-between overflow-hidden border-b border-slate-200 bg-white pb-3 transition-colors hover:bg-slate-50/70"
                >
                  <div>
                    <div className="relative aspect-[4/3] shrink-0 overflow-hidden rounded-md bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.url}
                        alt={img.caption || "Gallery photo"}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute left-3 top-3">
                        <div                         className="rounded-md bg-white/95 px-2 py-1 text-[10px] font-semibold text-slate-900 border border-slate-100">
                          {img.collegeName}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 p-3">
                      <input
                        type="text"
                        value={img.caption || ""}
                        onChange={(event) =>
                          handleGalleryFieldChange(
                            img.collegeId,
                            img.url,
                            "caption",
                            event.target.value
                          )
                        }
                        placeholder="Caption"
                        className="w-full rounded-md border border-slate-200 bg-sky-50/70 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                      />
                      <select
                        value={img.category || ""}
                        onChange={(event) =>
                          handleGalleryFieldChange(
                            img.collegeId,
                            img.url,
                            "category",
                            event.target.value
                          )
                        }
                        className="w-full rounded-md border border-slate-200 bg-sky-50/70 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 cursor-pointer"
                      >
                        {categoryOptions.map((option) => (
                          <option
                            key={option.value || "uncategorized"}
                            value={option.value}
                          >
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 p-3 pt-0">
                    <button
                      onClick={() => handleSaveImageMeta(img.collegeId, img)}
                      disabled={savingImageUrl === img.url}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                    >
                      <Save size={13} />
                      {savingImageUrl === img.url ? "Saving..." : "Save"}
                    </button>
                    <button
                      onClick={() => handleDelete(img.collegeId, img.url)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-rose-50 text-rose-600 transition hover:bg-rose-600 hover:text-white"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center border-y border-slate-200 py-10 text-center">
              <Images size={32} className="text-slate-200 mb-4 animate-bounce" />
              <h2 className="text-sm font-bold text-slate-900">No photos found</h2>
              <p className="mt-1 text-[12px] text-slate-500 font-semibold">
                Try selecting a different institute.
              </p>
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-12 flex items-center justify-center gap-6 pb-8">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-30"
              >
                Previous
              </button>
              <div className="text-sm font-semibold text-slate-400">
                Page <span className="font-bold text-slate-900">{currentPage}</span>{" "}
                of {totalPages}
              </div>
              <button
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-30"
              >
                Next
              </button>
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}

interface CompactAssetPickerProps {
  title: string;
  file: File | null;
  onPick: (file: File) => void;
}

function CompactAssetPicker({ title, file, onPick }: CompactAssetPickerProps) {
  const previewUrl = useMemo(() => {
    return file ? URL.createObjectURL(file) : "";
  }, [file]);

  return (
    <div className="border-b border-slate-200 py-3">
      <div className="flex items-center gap-4">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-white shadow-sm border border-slate-200 relative">
          {file ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} className="h-full w-full object-cover" alt="preview" />
          ) : (
            <div className="h-full w-full flex items-center justify-center bg-slate-50 text-slate-200">
              <Images size={20} />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-slate-900">{title} Asset</div>
          <div className="mt-1 flex items-center gap-2">
            <label className="cursor-pointer text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600 hover:underline">
              {file ? "Change photo" : "Select photo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  const selected = event.target.files?.[0];
                  if (selected) onPick(selected);
                  event.target.value = "";
                }}
              />
            </label>
            {file && (
              <span className="text-[11px] text-slate-400 capitalize truncate block">
                {file.name.slice(0, 18)}...
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
