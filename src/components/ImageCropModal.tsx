"use client";
import { useState, useCallback } from "react";
import Cropper from "react-easy-crop";
import { motion } from "framer-motion";
import { Check, RotateCcw, RotateCw } from "lucide-react";

function getRadianAngle(degreeValue: number) {
  return (degreeValue * Math.PI) / 180;
}

function rotateSize(width: number, height: number, rotation: number) {
  const rotRad = getRadianAngle(rotation);
  return {
    width:
      Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
    height:
      Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
  };
}

interface CroppedArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

function getCroppedImg(imageSrc: string, crop: CroppedArea, rotation = 0): Promise<Blob | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.src = imageSrc;
    image.onload = () => {
      const safeArea = rotateSize(image.width, image.height, rotation);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = crop.width;
      canvas.height = crop.height;

      const tempCanvas = document.createElement("canvas");
      const tempCtx = tempCanvas.getContext("2d");
      tempCanvas.width = safeArea.width;
      tempCanvas.height = safeArea.height;

      tempCtx!.translate(safeArea.width / 2, safeArea.height / 2);
      tempCtx!.rotate(getRadianAngle(rotation));
      tempCtx!.drawImage(image, -image.width / 2, -image.height / 2);

      ctx!.drawImage(
        tempCanvas,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        0,
        0,
        crop.width,
        crop.height
      );

      canvas.toBlob((blob) => resolve(blob), "image/jpeg");
    };
  });
}

interface ImageCropModalProps {
  file: File;
  onClose: () => void;
  onCrop: (croppedFile: File) => void;
  aspect?: number;
}

export default function ImageCropModal({ file, onClose, onCrop, aspect = 1 }: ImageCropModalProps) {
  const [selectedAspect, setSelectedAspect] = useState<number | null>(aspect);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<CroppedArea | null>(null);

  const imageUrl = URL.createObjectURL(file);

  const onCropComplete = useCallback((_: unknown, croppedPixels: CroppedArea) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleSave = async () => {
    if (selectedAspect === null) {
      onCrop(file);
      onClose();
      return;
    }
    if (!croppedAreaPixels) return;
    const blob = await getCroppedImg(imageUrl, croppedAreaPixels, rotation);
    if (blob) {
      onCrop(new File([blob], file.name, { type: "image/jpeg" }));
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-lg rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_20px_50px_rgba(0,0,0,0.15)] backdrop-blur-2xl"
      >
        <div className="mb-5 px-1">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-slate-900 uppercase tracking-tight">Frame your post</h3>
              <p className="text-xs font-medium text-slate-500 mt-1 uppercase tracking-widest opacity-70">Choose an aspect</p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600">Media editor</span>
          </div>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: "Square", detail: "1:1", value: 1 },
            { label: "Instagram", detail: "4:5", value: 4 / 5 },
            { label: "YouTube", detail: "16:9", value: 16 / 9 },
            { label: "Free style", detail: "Original", value: null },
          ].map((preset) => {
            const active = selectedAspect === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setSelectedAspect(preset.value)}
                className={`group rounded-xl border px-2 py-2.5 text-left transition ${active ? "border-indigo-500 bg-indigo-50 text-indigo-700 shadow-sm ring-2 ring-indigo-100" : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-slate-50"}`}
              >
                <span className="flex items-center justify-between text-xs font-bold">
                  {preset.label}
                  {active && <Check className="h-3.5 w-3.5" />}
                </span>
                <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wider opacity-60">{preset.detail}</span>
              </button>
            );
          })}
        </div>

        <div
          className="relative h-[min(62vh,38rem)] min-h-[18rem] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
        >
          {selectedAspect === null ? (
            // Free style keeps the uploaded image untouched.
            <img src={imageUrl} alt="Original upload preview" className="h-full w-full object-contain" />
          ) : (
            <Cropper
              image={imageUrl}
              crop={crop}
              zoom={zoom}
              rotation={rotation}
              aspect={selectedAspect}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onRotationChange={setRotation}
              onCropComplete={onCropComplete}
              classes={{
                containerClassName: "rounded-2xl",
                mediaClassName: "rounded-2xl",
              }}
            />
          )}
        </div>

        <div className="mt-6 flex flex-col gap-4">
          {selectedAspect === null && <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-slate-500">Your image will be uploaded in its original dimensions.</p>}
          <div className="flex items-center gap-4 px-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Zoom</span>
            <input
              type="range"
              value={zoom}
              min={1}
              max={3}
              step={0.1}
              aria-label="Zoom"
              onChange={(e) => setZoom(Number(e.target.value))}
              disabled={selectedAspect === null}
              className="flex-1 h-1.5 cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
            />
          </div>

          <div className="flex items-center gap-4 px-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Rotate</span>
            <button
              type="button"
              onClick={() => setRotation((current) => current - 90)}
              disabled={selectedAspect === null}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-indigo-200 hover:text-indigo-600 disabled:opacity-40"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <input
              type="range"
              value={rotation}
              min={-180}
              max={180}
              step={1}
              aria-label="Rotate"
              onChange={(e) => setRotation(Number(e.target.value))}
              disabled={selectedAspect === null}
              className="flex-1 h-1.5 cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
            />
            <button
              type="button"
              onClick={() => setRotation((current) => current + 90)}
              disabled={selectedAspect === null}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-indigo-200 hover:text-indigo-600 disabled:opacity-40"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          </div>

          <div className="flex justify-end gap-3 mt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 text-sm font-bold text-slate-500 hover:text-slate-900 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-8 py-2.5 bg-slate-900 text-white rounded-full text-sm font-bold shadow-lg hover:shadow-indigo-500/20 transition-all border border-transparent active:scale-95"
            >
              {selectedAspect === null ? "Use original" : "Apply crop"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
