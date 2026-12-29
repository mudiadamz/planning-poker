import type { Metadata } from "next";

const title = "Room Planning Poker: Pilih Kartu Bareng Tim";
const description =
  "Kamu diajak menentukan story point bareng tim. Buka link ini, isi nama, lalu pilih kartu.";

// Rooms are private, temporary links: keep them out of search results, but
// keep the title and description for link cards in chat apps.
export const metadata: Metadata = {
  title,
  description,
  robots: { index: false },
  openGraph: { title, description, type: "website", locale: "id_ID" },
  twitter: { card: "summary", title, description },
};

export default function RoomLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
