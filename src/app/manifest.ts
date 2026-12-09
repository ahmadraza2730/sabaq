import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sabaq: FAST notes, past papers and tools",
    short_name: "Sabaq",
    description: "Past papers, notes, due work, timetable, GPA and practice for FAST-NUCES students.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b080d",
    theme_color: "#d6143d",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "My work", url: "/tasks" },
      { name: "Timetable", url: "/timetable" },
      { name: "Past papers", url: "/past-papers" },
      { name: "Saved papers", url: "/saved" },
    ],
  };
}
