import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createPublicClient } from "./photos.server";
import { localPhotoUrl, staticPhotosFor } from "./static-photo-catalog";

export const getPhotos = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ sections: z.array(z.string()).min(1) }).parse(data))
  .handler(async ({ data }) => {
    if (process.env.VERCEL === "1" || process.env.STATIC_PHOTOS === "true") {
      return staticPhotosFor(data.sections);
    }
    const supabase = createPublicClient();
    const { data: rows, error } = await supabase
      .from("photos")
      .select("*")
      .in("section", data.sections)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return rows.map((row) => ({ ...row, image_url: localPhotoUrl(row) }));
  });

// Reports whether the caller is an admin. Admin roles are granted only by the site owner.
export const claimAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: role } = await context.supabase
      .from("user_roles")
      .select("id")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    return { isAdmin: Boolean(role) };
  });
