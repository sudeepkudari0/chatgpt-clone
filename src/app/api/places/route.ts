import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { query, location } = await req.json();

  if (!query) {
    return NextResponse.json({ error: "Query is required" }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    console.error("Google Places API key is missing");
    return NextResponse.json(
      { error: "Internal server error: API key not configured" },
      { status: 500 }
    );
  }

  const url = "https://places.googleapis.com/v1/places:searchText";

  const requestBody: any = {
    textQuery: query,
    maxResultCount: 12,
  };

  if (location) {
    requestBody.locationBias = {
      circle: {
        center: {
          latitude: location.lat,
          longitude: location.lng,
        },
        radius: 10000.0, // 10km radius
      },
    };
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask":
          "places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.websiteUri,places.photos,places.id,places.reviews,places.googleMapsUri,places.currentOpeningHours,places.regularOpeningHours,places.internationalPhoneNumber,places.nationalPhoneNumber,places.currentSecondaryOpeningHours",
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("Google Places API Error:", errorBody);
      throw new Error(
        `Google Places API request failed: ${response.statusText}`
      );
    }

    const data = await response.json();

    const placesWithPhotos = (data.places || []).map((place: any) => {
      let photoUrl = `https://placehold.co/600x400.png`; // Default placeholder

      // Process all photos with complete URLs
      const processedPhotos = place.photos
        ? place.photos.map((photo: any) => ({
            name: photo.name,
            url: `https://places.googleapis.com/v1/${photo.name}/media?maxHeightPx=400&key=${apiKey}`,
          }))
        : [];

      // Set main photo URL
      if (processedPhotos.length > 0) {
        photoUrl = processedPhotos[0].url;
      }

      // Process opening hours
      const processOpeningHours = (openingHours: any) => {
        if (!openingHours || !openingHours.periods) return null;

        const days = [
          "Sunday",
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
        ];
        const schedule: any = {};

        openingHours.periods.forEach((period: any) => {
          const dayIndex = period.open?.day || 0;
          const dayName = days[dayIndex];

          if (period.open && period.close) {
            const openTime = `${period.open.hour?.toString().padStart(2, "0") || "00"}:${period.open.minute?.toString().padStart(2, "0") || "00"}`;
            const closeTime = `${period.close.hour?.toString().padStart(2, "0") || "00"}:${period.close.minute?.toString().padStart(2, "0") || "00"}`;
            schedule[dayName] = `${openTime} - ${closeTime}`;
          } else if (period.open) {
            schedule[dayName] = "Open 24 hours";
          }
        });

        return schedule;
      };

      // Check if currently open
      const isCurrentlyOpen = () => {
        if (!place.currentOpeningHours) return null;

        const now = new Date();
        const dayIndex = now.getDay();
        const currentTime = now.getHours() * 100 + now.getMinutes();

        const todayPeriods = place.currentOpeningHours.periods?.filter(
          (period: any) => period.open?.day === dayIndex
        );

        if (!todayPeriods || todayPeriods.length === 0) return false;

        return todayPeriods.some((period: any) => {
          const openTime =
            (period.open?.hour || 0) * 100 + (period.open?.minute || 0);
          const closeTime =
            (period.close?.hour || 0) * 100 + (period.close?.minute || 0);

          if (closeTime < openTime) {
            // Spans midnight
            return currentTime >= openTime || currentTime <= closeTime;
          }
          return currentTime >= openTime && currentTime <= closeTime;
        });
      };

      return {
        ...place,
        photoUrl,
        // Replace the original photos array with processed photos that have complete URLs
        photos: processedPhotos,

        // Rating information
        rating: place.rating || null,
        totalRating: 5, // Google ratings are always out of 5
        userRatingCount: place.userRatingCount || 0,

        // Contact information
        phoneNumber:
          place.internationalPhoneNumber || place.nationalPhoneNumber || null,

        // Opening hours
        openingHours: processOpeningHours(
          place.currentOpeningHours || place.regularOpeningHours
        ),
        isCurrentlyOpen: isCurrentlyOpen(),

        // Reviews (first few reviews)
        reviewsCount: place.userRatingCount || 0,
        reviews: place.reviews || [],
      };
    });

    return NextResponse.json({ places: placesWithPhotos });
  } catch (error) {
    console.error("Error fetching from Google Places API:", error);
    return NextResponse.json(
      { error: "Failed to fetch from Google Places API" },
      { status: 500 }
    );
  }
}
