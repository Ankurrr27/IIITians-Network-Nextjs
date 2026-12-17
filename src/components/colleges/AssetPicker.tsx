import React, { useMemo } from "react";
import { Upload } from "lucide-react";

interface AssetPickerProps {
  title: string;
  helper: string;
  file: File | null;
  existingUrl?: string;
  fallback: string;
  onPick: (file: File) => void;
}

export function AssetPicker({
  title,
  helper,
  file,
  existingUrl,
  fallback,
  onPick,
}: AssetPickerProps) {
  const previewUrl = useMemo(() => {
    return file ? URL.createObjectURL(file) : existingUrl || fallback;
  }, [file, existingUrl, fallback]);

  return (
    <div className="border-b border-slate-200 py-3">
      <div className="flex items-center gap-3">
        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-slate-200">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={previewUrl} alt={title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/5" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <div className="text-xs font-semibold text-slate-900">{title}</div>
            <div className="mt-0.5 text-[10px] leading-relaxed text-slate-500">{helper}</div>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-indigo-600 px-2.5 py-1.5 text-[10px] font-semibold text-white transition hover:bg-indigo-700">
            <Upload className="h-3 w-3" />
            {file ? "Change Asset" : "Choose Photo"}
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
        </div>
      </div>
    </div>
  );
}

interface AssetInlinePickerProps {
  title: string;
  file: File | null;
  onPick: (file: File) => void;
}

export function AssetInlinePicker({ title, file, onPick }: AssetInlinePickerProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between border-b border-slate-200 py-2 text-xs text-slate-700 transition hover:border-indigo-300">
      <span className="font-medium">{file ? `${title} Loaded` : title}</span>
      <span className="flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-1 text-[10px] font-semibold text-white">
        <Upload className="h-3 w-3" />
        Upload
      </span>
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
  );
}

interface MultiAssetInlinePickerProps {
  title: string;
  files: File[];
  onPick: (files: File[]) => void;
}

export function MultiAssetInlinePicker({ title, files = [], onPick }: MultiAssetInlinePickerProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between border-b border-slate-200 py-2 text-xs text-slate-700 transition hover:border-indigo-300">
      <span className="font-medium">
        {files.length ? `${files.length} ${title.toLowerCase()} ready` : title}
      </span>
      <span className="flex items-center rounded-md bg-slate-900 px-2 py-1 text-[10px] font-semibold text-white">
        <Upload className="mr-1 h-3 w-3" />
        Add
      </span>
      <input
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => {
          const selected = Array.from(event.target.files || []);
          if (selected.length) onPick(selected);
          event.target.value = "";
        }}
      />
    </label>
  );
}

interface MultiAssetPickerProps {
  title: string;
  helper: string;
  files: File[];
  existingUrls: string[];
  onPick: (files: File[]) => void;
}

export function MultiAssetPicker({
  title,
  helper,
  files = [],
  existingUrls = [],
  onPick,
}: MultiAssetPickerProps) {
  const previewUrls = useMemo(() => {
    return [
      ...existingUrls,
      ...files.map((file) => URL.createObjectURL(file)),
    ];
  }, [existingUrls, files]);

  const COLLEGE_PLACEHOLDER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'><rect width='100' height='100' fill='%23f1f5f9'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='14' fill='%2394a3b8'>No Image</text></svg>";

  return (
    <div className="border-b border-slate-200 py-3">
      <div className="space-y-2">
        <div>
          <div className="text-xs font-semibold text-slate-900">{title}</div>
          <div className="mt-0.5 text-[10px] leading-relaxed text-slate-500">{helper}</div>
        </div>

        <div className="grid max-w-sm grid-cols-6 gap-1.5">
          {(previewUrls.length ? previewUrls.slice(0, 6) : [COLLEGE_PLACEHOLDER]).map((url, index) => (
            <div
              key={`${url}-${index}`}
              className="relative flex aspect-square items-center justify-center overflow-hidden rounded-md bg-white ring-1 ring-slate-200"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`${title} ${index + 1}`} className="h-full w-full object-cover" />
            </div>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-indigo-600 px-2.5 py-1.5 text-[10px] font-semibold text-white transition hover:bg-indigo-700">
          <Upload className="h-3 w-3" />
          Add photos
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => {
              const selected = Array.from(event.target.files || []);
              if (selected.length) onPick(selected);
              event.target.value = "";
            }}
          />
        </label>
      </div>
    </div>
  );
}
