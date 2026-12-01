import { Suspense } from "react";
import { FilesGallerySkeleton } from "@/features/files/components/gallery/files-gallery-skeleton";
import { FilesGalleryPage } from "@/features/files/components/gallery/files-gallery-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/files");

export default function FilesRoutePage() {
  return (
    <Suspense fallback={<FilesGallerySkeleton />}>
      <FilesGalleryPage />
    </Suspense>
  );
}
