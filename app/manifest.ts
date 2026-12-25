import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KomplekGuard AI Admin",
    short_name: "KG Admin",
    start_url: "/admin",
    scope: "/",
    display: "standalone",
    background_color: "#f7f9f5",
    theme_color: "#087d65",
    icons: [{ src: "/kg-icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
