import React, { useState } from "react";
import { Plus, CheckCircle2 } from "lucide-react";
import api from "@/lib/apiClient";
import type { ClubLink } from "@/types";
import FormItem from "./FormItem";
import { AssetInlinePicker, MultiAssetInlinePicker } from "./AssetPicker";

interface CreateCollegeSectionProps {
  onSuccess: () => void;
}

function responseMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: unknown } } }).response;
    if (typeof response?.data?.message === "string") return response.data.message;
  }
  return fallback;
}

const initialCollegeForm = {
  name: "",
  website: "",
  clubLink: "",
  clubLinks: [{ name: "", url: "" }] as ClubLink[],
  description: "",
};

export default function CreateCollegeSection({ onSuccess }: CreateCollegeSectionProps) {
  const [form, setForm] = useState(initialCollegeForm);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [logoFile, setLogoFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.post<{ _id: string }>("/colleges", {
        ...form,
        clubLinks: sanitizeClubLinks(form.clubLinks),
      });

      const newCollegeId = response.data._id;
      await uploadAsset(newCollegeId, "photo", photoFile);
      await uploadGallery(newCollegeId, galleryFiles);
      await uploadAsset(newCollegeId, "logo", logoFile);

      setForm(initialCollegeForm);
      setPhotoFile(null);
      setGalleryFiles([]);
      setLogoFile(null);
      setSuccess("College added successfully to the network.");
      onSuccess();
    } catch (err: unknown) {
      setError(responseMessage(err, "Could not add college."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-white">
      {error && (
        <div className="mb-3 border-l-2 border-rose-500 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-3 border-l-2 border-emerald-500 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <FormItem label="College Name">
            <input
              type="text"
              name="name"
              placeholder="e.g. IIIT Kota"
              value={form.name}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
            />
          </FormItem>
          <FormItem label="Official Website">
            <input
              type="text"
              name="website"
              placeholder="e.g. https://iiitkota.ac.in"
              value={form.website}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
            />
          </FormItem>
          <FormItem label="Student Portal / Login">
            <input
              type="text"
              name="clubLink"
              placeholder="e.g. https://students.iiit.ac.in"
              value={form.clubLink}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
            />
          </FormItem>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <FormItem label="Main Cover Photo">
            <AssetInlinePicker
              title="Choose Cover"
              file={photoFile}
              onPick={(file) => setPhotoFile(file)}
            />
          </FormItem>
          <FormItem label="Experience Gallery">
            <MultiAssetInlinePicker
              title="Add Photos"
              files={galleryFiles}
              onPick={(files) => setGalleryFiles((prev) => [...prev, ...files])}
            />
          </FormItem>
          <FormItem label="Official Logo">
            <AssetInlinePicker
              title="Choose Logo"
              file={logoFile}
              onPick={(file) => setLogoFile(file)}
            />
          </FormItem>
        </div>

        <FormItem label="Short Description">
          <textarea
            name="description"
            rows={2}
            placeholder="e.g. A fast-growing IIIT known for strong coding culture and active communities..."
            value={form.description}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm leading-relaxed text-slate-700 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
          />
        </FormItem>

        <div className="border-y border-slate-200 py-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-semibold text-slate-900">Featured Clubs & Societies</div>
              <div className="mt-0.5 text-xs text-slate-500">
                Add named links that will appear directly on the college card.
              </div>
            </div>
            <button
              type="button"
              onClick={addClubLinkRow}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900"
            >
              <Plus size={14} />
              Add Society
            </button>
          </div>

          <div className="mt-2 space-y-2">
            {form.clubLinks.map((item, index) => (
              <div key={`create-club-link-${index}`} className="flex flex-col gap-2 sm:flex-row">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="e.g. GDSC IIIT Kota"
                    value={item.name}
                    onChange={(event) =>
                      handleClubLinkChange(index, "name", event.target.value)
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <div className="flex-[1.5]">
                  <input
                    type="text"
                    placeholder="e.g. https://linktr.ee/gdsciiitkota"
                    value={item.url}
                    onChange={(event) =>
                      handleClubLinkChange(index, "url", event.target.value)
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeClubLinkRow(index)}
                  className="inline-flex h-9 items-center justify-center rounded-lg px-3 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              "Publishing..."
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Add college
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
