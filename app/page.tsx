import type { Metadata } from "next";

import { HomeLobby } from "@/components/HomeLobby";
import { SITE_URL } from "@/lib/site";

const title = "Planning Poker Online Gratis: Tentukan Story Point Bareng Tim";
const description =
  "Scrum poker di browser HP tanpa daftar: bikin room, kirim link, pilih kartu, buka serentak. Ada arti angka story point 1 sampai 21.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    type: "website",
    locale: "id_ID",
  },
  twitter: { card: "summary_large_image", title, description },
};

export default function HomePage() {
  // The canonical and og:url belong to this page only: rooms must not point at
  // the home page. They are plain tags (React hoists them into <head>) because
  // the metadata API strips the trailing slash from a root URL.
  return (
    <>
      <link rel="canonical" href={SITE_URL} />
      <meta property="og:url" content={SITE_URL} />
      <HomeLobby />
    </>
  );
}
