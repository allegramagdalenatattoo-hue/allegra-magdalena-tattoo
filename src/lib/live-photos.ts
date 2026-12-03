import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { localPhotoUrl, staticPhotosFor } from "./static-photo-catalog";

type Photo = Tables<"photos">;
const API_PREFIX = "/api/public/photos/";

/** Vercel mode: reads the live gallery directly, falling back to the bundled snapshot on any failure. */
export async function livePhotosWithFallback(sections: string[]): Promise<Photo[]> {
  if (import.meta.env.VITE_PHOTOS_MODE === "static") return staticPhotosFor(sections);
  try {
    const { data: rows, error } = await supabase
      .from("photos")
      .select("*")
      .in("section", sections)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error || !rows) throw error ?? new Error("no rows");
    const withLocal = rows.map((row) => ({ ...row, image_url: localPhotoUrl(row) }));
    const needSigned = withLocal.filter((r) => r.image_url.startsWith(API_PREFIX) && r.storage_path);
    if (needSigned.length) {
      const { data: signed } = await supabase.storage
        .from("photos")
        .createSignedUrls(needSigned.map((r) => r.storage_path!), 60 * 60 * 24 * 7);
      const byPath = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
      for (const r of needSigned) {
        const url = byPath.get(r.storage_path!);
        if (url) r.image_url = url;
      }
    }
    // Drop photos whose file cannot be shown on this host rather than display a broken image.
    return withLocal.filter((r) => !r.image_url.startsWith(API_PREFIX));
  } catch (err) {
    console.warn("Live photos unavailable, using snapshot", err);
    return staticPhotosFor(sections);
  }
}
