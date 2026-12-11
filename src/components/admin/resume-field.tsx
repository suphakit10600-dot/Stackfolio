"use client";

import { ExternalLink, Loader, Upload } from "lucide-react";
import { useRef, useState } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { toast } from "sonner";
import { FormField, fieldA11y } from "@/components/admin/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadDocumentFile } from "@/lib/upload-client";

interface ResumeFieldProps {
  id: string;
  label: string;
  registration: UseFormRegisterReturn;
  error?: string;
  /** Current value, used to show the "open" link. */
  value: string;
  onUploaded: (url: string) => void;
}

/** URL input with a "Upload PDF" shortcut. A pasted link works just as well. */
export function ResumeField({
  id,
  label,
  registration,
  error,
  value,
  onUploaded,
}: ResumeFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const hint = "Upload a PDF (max 4 MB) or paste a link.";

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      onUploaded(await uploadDocumentFile(file, "resume"));
      toast.success("PDF uploaded. Save settings to apply it.");
    } catch (uploadError) {
      toast.error(uploadError instanceof Error ? uploadError.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <FormField id={id} label={label} error={error} hint={hint}>
      <div className="flex gap-2">
        <Input
          type="url"
          inputMode="url"
          placeholder="https://"
          {...fieldA11y(id, error, hint)}
          {...registration}
        />
        <input
          ref={input}
          type="file"
          accept="application/pdf"
          className="sr-only"
          tabIndex={-1}
          aria-label={`${label}: choose PDF`}
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />
        <Button
          type="button"
          variant="outline"
          disabled={uploading}
          onClick={() => input.current?.click()}
        >
          {uploading ? (
            <Loader className="animate-spin" aria-hidden="true" />
          ) : (
            <Upload aria-hidden="true" />
          )}
          <span className="hidden sm:inline">Upload PDF</span>
        </Button>
        {value ? (
          <Button asChild variant="ghost" size="icon" aria-label="Open file">
            <a href={value} target="_blank" rel="noopener noreferrer">
              <ExternalLink />
            </a>
          </Button>
        ) : null}
      </div>
    </FormField>
  );
}
