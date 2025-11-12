"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Coffee,
  Fuel,
  Search,
  ShoppingCart,
  Stethoscope,
  UtensilsCrossed,
  AlertTriangle,
  CalendarDays,
  MapPin,
  Loader2,
  Star,
  MessageSquare,
  TrendingUp,
} from "lucide-react";
import { useState, useEffect, useCallback, useRef } from "react";
import { PlaceCard } from "@/components/explore/place-card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import moment from "moment-timezone";

interface Location {
  lat: number;
  lng: number;
}

interface Place {
  id: string;
  displayName: { text: string };
  formattedAddress: string;
  rating?: number;
  userRatingCount?: number;
  websiteUri?: string;
  photoUrl: string;
  photos?: any[];
  reviews?: any[];
  phoneNumber?: string;
  openingHours?: any;
  isCurrentlyOpen?: boolean | null;
  googleMapsUri?: string;
}

const categoryButtons = [
  {
    name: "Restaurants",
    icon: UtensilsCrossed,
    query: "restaurants near me",
    color:
      "bg-green-100 text-green-500 hover:bg-green-200 hover:text-green-600 dark:bg-green-900 dark:text-green-400 dark:hover:bg-green-800 dark:hover:text-green-300",
  },
  {
    name: "Doctors",
    icon: Stethoscope,
    query: "doctors near me",
    color:
      "bg-blue-100 text-blue-500 hover:bg-blue-200 hover:text-blue-600 dark:bg-blue-900 dark:text-blue-400 dark:hover:bg-blue-800 dark:hover:text-blue-300",
  },
  {
    name: "Grocery",
    icon: ShoppingCart,
    query: "grocery stores near me",
    color:
      "bg-red-100 text-red-500 hover:bg-red-200 hover:text-red-600 dark:bg-red-900 dark:text-red-400 dark:hover:bg-red-800 dark:hover:text-red-300",
  },
  {
    name: "Coffee",
    icon: Coffee,
    query: "coffee shops near me",
    color:
      "bg-yellow-100 text-yellow-500 hover:bg-yellow-200 hover:text-yellow-600 dark:bg-yellow-900 dark:text-yellow-400 dark:hover:bg-yellow-800 dark:hover:text-yellow-300",
  },
  {
    name: "Gas Stations",
    icon: Fuel,
    query: "gas stations near me",
    color:
      "bg-purple-100 text-purple-500 hover:bg-purple-200 hover:text-purple-600 dark:bg-purple-900 dark:text-purple-400 dark:hover:bg-purple-800 dark:hover:text-purple-300",
  },
  {
    name: "Events",
    icon: CalendarDays,
    query: "events near me",
    color:
      "bg-pink-100 text-pink-500 hover:bg-pink-200 hover:text-pink-600 dark:bg-pink-900 dark:text-pink-400 dark:hover:bg-pink-800 dark:hover:text-pink-300",
  },
] as const;

export function ExploreClient() {
  const resultsRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [filteredResults, setFilteredResults] = useState<Place[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<Location | null>(null);
  const [locationStatus, setLocationStatus] = useState(
    "Requesting location..."
  );
  const [locationError, setLocationError] = useState(false);
  const [isLocationLoading, setIsLocationLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [filterByRating, setFilterByRating] = useState(false);
  const [filterByReviews, setFilterByReviews] = useState(false);
  const [filterByTrending, setFilterByTrending] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let newFilteredResults = [...results];

    if (filterByTrending) {
      newFilteredResults = newFilteredResults.filter(
        (place) =>
          (place.rating ?? 0) >= 4.0 && (place.userRatingCount ?? 0) >= 100
      );
    } else {
      if (filterByRating) {
        newFilteredResults = newFilteredResults.filter(
          (place) => (place.rating ?? 0) >= 4.0
        );
      }
      if (filterByReviews) {
        newFilteredResults = newFilteredResults.filter(
          (place) => (place.userRatingCount ?? 0) >= 100
        );
      }
    }
    setFilteredResults(newFilteredResults);
  }, [results, filterByRating, filterByReviews, filterByTrending]);

  useEffect(() => {
    if (!mounted) return;

    const requestLocation = () => {
      setIsLocationLoading(true);

      if (!("geolocation" in navigator)) {
        setLocationError(true);
        setLocationStatus("Geolocation is not supported by your browser.");
        setIsLocationLoading(false);
        return;
      }

      const timeoutId = setTimeout(() => {
        setLocationError(true);
        setLocationStatus("Location request timed out. Using default search.");
        setIsLocationLoading(false);
      }, 10000);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          clearTimeout(timeoutId);
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          setLocationStatus("Location access granted.");
          setLocationError(false);
          setIsLocationLoading(false);
        },
        (error) => {
          clearTimeout(timeoutId);
          setLocationError(true);
          let errorMessage = "Location access denied.";

          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage =
                "Location access denied. Please enable location in your browser.";
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = "Location information unavailable.";
              break;
            case error.TIMEOUT:
              errorMessage = "Location request timed out.";
              break;
            default:
              errorMessage = "Unable to retrieve location.";
          }

          setLocationStatus(errorMessage);
          setIsLocationLoading(false);
        },
        {
          enableHighAccuracy: false,
          timeout: 8000,
          maximumAge: 300000,
        }
      );
    };

    const timer = setTimeout(requestLocation, 100);
    return () => clearTimeout(timer);
  }, [mounted]);

  const handleSearch = useCallback(
    async (searchQuery: string) => {
      if (!searchQuery.trim()) {
        setError("Please enter a search query.");
        return;
      }

      setIsLoading(true);
      setError(null);
      setResults([]);
      setFilterByRating(false);
      setFilterByReviews(false);
      setFilterByTrending(false);
      try {
        const requestBody = {
          query: searchQuery.trim(),
          location: location,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        };

        const response = await fetch("/api/places", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.error || `Request failed with status ${response.status}`
          );
        }

        const data = await response.json();

        if (data.places && Array.isArray(data.places)) {
          setResults(data.places);
          resultsRef.current?.scrollIntoView({ behavior: "smooth" });
          if (data.places.length === 0) {
            setError(
              `No results found for "${searchQuery}". Try a different search term.`
            );
          }
        } else {
          throw new Error("Invalid response format from server");
        }
      } catch (e: any) {
        console.error("Search error:", e);
        const errorMessage =
          e.message || "An error occurred while searching. Please try again.";
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    },
    [location]
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (query.trim()) {
        handleSearch(query);
      }
    },
    [query, handleSearch]
  );

  const handleCategoryClick = useCallback(
    (categoryQuery: string) => {
      setQuery(categoryQuery);
      handleSearch(categoryQuery);
    },
    [handleSearch]
  );

  const retryLocation = useCallback(() => {
    if (!mounted) return;
    setLocationError(false);
    setLocationStatus("Requesting location...");
    setIsLocationLoading(true);
    setTimeout(() => window.location.reload(), 100);
  }, [mounted]);

  if (!mounted) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const handleRatingToggle = () => {
    setFilterByRating(!filterByRating);
    if (filterByTrending) setFilterByTrending(false); // Deactivate trending if a specific filter is toggled
  };

  const handleReviewsToggle = () => {
    setFilterByReviews(!filterByReviews);
    if (filterByTrending) setFilterByTrending(false);
  };

  const handleTrendingToggle = () => {
    const isActivating = !filterByTrending;
    setFilterByTrending(isActivating);
    if (isActivating) {
      setFilterByRating(false);
      setFilterByReviews(false);
    }
  };

  return (
    <div className="flex-1 space-y-8 p-4 md:p-8 pt-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
      <div className="flex flex-col items-center text-center space-y-2 pt-16">
        <h1 className="text-3xl md:text-5xl font-bold tracking-tight bg-gradient-to-r from-blue-500 to-purple-500 text-transparent bg-clip-text">
          Find Anything Anywhere
        </h1>
        <p className="hidden md:block text-muted-foreground max-w-2xl text-sm md:text-lg">
          Looking for a restaurant, other services, or fun plans? Chat-Gpt Clone
          Explore helps you find it
        </p>
      </div>

      <Card className="max-w-4xl mx-auto p-4 md:p-6 shadow-sm bg-background border-0">
        <form onSubmit={handleSubmit} className="relative mb-4">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask anything... e.g., 'Where can I get breakfast near me?'"
            className="h-14 text-base bg-background pl-4 pr-16 rounded-lg border-gray-200 dark:border-gray-700"
            disabled={isLoading}
          />
          <Button
            type="submit"
            size="icon"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 rounded-md bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700"
            disabled={isLoading || !query.trim()}
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Search className="h-5 w-5" />
            )}
          </Button>
        </form>

        <div className="flex items-center justify-between w-full gap-2 text-sm text-muted-foreground mb-6">
          <div className="flex items-center gap-2 w-full">
            {isLocationLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : locationError ? (
              <AlertTriangle className="h-4 w-4 text-orange-500" />
            ) : (
              <MapPin className="h-4 w-4 text-green-500" />
            )}
            <span
              className={
                locationError ? "text-orange-600" : "text-muted-foreground"
              }
            >
              {locationStatus}
            </span>
            {locationError && (
              <Button
                variant="link"
                size="sm"
                onClick={retryLocation}
                className="h-auto p-0 text-xs underline"
              >
                Retry
              </Button>
            )}
          </div>
        </div>

        {/* Updated category buttons section with horizontal scroll */}
        <div className="mb-6 overflow-hidden">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2 md:grid md:grid-cols-6 md:overflow-visible md:pb-0">
            {categoryButtons.map((item) => (
              <Button
                key={item.name}
                variant="outline"
                className={`flex flex-row gap-2 hover:bg-accent transition-colors whitespace-nowrap flex-shrink-0 md:flex-shrink dark:border-gray-700 border-gray-200 ${item.color}`}
                onClick={() => handleCategoryClick(item.query)}
                disabled={isLoading}
              >
                <item.icon className="h-6 w-6" />
                <span className="text-xs">{item.name}</span>
              </Button>
            ))}
          </div>
        </div>

        {/* Add custom CSS for hiding scrollbar */}
        <style jsx>{`
          .scrollbar-hide {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
          .scrollbar-hide::-webkit-scrollbar {
            display: none;
          }
        `}</style>
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2 md:grid md:grid-cols-6 md:overflow-visible md:pb-0">
            <Button
              variant={filterByRating ? "secondary" : "outline"}
              onClick={handleRatingToggle}
              disabled={isLoading || results.length === 0}
              className={cn(
                "gap-2 dark:border-gray-700 border-gray-200",
                filterByRating && "bg-blue-500 dark:bg-blue-600 text-white"
              )}
            >
              <Star className="h-4 w-4" /> 4.0+ Stars
            </Button>
            <Button
              variant={filterByReviews ? "secondary" : "outline"}
              onClick={handleReviewsToggle}
              disabled={isLoading || results.length === 0}
              className={cn(
                "gap-2 dark:border-gray-700 border-gray-200",
                filterByReviews && "bg-blue-500 dark:bg-blue-600 text-white"
              )}
            >
              <MessageSquare className="h-4 w-4" /> 100+ Reviews
            </Button>
            <Button
              variant={filterByTrending ? "secondary" : "outline"}
              onClick={handleTrendingToggle}
              disabled={isLoading || results.length === 0}
              className={cn(
                "gap-2 dark:border-gray-700 border-gray-200",
                filterByTrending && "bg-blue-500 dark:bg-blue-600 text-white"
              )}
            >
              <TrendingUp className="h-4 w-4" /> Trending Picks
            </Button>
          </div>
        </div>
      </Card>

      <div className="max-w-7xl mx-auto">
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card
                key={i}
                className="overflow-hidden bg-white dark:bg-gray-800 border-0 shadow-sm"
              >
                <Skeleton className="h-48 w-full" />
                <div className="p-4 space-y-3">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                  <div className="flex gap-2">
                    <Skeleton className="h-8 flex-1" />
                    <Skeleton className="h-8 w-12" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {error && !isLoading && (
          <div className="text-center py-8">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <p className="text-destructive text-lg font-medium mb-2">
              Search Error
            </p>
            <p className="text-muted-foreground">{error}</p>
            {query && (
              <Button
                variant="outline"
                onClick={() => handleSearch(query)}
                className="mt-4"
                disabled={isLoading}
              >
                Try Again
              </Button>
            )}
          </div>
        )}

        {!isLoading && !error && filteredResults.length > 0 && (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg md:text-xl font-semibold text-gray-900 dark:text-white">
                {filteredResults.length} results for "{query}"
              </h2>
            </div>
            <div
              ref={resultsRef}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filteredResults.map((place) => (
                <PlaceCard key={place.id} place={place} />
              ))}
            </div>
          </>
        )}

        {!isLoading && !error && filteredResults.length === 0 && query && (
          <div className="text-center py-12">
            <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground text-lg">
              No results found for "{query}"
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Try searching for something else or check your spelling
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
