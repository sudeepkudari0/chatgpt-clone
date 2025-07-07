"use client";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { SlidersHorizontal, Star, X } from "lucide-react";
import { useState } from "react";

interface StarRatingFilterProps {
  currentRating: number;
  onRatingChange: (rating: number) => void;
}

function StarRatingFilter({
  currentRating,
  onRatingChange,
}: StarRatingFilterProps) {
  const ratingOptions = [4, 3, 2, 1];

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-5 w-5 ${
          i < rating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"
        }`}
      />
    ));
  };

  return (
    <div className="space-y-2">
      <h4 className="font-medium text-sm">Minimum Rating</h4>
      <div className="flex flex-col gap-2">
        {ratingOptions.map((rating) => (
          <Button
            key={rating}
            variant="ghost"
            className={`w-full justify-start h-auto p-2 ${
              currentRating === rating ? "bg-accent" : ""
            }`}
            onClick={() => onRatingChange(rating)}
          >
            <div className="flex items-center gap-2">
              {renderStars(rating)}
              <span className="text-sm text-muted-foreground">& up</span>
            </div>
          </Button>
        ))}
      </div>
    </div>
  );
}

interface ReviewCountFilterProps {
  currentReviewCount: number;
  onReviewCountChange: (count: number) => void;
}

function ReviewCountFilter({
  currentReviewCount,
  onReviewCountChange,
}: ReviewCountFilterProps) {
  // Industry-standard thresholds for review counts
  const reviewOptions = [10, 50, 100, 500];

  return (
    <div className="space-y-2">
      <h4 className="font-medium text-sm">Minimum Reviews</h4>
      <div className="grid grid-cols-2 gap-2">
        {reviewOptions.map((count) => (
          <Button
            key={count}
            variant="outline"
            size="sm"
            className={`justify-center h-9 ${
              currentReviewCount === count ? "bg-accent border-primary" : ""
            }`}
            onClick={() => onReviewCountChange(count)}
          >
            {count}+
          </Button>
        ))}
      </div>
    </div>
  );
}

export interface ActiveFilters {
  rating: number;
  reviewCount: number;
}

interface FilterControlsProps {
  activeFilters: ActiveFilters;
  onFilterChange: (filters: ActiveFilters) => void;
  disabled?: boolean;
}

export function FilterControls({
  activeFilters,
  onFilterChange,
  disabled,
}: FilterControlsProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleRatingChange = (newRating: number) => {
    const rating = activeFilters.rating === newRating ? 0 : newRating;
    onFilterChange({ ...activeFilters, rating });
  };

  const handleReviewCountChange = (newCount: number) => {
    const reviewCount = activeFilters.reviewCount === newCount ? 0 : newCount;
    onFilterChange({ ...activeFilters, reviewCount });
  };

  const clearFilters = () => {
    onFilterChange({ rating: 0, reviewCount: 0 });
  };

  const hasActiveFilters = activeFilters.rating > 0;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 dark:border-gray-700 border-gray-200"
          disabled={disabled}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>Filter</span>
          {hasActiveFilters && (
            <span className="h-2 w-2 rounded-full bg-blue-500"></span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64" align="end">
        <div className="grid gap-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-lg">Filters</h3>
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="text-xs"
              >
                Clear all
                <X className="ml-1 h-3 w-3" />
              </Button>
            )}
          </div>
          <Separator />
          <StarRatingFilter
            currentRating={activeFilters.rating}
            onRatingChange={handleRatingChange}
          />
          <ReviewCountFilter
            currentReviewCount={activeFilters.reviewCount}
            onReviewCountChange={handleReviewCountChange}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
