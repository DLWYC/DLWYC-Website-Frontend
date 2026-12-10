import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaArrowLeft,
  FaTimes,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";

const TOTAL_IMAGES = 96;
const PAGE_SIZE = 24;

type GalleryImage = {
  src: string;
  alt: string;
};

type BentoPattern = "large" | "medium" | "tall" | "wide";

const images: GalleryImage[] = Array.from(
  { length: TOTAL_IMAGES },
  (_, index) => ({
    src: `/pix${index + 1}.jpg`,
    alt: `Gallery image ${index + 1}`,
  }),
);

const bentoPatterns: BentoPattern[] = [
  "large",
  "medium",
  "tall",
  "medium",
  "wide",
  "medium",
  "medium",
  "tall",
  "medium",
];

function getTileClass(pattern: BentoPattern): string {
  switch (pattern) {
    case "large":
      return "col-span-2 row-span-2";
    case "wide":
      return "col-span-2 row-span-1";
    case "tall":
      return "col-span-1 row-span-2";
    default:
      return "col-span-1 row-span-1";
  }
}

export const Route = createFileRoute("/gallery")({
  component: GalleryPage,
});

function GalleryPage() {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const selected = selectedIndex !== null ? images[selectedIndex] : null;
  const visibleImages = images.slice(0, visibleCount);
  const hasMore = visibleCount < images.length;

  const openImage = useCallback((index: number) => {
    setSelectedIndex(index);
  }, []);

  const closeLightbox = useCallback(() => {
    setSelectedIndex(null);
  }, []);

  const showNext = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedIndex((prev) =>
      prev === null ? null : (prev + 1) % images.length,
    );
  }, []);

  const showPrev = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedIndex((prev) =>
      prev === null ? null : (prev - 1 + images.length) % images.length,
    );
  }, []);

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowRight") showNext();
      else if (e.key === "ArrowLeft") showPrev();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedIndex, closeLightbox, showNext, showPrev]);

  return (
    <div className="min-h-screen bg-white py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary transition-colors mb-10 font-grotesk"
          >
            <FaArrowLeft size={12} /> Back to Home
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className="text-center max-w-3xl mx-auto mb-8"
        >
          <span className="inline-block text-primary text-sm font-semibold tracking-widest uppercase mb-4 font-grotesk">
            Gallery
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 mb-5 font-geom">
            Moments We Cherish
          </h1>
          <p className="text-slate-600 text-base sm:text-lg leading-relaxed font-grotesk">
            A glimpse into worship, fellowship, and the everyday joy of life
            together as a chaplaincy family.
          </p>
        </motion.div>

        {/* Bento Grid (paginated in batches of 24 to avoid 96 simultaneous network/decode stalls) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 auto-rows-[180px] sm:auto-rows-[200px] lg:auto-rows-[220px] gap-3 sm:gap-4">
          {visibleImages.map((img, i) => {
            const pattern = bentoPatterns[i % bentoPatterns.length];
            const tileClass = getTileClass(pattern);

            return (
              <button
                key={img.src}
                type="button"
                onClick={() => openImage(i)}
                className={`
                  ${tileClass}
                  relative overflow-hidden rounded-xl
                  shadow-sm hover:shadow-xl
                  transition-all duration-300 cursor-pointer group
                  [content-visibility:auto] [contain-intrinsic-size:auto_220px]
                `}
              >
                <img
                  src={img.src}
                  alt={img.alt}
                  loading={i < 6 ? "eager" : "lazy"}
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="absolute bottom-3 left-3 text-white text-xs font-medium tracking-wide opacity-0 group-hover:opacity-100 transition-opacity duration-300 font-grotesk">
                  View
                </div>
              </button>
            );
          })}
        </div>

        {hasMore && (
          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() =>
                setVisibleCount((c) => Math.min(c + PAGE_SIZE, images.length))
              }
              className="rounded-full bg-blue-600 px-8 py-3 font-grotesk text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500 cursor-pointer"
            >
              Load more photos ({images.length - visibleCount} remaining)
            </button>
          </div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {selected && selectedIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex items-center justify-center p-4"
            onClick={closeLightbox}
          >
            <button
              type="button"
              className="absolute top-6 right-6 w-12 h-12 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center text-white hover:bg-blue-600 transition-all z-10"
              onClick={closeLightbox}
              aria-label="Close"
            >
              <FaTimes size={20} />
            </button>

            <button
              type="button"
              onClick={showPrev}
              className="absolute left-4 sm:left-8 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center text-white hover:bg-blue-600 transition-all z-10"
              aria-label="Previous image"
            >
              <FaChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={showNext}
              className="absolute right-4 sm:right-8 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center text-white hover:bg-blue-600 transition-all z-10"
              aria-label="Next image"
            >
              <FaChevronRight size={18} />
            </button>

            <motion.img
              key={selected.src}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              src={selected.src}
              alt={selected.alt}
              decoding="async"
              className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />

            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/70 text-sm font-grotesk">
              {selectedIndex + 1} / {images.length}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
