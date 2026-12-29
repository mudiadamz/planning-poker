import type { Metadata, ResolvingMetadata } from "next";

const title = "Room Planning Poker: Pilih Kartu Bareng Tim";
const description =
  "Kamu diajak menentukan story point bareng tim. Buka link ini, isi nama, lalu pilih kartu.";

// Rooms are private, temporary links: keep them out of search results, but
// keep the title and description for link cards in chat apps.
// Setting openGraph here replaces the inherited one, so pass on its image
// (app/opengraph-image.png). Next fills twitter:image from it.
export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const images = (await parent).openGraph?.images ?? [];
  return {
    title,
    description,
    robots: { index: false },
    openGraph: { title, description, type: "website", locale: "id_ID", images },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function RoomLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
