import { createFileRoute } from "@tanstack/react-router";

const CONTENT_TYPES: Record<string, string> = {
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  avif: "image/avif",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
};

// Public read-through for the private "photos" bucket, limited to files referenced by a photo row.
export const Route = createFileRoute("/api/public/photos/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!path || path.includes("..") || path.startsWith("/")) {
          return new Response("Bad path", { status: 400 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        // Only serve files that belong to a published gallery photo.
        const { data: photo } = await supabaseAdmin
          .from("photos")
          .select("id")
          .eq("storage_path", path)
          .limit(1)
          .maybeSingle();
        if (!photo) return new Response("Not found", { status: 404 });
        const { data, error } = await supabaseAdmin.storage.from("photos").download(path);
        if (error || !data) {
          return new Response("Not found", { status: 404 });
        }
        const ext = path.split(".").pop()?.toLowerCase() ?? "";
        return new Response(await data.arrayBuffer(), {
          headers: {
            "content-type": data.type || CONTENT_TYPES[ext] || "image/jpeg",
            "cache-control": "public, max-age=31536000, immutable",
          },
        });
      },
    },
  },
});
