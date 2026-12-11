import { NextResponse, type NextRequest } from "next/server";
import { getAdminUser } from "@/lib/auth/dal";
import {
  MAX_IMAGE_BYTES,
  isDocumentFolder,
  uploadFolderSchema,
} from "@/lib/validations/upload";
import { ServiceError } from "@/services/errors";
import { uploadDocument, uploadImage } from "@/services/storage";

/** Slightly above the file limit to leave room for multipart overhead. */
const MAX_REQUEST_BYTES = MAX_IMAGE_BYTES + 64 * 1024;

function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Same-origin fetches may omit it; cookies are SameSite=Lax.
  try {
    return new URL(origin).host === request.nextUrl.host;
  } catch {
    return false;
  }
}

/**
 * POST /api/upload  (multipart/form-data: file, folder)
 *
 * Admin-only. Validates the session, the declared size, the folder, and the
 * real file type (by magic bytes) before storing the image in Supabase Storage.
 */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_REQUEST_BYTES) {
    return NextResponse.json(
      { error: `Image must be smaller than ${MAX_IMAGE_BYTES / 1024 / 1024} MB.` },
      { status: 413 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload." }, { status: 400 });
  }

  const file = formData.get("file");
  const folder = uploadFolderSchema.safeParse(formData.get("folder"));

  if (!(file instanceof File) || !folder.success) {
    return NextResponse.json({ error: "Invalid upload." }, { status: 400 });
  }

  try {
    const { url, path } = isDocumentFolder(folder.data)
      ? await uploadDocument(file, folder.data)
      : await uploadImage(file, folder.data);
    return NextResponse.json({ url, path }, { status: 201 });
  } catch (error) {
    if (error instanceof ServiceError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Upload failed:", error);
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}
