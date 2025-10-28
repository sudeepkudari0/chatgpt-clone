"use client";

import Image from "next/image";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Star, MapPin, Globe2, Phone, User } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";

const renderStars = (rating: number) => {
  const fullStars = Math.floor(rating);
  const halfStar = rating % 1 !== 0;
  const emptyStars = 5 - fullStars - (halfStar ? 1 : 0);

  return (
    <div className="flex items-center">
      {[...Array(fullStars)].map((_, i) => (
        <Star
          key={`full-${i}`}
          className="h-3 w-3 text-yellow-500 fill-yellow-500"
        />
      ))}
      {halfStar && (
        <Star
          className="h-3 w-3 text-yellow-500 fill-yellow-500"
          style={{ clipPath: "inset(0 50% 0 0)" }}
        />
      )}
      {[...Array(emptyStars)].map((_, i) => (
        <Star key={`empty-${i}`} className="h-3 w-3 text-gray-300" />
      ))}
    </div>
  );
};

const formatOpeningHours = (openingHours: any) => {
  if (!openingHours) return null;

  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todayHours: string | null = openingHours[today];

  if (!todayHours) return null;
  if (todayHours === "Open 24 hours") return "Open 24 hours";

  const normalize = (str: string) =>
    str
      .replace(/[\u2013\u2014\u2212]/g, "-") // en/em dashes, minus
      .replace(/[\u202f\u2009\u00a0]/g, " ") // thin/narrow/nbsp
      .replace(/\s+-\s+/g, "-")
      .trim();

  const to24 = (h: number, m: number, period?: string) => {
    let hour = h;
    if (period) {
      const p = period.toUpperCase();
      if (p === "AM" && hour === 12) hour = 0;
      if (p === "PM" && hour !== 12) hour = hour + 12;
    }
    const hh = String(hour).padStart(2, "0");
    const mm = String(m).padStart(2, "0");
    return `${hh}:${mm}`;
  };

  const to12 = (hour24: number, minute: number) => {
    const period = hour24 >= 12 ? "PM" : "AM";
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    const mm = String(minute).padStart(2, "0");
    return { time: `${hour12}:${mm}`, period };
  };

  const parsePart = (part: string) => {
    const s = part.trim();
    // Match 12h like 9:00 AM or 12:30 pm
    const m12 = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (m12) {
      const h = parseInt(m12[1], 10);
      const m = parseInt(m12[2], 10);
      const p = m12[3];
      return {
        h24: to24(h, m, p),
        h12: `${h}:${String(m).padStart(2, "0")}`,
        p: p.toUpperCase(),
      };
    }

    // Match 24h like 09:00
    const m24 = s.match(/^(\d{1,2}):(\d{2})$/);
    if (m24) {
      const h = parseInt(m24[1], 10);
      const m = parseInt(m24[2], 10);
      const { time, period } = to12(h, m);
      return {
        h24: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
        h12: time,
        p: period,
      };
    }

    return null;
  };

  const normalized = normalize(todayHours);
  // Support multiple intervals separated by commas
  const intervals = normalized.split(",").map((seg) => seg.trim());

  const formatted = intervals
    .map((interval) => {
      const [startRaw, endRaw] = interval.split("-");
      if (!startRaw || !endRaw) return interval; // fallback
      const start = parsePart(startRaw);
      const end = parsePart(endRaw);
      if (!start || !end) return interval; // fallback if parsing failed
      return `${start.h12} ${start.p} – ${end.h12} ${end.p}`;
    })
    .join(", ");

  return formatted || todayHours;
};

export function PlaceCard({ place }: { place: any }) {
  const photos =
    place.photos && place.photos.length > 0
      ? place.photos
      : [
          {
            name: "placeholder",
            url: place.photoUrl || "https://via.placeholder.com/400",
          },
        ];

  const todayHours = formatOpeningHours(place.openingHours);

  return (
    <Card className="overflow-hidden h-full flex flex-col relative border-0 shadow-sm bg-background">
      <div className="relative w-full h-[10rem] bg-gray-100 dark:bg-gray-800">
        <Carousel className="w-full h-full">
          <CarouselContent>
            {photos.map((photo: any, index: number) => (
              <CarouselItem key={index}>
                <div className="relative w-full h-[10rem]">
                  <Image
                    src={photo.url}
                    alt={place.displayName?.text || "Place photo"}
                    layout="fill"
                    objectFit="cover"
                    className="transition-transform duration-300"
                  />
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>

          {photos.length > 1 && (
            <>
              <CarouselPrevious className="absolute left-2 top-1/2 -translate-y-1/2 h-8 w-8 bg-white/80 hover:bg-white shadow-sm" />
              <CarouselNext className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 bg-white/80 hover:bg-white shadow-sm" />
            </>
          )}
        </Carousel>
      </div>

      <CardContent className="flex-grow p-2">
        <div>
          <h3 className="font-medium text-lg text-gray-900 dark:text-gray-100 line-clamp-1">
            {place.displayName?.text}
          </h3>
        </div>

        {place.rating && (
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
              {place.rating.toFixed(1)}
            </span>
            {renderStars(place.rating)}
            <span className="text-sm text-gray-500 dark:text-gray-400">
              ({place.userRatingCount || 0})
            </span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            {place.isCurrentlyOpen !== null && (
              <div
                className={`w-2 h-2 rounded-full ${
                  place.isCurrentlyOpen ? "bg-green-500" : "bg-red-500"
                }`}
              />
            )}
            <span
              className={`text-sm font-medium ${
                place.isCurrentlyOpen
                  ? "text-green-600 dark:text-green-400"
                  : "text-red-600 dark:text-red-400"
              }`}
            >
              {place.isCurrentlyOpen !== null
                ? place.isCurrentlyOpen
                  ? "Open"
                  : "Closed"
                : "Hours unknown"}
            </span>
            {todayHours && (
              <>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  •
                </span>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {todayHours}
                </span>
              </>
            )}
          </div>
        </div>

        {place.formattedAddress && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 cursor-help">
                  {place.formattedAddress}
                </p>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <span className="text-xs text-gray-700 dark:text-gray-300">
                  {place.formattedAddress}
                </span>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
        {place.reviews?.length > 0 && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-start gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-800 rounded-lg cursor-help">
                  <User className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-1">
                      "{place.reviews[0].text?.text || "No review text"}"
                    </p>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <span className="text-xs text-gray-700 dark:text-gray-300">
                  {place.reviews[0].text?.text || "No review text"}
                </span>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}

        <div className="flex gap-2 pt-2">
          <Link
            href={place.googleMapsUri || "#"}
            target="_blank"
            className={cn(
              "bg-[#d2f7ff] text-[#000] hover:bg-[#d2f7ff] dark:bg-[#47d6f6] dark:text-[#000] dark:hover:bg-[#d2f7ff] flex items-center justify-center px-2 py-1 rounded-xl"
            )}
          >
            <MapPin className="h-4 w-4 mr-1" />
            <span className="font-medium text-xs">Explore</span>
          </Link>

          {place.phoneNumber && (
            <Link
              href={`tel:${place.phoneNumber}`}
              className={cn(
                "bg-[#d2f7ff] text-[#000] hover:bg-[#d2f7ff] dark:bg-[#47d6f6] dark:text-[#000] dark:hover:bg-[#d2f7ff] flex items-center justify-center px-2 py-1 rounded-xl"
              )}
            >
              <Phone className="h-4 w-4" />
            </Link>
          )}

          {place.websiteUri && (
            <Link
              href={place.websiteUri}
              target="_blank"
              className={cn(
                "bg-[#d2f7ff] text-[#000] hover:bg-[#d2f7ff] dark:bg-[#47d6f6] dark:text-[#000] dark:hover:bg-[#d2f7ff] flex items-center justify-center px-2 py-1 rounded-xl"
              )}
            >
              <Globe2 className="h-4 w-4" />
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
