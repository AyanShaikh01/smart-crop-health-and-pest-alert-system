import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";

import {
  Camera,
  Check,
  ImagePlus,
  Leaf,
  LoaderCircle,
  RefreshCw,
  UploadCloud,
  X,
} from "lucide-react";

import { useSearchParams, useNavigate } from "react-router-dom";

import type { Crop, ImageUploadResponse } from "../types/models";

import { createCrop, getCrops } from "../api/crops";
import { uploadCropImage } from "../api/images";
import { predictStoredImage } from "../api/detections";
import { friendlyError } from "../api/client";

import {
  Button,
  Card,
  ErrorState,
  Field,
  LoadingState,
  PageHeading,
} from "../components/common/ui";

import { CropForm } from "../components/crops/CropForm";
import { displayText } from "../utils/display";

const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);

const fileLabel = "JPEG, PNG or WEBP";

const ADD_NEW_CROP_VALUE = "__add_new_crop__";

export function Scan() {
  const [params] = useSearchParams();

  const navigate = useNavigate();

  const fileInput = useRef<HTMLInputElement>(null);

  const [crops, setCrops] = useState<Crop[]>([]);

  const [cropId, setCropId] = useState(params.get("cropId") ?? "");

  const [file, setFile] = useState<File | null>(null);

  const [storedImage, setStoredImage] = useState<ImageUploadResponse | null>(
    null,
  );

  const [previewUrl, setPreviewUrl] = useState("");

  const [loadingCrops, setLoadingCrops] = useState(true);

  const [busy, setBusy] = useState(false);

  const [stage, setStage] = useState<"uploading" | "predicting" | null>(null);

  const [uploadPercent, setUploadPercent] = useState<number | null>(null);

  const [dragging, setDragging] = useState(false);

  const [error, setError] = useState("");

  const [showAddCrop, setShowAddCrop] = useState(false);

  // ==========================================================
  // SELECTED CROP
  // ==========================================================

  const selectedCrop = crops.find((crop) => crop.id === cropId);

  // ==========================================================
  // LOAD CROPS
  // ==========================================================

  const loadCrops = useCallback(async () => {
    setLoadingCrops(true);

    setError("");

    try {
      const items = await getCrops();

      setCrops(items);

      const requested = params.get("cropId");

      if (requested && items.some((crop) => crop.id === requested)) {
        setCropId(requested);
      }
    } catch (reason) {
      setError(friendlyError(reason, "Your crop list could not be loaded."));
    } finally {
      setLoadingCrops(false);
    }
  }, [params]);

  useEffect(() => {
    void loadCrops();
  }, [loadCrops]);

  // ==========================================================
  // PREVIEW SELECTED IMAGE
  // ==========================================================

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return;
    }

    const url = URL.createObjectURL(file);

    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  // ==========================================================
  // FILE SELECTION
  // ==========================================================

  function selectFile(candidate?: File) {
    if (!candidate) return;

    const extensionOkay = /\.(jpe?g|png|webp)$/i.test(candidate.name);

    if (!allowed.has(candidate.type) && !extensionOkay) {
      setError(`Please choose a ${fileLabel} image.`);
      return;
    }

    setError("");

    setUploadPercent(null);

    setStoredImage(null);

    setFile(candidate);
  }

  function onFileInput(event: ChangeEvent<HTMLInputElement>) {
    selectFile(event.target.files?.[0]);

    event.target.value = "";
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();

    setDragging(false);

    selectFile(event.dataTransfer.files[0]);
  }

  // ==========================================================
  // CREATE NEW CROP
  // ==========================================================

  async function handleCreateCrop(input: {
    variety: string;
    location: string;
    planting_date: string;
  }) {
    const newCrop = await createCrop(input);

    // Add newly created crop to the current dropdown list.
    setCrops((current) => [...current, newCrop]);

    // Automatically select the newly created crop.
    setCropId(newCrop.id);

    // A stored image may belong to the previous crop.
    if (storedImage && storedImage.crop_id !== newCrop.id) {
      setStoredImage(null);
    }

    // Close modal.
    setShowAddCrop(false);

    // Clear any previous error.
    setError("");
  }

  // ==========================================================
  // CROP SELECTION
  // ==========================================================

  function handleCropChange(nextValue: string) {
    // --------------------------------------------------------
    // User selected "Add New Crop"
    // --------------------------------------------------------

    if (nextValue === ADD_NEW_CROP_VALUE) {
      setShowAddCrop(true);
      return;
    }

    // --------------------------------------------------------
    // Normal crop selection
    // --------------------------------------------------------

    setCropId(nextValue);

    // The stored image is associated with the old crop.
    if (storedImage && storedImage.crop_id !== nextValue) {
      setStoredImage(null);
    }
  }

  // ==========================================================
  // ANALYZE IMAGE
  // ==========================================================

  async function analyze() {
    if (!cropId || !file) {
      return;
    }

    setError("");

    setBusy(true);

    setUploadPercent(null);

    try {
      let stored = storedImage;

      // ------------------------------------------------------
      // Upload image if it isn't already stored for
      // the currently selected crop.
      // ------------------------------------------------------

      if (!stored || stored.crop_id !== cropId) {
        setStage("uploading");

        stored = await uploadCropImage(cropId, file, setUploadPercent);

        setStoredImage(stored);
      }

      // ------------------------------------------------------
      // Run prediction
      // ------------------------------------------------------

      setStage("predicting");

      const result = await predictStoredImage(
        stored.id,
        cropId,
        stored.image_url,
      );

      // ------------------------------------------------------
      // Navigate to detection result
      // ------------------------------------------------------

      navigate(`/detection/${encodeURIComponent(result.detection_id)}`, {
        state: {
          result,
        },
      });
    } catch (reason) {
      const message =
        reason instanceof Error && !("response" in reason)
          ? reason.message
          : friendlyError(
              reason,
              "The image could not be analyzed. Please try again.",
            );

      setError(message);
    } finally {
      setBusy(false);

      setStage(null);
    }
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <>
      {/* ======================================================
          PAGE HEADER
      ====================================================== */}

      <PageHeading
        eyebrow="Leaf analysis"
        title="Scan a cotton leaf"
        description="Choose a crop, upload a clear leaf image, and review the backend's model finding and guidance."
      />

      <div className="mx-auto max-w-4xl space-y-5">
        {/* ====================================================
            ERROR
        ==================================================== */}

        {error ? (
          <ErrorState
            message={error}
            onRetry={
              error.includes("crop list") ? () => void loadCrops() : undefined
            }
          />
        ) : null}

        {/* ====================================================
            STEP 01 — SELECT CROP
        ==================================================== */}

        <Card>
          <div className="mb-5 flex items-start gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-field-50 text-field-700">
              <span className="text-sm font-extrabold">01</span>
            </span>

            <div>
              <h2 className="font-bold text-ink">Select your crop</h2>

              <p className="mt-1 text-sm text-muted">
                Choose the cotton crop this leaf belongs to.
              </p>
            </div>
          </div>

          {/* ==================================================
              CROP LIST
          ================================================== */}

          {loadingCrops ? (
            <LoadingState label="Loading your crop records…" />
          ) : crops.length ? (
            <Field label="Cotton crop" required>
              <select
                value={cropId}
                onChange={(event) => handleCropChange(event.target.value)}
                disabled={busy}
                className="min-h-12 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink outline-none focus:border-field-500 focus:ring-2 focus:ring-field-100"
              >
                <option value="">Choose a crop</option>

                {crops.map((crop) => (
                  <option key={crop.id} value={crop.id}>
                    {crop.crop_name ?? "Cotton"}
                    {" · "}
                    {displayText(crop.variety, "Variety not provided")}
                    {" · "}
                    {displayText(crop.location, "Location not provided")}
                  </option>
                ))}

                {/* ==================================================
                    ADD NEW CROP OPTION
                ================================================== */}

                <option value={ADD_NEW_CROP_VALUE}>+ Add New Crop</option>
              </select>
            </Field>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              No crops are available to scan.{" "}
              <button
                type="button"
                onClick={() => setShowAddCrop(true)}
                className="font-bold underline"
              >
                Add a cotton crop
              </button>{" "}
              first.
            </div>
          )}

          {/* ==================================================
              SELECTED CROP INFO
          ================================================== */}

          {selectedCrop ? (
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-field-50 px-4 py-3">
              <Check size={17} className="text-field-700" />

              <div>
                <p className="text-sm font-bold text-field-900">
                  {selectedCrop.crop_name ?? "Cotton"}
                  {" · "}
                  {displayText(selectedCrop.variety, "Variety not provided")}
                </p>

                <p className="text-xs text-field-800">
                  {displayText(selectedCrop.location, "Location not provided")}
                </p>
              </div>
            </div>
          ) : null}
        </Card>

        {/* ====================================================
            STEP 02 — UPLOAD IMAGE
        ==================================================== */}

        <Card>
          <div className="mb-5 flex items-start gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-field-50 text-field-700">
              <span className="text-sm font-extrabold">02</span>
            </span>

            <div>
              <h2 className="font-bold text-ink">Upload a leaf image</h2>

              <p className="mt-1 text-sm text-muted">
                Upload a clear image of a cotton leaf.
              </p>
            </div>
          </div>

          {!file ? (
            <div
              onDragEnter={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={(event) => {
                if (event.currentTarget === event.target) {
                  setDragging(false);
                }
              }}
              onDrop={onDrop}
              className={`flex min-h-[250px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-10 text-center transition ${
                dragging
                  ? "border-field-500 bg-field-50"
                  : "border-field-200 bg-earth hover:border-field-400 hover:bg-field-50/50"
              }`}
              onClick={() => fileInput.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();

                  fileInput.current?.click();
                }
              }}
              aria-label="Choose or drop a cotton leaf image"
            >
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                className="sr-only"
                onChange={onFileInput}
              />

              <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-white text-field-700 shadow-soft">
                {dragging ? <UploadCloud size={24} /> : <ImagePlus size={24} />}
              </span>

              <p className="font-bold text-ink">Drop your leaf image here</p>

              <p className="mt-1 text-sm text-muted">
                or{" "}
                <span className="font-semibold text-field-700">
                  browse files
                </span>
              </p>

              <p className="mt-3 text-xs text-muted">
                Accepted formats: {fileLabel}
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)]">
              <div className="overflow-hidden rounded-2xl bg-slate-100">
                <img
                  src={previewUrl}
                  alt="Selected cotton leaf preview"
                  className="h-64 w-full object-contain sm:h-72"
                />
              </div>

              <div className="flex flex-col justify-center">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-field-100 text-field-700">
                    <Leaf size={18} />
                  </span>

                  <div className="min-w-0">
                    <p className="break-all text-sm font-bold text-ink">
                      {file.name}
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                      {" · "}
                      {file.type || "Image file"}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-6 text-muted">
                  A clear, well-lit leaf image helps the model assess visible
                  features.
                </p>

                {storedImage?.crop_id === cropId ? (
                  <p
                    className="mt-3 rounded-lg bg-field-50 px-3 py-2 text-xs font-medium text-field-800"
                    role="status"
                  >
                    Image saved. Retrying analysis will use the stored image
                    without uploading again.
                  </p>
                ) : null}

                <div className="mt-5 flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => fileInput.current?.click()}
                  >
                    <RefreshCw size={15} />
                    Replace
                  </Button>

                  <Button
                    variant="ghost"
                    onClick={() => {
                      setFile(null);
                      setStoredImage(null);
                    }}
                    className="text-red-700"
                  >
                    <X size={15} />
                    Remove
                  </Button>
                </div>

                <input
                  ref={fileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  className="sr-only"
                  onChange={onFileInput}
                />
              </div>
            </div>
          )}
        </Card>

        {/* ====================================================
            ANALYSIS PROGRESS
        ==================================================== */}

        {busy ? (
          <Card className="!border-field-200 !bg-field-50/80">
            <div className="flex items-center gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-field-700 shadow-soft">
                <LoaderCircle size={23} className="animate-spin" />
              </div>

              <div className="min-w-0">
                <p className="font-bold text-ink">
                  {stage === "uploading"
                    ? "Uploading leaf image…"
                    : "Analyzing leaf image..."}
                </p>

                <p className="mt-1 text-sm text-muted">
                  {stage === "uploading"
                    ? "Saving the image for secure crop analysis."
                    : "Running crop health detection and preparing guidance. This may take a moment."}
                </p>

                {stage === "uploading" && uploadPercent !== null ? (
                  <div className="mt-3 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full bg-field-600"
                        style={{
                          width: `${uploadPercent}%`,
                        }}
                      />
                    </div>

                    <span className="text-xs font-semibold tabular-nums text-field-800">
                      {uploadPercent}%
                    </span>
                  </div>
                ) : null}
              </div>
            </div>
          </Card>
        ) : null}

        {/* ====================================================
            ANALYZE BUTTON
        ==================================================== */}

        <div className="flex justify-end">
          <Button
            onClick={() => void analyze()}
            disabled={!cropId || !file || busy || loadingCrops}
          >
            <Camera size={16} />
            {storedImage?.crop_id === cropId
              ? "Retry analysis"
              : "Analyze leaf"}
          </Button>
        </div>

        {/* ======================================================
            ADD NEW CROP MODAL
        ====================================================== */}

        {showAddCrop ? (
          <CropForm
            onClose={() => setShowAddCrop(false)}
            onSubmit={handleCreateCrop}
          />
        ) : null}
      </div>
    </>
  );
}
