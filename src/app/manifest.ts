import type { MetadataRoute } from "next";
import tokens from "../../design/tokens.json";

const background = tokens.themes.dark.color.background.$value;

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lifestyle Platform",
    short_name: "Lifestyle",
    description: "Food, shopping, finance and travel in one place.",
    start_url: "/",
    display: "standalone",
    background_color: background,
    theme_color: background,
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
