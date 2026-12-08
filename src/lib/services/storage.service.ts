import { createClient } from "@supabase/supabase-js";

const SUPABASE_SCHEME = "supabase://";

export class StorageService {
  private static getAdminClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (
      !url ||
      !serviceKey ||
      url.includes("your-project.supabase.co") ||
      serviceKey.includes("your-service-role")
    ) {
      return null;
    }

    return createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  private static getBucketName(): string {
    return process.env.SUPABASE_STORAGE_BUCKET || "ledgerpilot-documents";
  }

  /**
   * Uploads an invoice or document buffer to Supabase Storage when configured,
   * returning a `supabase://bucket/path` reference. Falls back to an inline
   * base64 data URI in local/demo environments without Supabase credentials.
   */
  static async uploadFile(params: {
    buffer: Buffer;
    mimeType: string;
    fileName: string;
    folder: string;
  }): Promise<{ fileUrl: string; storageProvider: "supabase" | "inline" }> {
    const supabase = this.getAdminClient();
    if (!supabase) {
      return {
        fileUrl: `data:${params.mimeType};base64,${params.buffer.toString("base64")}`,
        storageProvider: "inline",
      };
    }

    const bucket = this.getBucketName();
    const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const objectPath = `${params.folder}/${Date.now()}-${safeName}`;

    const { error } = await supabase.storage
      .from(bucket)
      .upload(objectPath, params.buffer, {
        contentType: params.mimeType,
        upsert: false,
      });

    if (error) {
      console.warn(
        "Supabase Storage upload failed, falling back to inline data URI:",
        error.message
      );
      return {
        fileUrl: `data:${params.mimeType};base64,${params.buffer.toString("base64")}`,
        storageProvider: "inline",
      };
    }

    return {
      fileUrl: `${SUPABASE_SCHEME}${bucket}/${objectPath}`,
      storageProvider: "supabase",
    };
  }

  /**
   * Resolves a `supabase://bucket/path` URI into a short-lived signed HTTPS URL.
   * Non-Supabase URLs (HTTPS or data URIs) are returned unchanged.
   */
  static async resolveAccessibleUrl(fileUrl: string): Promise<string> {
    if (!fileUrl.startsWith(SUPABASE_SCHEME)) {
      return fileUrl;
    }

    const supabase = this.getAdminClient();
    if (!supabase) {
      return fileUrl;
    }

    const remainder = fileUrl.slice(SUPABASE_SCHEME.length);
    const slashIdx = remainder.indexOf("/");
    if (slashIdx <= 0) {
      return fileUrl;
    }

    const bucket = remainder.slice(0, slashIdx);
    const objectPath = remainder.slice(slashIdx + 1);

    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(objectPath, 3600);

    if (error || !data?.signedUrl) {
      console.warn("Failed to create signed URL:", error?.message);
      return fileUrl;
    }

    return data.signedUrl;
  }
}
