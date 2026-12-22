import Autoplay from "embla-carousel-autoplay";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import safari from "../../assets/imgs/safari bg.png";

// Edit images and text here
const slides = [
  {
    image: safari,
    fit: "object-contain", // shows the whole Safari banner
    title: "",
    subtitle: "Grounds & Landscaping Management System",
    message: "Building greener spaces with quality, safety and teamwork",
  },
  {
    image:
      "https://afm-div.com/wp-content/uploads/2026/10/Dammam-Airport-Excellence-Portal-at-Sunrise.png",
    fit: "object-fill", // fills the full banner
    title: "Welcome to Dammam",
    subtitle: "King Fahd International Airport (KSA)",
    message: "Keeping our airport landscape clean, green and welcoming",
  },
];

const arrowClass =
  "absolute top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 md:h-9 md:w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-all hover:bg-black/70 hover:scale-105 active:scale-95 border border-white/20";

export default function Herosections() {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true }, [
    Autoplay({ delay: 4000, stopOnInteraction: false }),
  ]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);
  const scrollTo = useCallback(
    (index: number) => emblaApi?.scrollTo(index),
    [emblaApi],
  );

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  return (
    <section className="w-full">
      <style>{`
        @keyframes wordUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Banner */}
      <div className="relative w-full h-[35vh] min-h-[220px] overflow-hidden bg-black text-white">
        <div className="h-full w-full overflow-hidden" ref={emblaRef}>
          <div className="flex h-full">
            {slides.map((slide, index) => {
              const isActive = selectedIndex === index;
              const textAnimation = isActive
                ? "translate-y-0 opacity-100"
                : "translate-y-6 opacity-0";

              return (
                <div
                  key={slide.title}
                  className="relative h-full min-w-0 flex-[0_0_100%] overflow-hidden"
                >
                  {/* Blurred background */}
                  <img
                    src={slide.image}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl"
                  />

                  {/* Full image with slow zoom */}
                  {/* Full image with slow zoom */}
                  <img
                    src={slide.image}
                    alt={slide.title}
                    className={`relative h-full w-full ${slide.fit} transition-transform duration-[4000ms] ease-out ${
                      isActive ? "scale-105" : "scale-100"
                    }`}
                    loading={index === 0 ? "eager" : "lazy"}
                  />

                  {/* Animated text on image */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-6 pb-8 pt-8 text-center">
                    <h2
                      className={`text-lg font-bold drop-shadow-md transition-all delay-200 duration-700 sm:text-2xl ${textAnimation}`}
                    >
                      {slide.title}
                    </h2>
                    <p
                      className={`text-xs text-gray-200 drop-shadow transition-all delay-500 duration-700 sm:text-sm ${textAnimation}`}
                    >
                      {slide.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Navigation arrows */}
        <button
          type="button"
          onClick={scrollPrev}
          aria-label="Previous Slide"
          className={`${arrowClass} left-4`}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={scrollNext}
          aria-label="Next Slide"
          className={`${arrowClass} right-4`}
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Pagination dots */}
        <div className="absolute bottom-3 left-0 right-0 z-20 flex justify-center gap-2">
          {slides.map((slide, i) => (
            <button
              type="button"
              key={slide.title}
              onClick={() => scrollTo(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                selectedIndex === i
                  ? "w-6 bg-white"
                  : "w-2 bg-white/40 hover:bg-white/70"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Text-only animation box below the banner */}
      <div className="w-full bg-gradient-to-r from-sky-900 via-sky-700 to-emerald-700 px-6 py-4 text-center text-white">
        {/* The key restarts the animation on every slide change */}
        <p
          key={selectedIndex}
          className="flex flex-wrap justify-center gap-x-2 text-base font-semibold sm:text-xl"
        >
          {slides[selectedIndex].message.split(" ").map((word, i) => (
            <span
              key={i}
              className="inline-block animate-[wordUp_0.6s_ease-out_both]"
              style={{ animationDelay: `${i * 0.12}s` }}
            >
              {word}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
