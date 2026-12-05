import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { localPhotoUrl, staticPhotosFor } from "./static-photo-catalog";

type Photo = Tables<"photos">;
const PHOTO_HOST = "https://allegra-magdalena-tattoo.lovable.app";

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
    // Files not in the snapshot are served by the published Lovable site, which checks each file belongs to the gallery.
    return rows.map((row) => {
      const url = localPhotoUrl(row);
      return { ...row, image_url: url.startsWith("/api/") ? `${PHOTO_HOST}${url}` : url };
    });
  } catch (err) {
    console.warn("Live photos unavailable, using snapshot", err);
    return staticPhotosFor(sections);
  }
}
