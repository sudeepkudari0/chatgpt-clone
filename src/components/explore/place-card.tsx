"use client";

import Image from "next/image";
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
import Link from "next/link";
import { cn } from "@/lib/utils";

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
  const todayHours = openingHours[today];

  if (!todayHours) return null;

  if (todayHours === "Open 24 hours") {
    return "Open 24 hours";
  }

  return todayHours;
};

export function PlaceCard({ place }: { place: any }) {
  // Get all photos or use placeholder - URLs are now pre-processed on the server
  const photos =
    place.photos && place.photos.length > 0
      ? place.photos
      : [
          {
            name: "placeholder",
            url: place.photoUrl || "https://placehold.co/600x400.png",
          },
        ];

  const todayHours = formatOpeningHours(place.openingHours);

  return (
    <Card className="overflow-hidden h-full flex flex-col relative border-0 shadow-sm bg-background">
      {/* Photo Carousel */}
      <div className="relative w-full h-48 bg-gray-100 dark:bg-gray-800">
        <Carousel className="w-full h-full">
          <CarouselContent>
            {photos.map((photo: any, index: number) => (
              <CarouselItem key={index}>
                <div className="relative w-full h-48">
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

          {/* Only show navigation if there are multiple photos */}
          {photos.length > 1 && (
            <>
              <CarouselPrevious className="absolute left-2 top-1/2 -translate-y-1/2 h-8 w-8 bg-white/80 hover:bg-white shadow-sm" />
              <CarouselNext className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 bg-white/80 hover:bg-white shadow-sm" />
            </>
          )}
        </Carousel>
      </div>

      <CardContent className="flex-grow p-4 space-y-3">
        {/* Place Name */}
        <div>
          <h3 className="font-medium text-lg text-gray-900 dark:text-gray-100 line-clamp-2">
            {place.displayName?.text}
          </h3>
        </div>

        {/* Rating */}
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

        {/* Open/Closed Status */}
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

        {/* Address */}
        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
          {place.formattedAddress}
        </p>

        {/* Review Preview */}
        {place.reviews?.length > 0 && (
          <div className="flex items-start gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <User className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2">
                "{place.reviews[0].text?.text || "No review text"}"
              </p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 pt-2">
          <Link
            href={place.googleMapsUri || "#"}
            target="_blank"
            className={cn(
              buttonVariants({ variant: "ghost" }),
              " bg-[#d2f7ff] text-[#000] hover:bg-[#d2f7ff] dark:bg-[#47d6f6] dark:text-[#000] dark:hover:bg-[#d2f7ff] flex items-center justify-center"
            )}
          >
            <MapPin className="h-4 w-4" />
            <span className="font-medium">Directions</span>
          </Link>

          {place.phoneNumber && (
            <Link
              href={`tel:${place.phoneNumber}`}
              className={cn(
                buttonVariants({ variant: "ghost" }),
                " bg-[#d2f7ff] text-[#000] hover:bg-[#d2f7ff] dark:bg-[#47d6f6] dark:text-[#000] dark:hover:bg-[#d2f7ff]"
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
                buttonVariants({ variant: "ghost" }),
                " bg-[#d2f7ff] text-[#000] hover:bg-[#d2f7ff] dark:bg-[#47d6f6] dark:text-[#000] dark:hover:bg-[#d2f7ff]"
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
