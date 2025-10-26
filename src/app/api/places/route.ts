import { NextRequest, NextResponse } from "next/server";
import moment from "moment-timezone";

export async function POST(req: NextRequest) {
  const { query, location, timezone } = await req.json();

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
          "places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.websiteUri,places.photos,places.id,places.reviews,places.googleMapsUri,places.currentOpeningHours,places.regularOpeningHours,places.internationalPhoneNumber,places.nationalPhoneNumber,places.currentSecondaryOpeningHours,places.location,places.utcOffsetMinutes",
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

      // Get timezone for the place
      const getPlaceTimezone = () => {
        // Priority 1: Use browser timezone if provided
        if (timezone) {
          return timezone;
        }

        // Priority 2: Use place's UTC offset if available
        if (place.utcOffsetMinutes !== undefined) {
          // Convert UTC offset to timezone string
          const offsetHours = Math.floor(Math.abs(place.utcOffsetMinutes) / 60);
          const offsetMinutes = Math.abs(place.utcOffsetMinutes) % 60;
          const sign = place.utcOffsetMinutes >= 0 ? "+" : "-";
          return `Etc/GMT${sign}${offsetHours}`;
        }

        // Priority 3: Guess timezone from coordinates
        if (place.location) {
          return moment.tz.guess(); // Use moment's timezone guessing as fallback
        }

        // Default fallback
        return moment.tz.guess();
      };

      // Check if currently open
      const isCurrentlyOpen = () => {
        if (!place.currentOpeningHours || !place.currentOpeningHours.periods) {
          return null;
        }

        const placeTimezone = getPlaceTimezone();
        const now = moment().tz(placeTimezone);
        const dayIndex = now.day(); // 0 = Sunday, 1 = Monday, etc.
        const currentTime = now.hour() * 100 + now.minute();

        const todayPeriods = place.currentOpeningHours.periods.filter(
          (period: any) => period.open?.day === dayIndex
        );

        if (!todayPeriods || todayPeriods.length === 0) {
          return false;
        }

        return todayPeriods.some((period: any) => {
          const openTime =
            (period.open?.hour || 0) * 100 + (period.open?.minute || 0);
          const closeTime =
            (period.close?.hour || 0) * 100 + (period.close?.minute || 0);

          // Handle 24-hour operation
          if (!period.close) {
            return true;
          }

          if (closeTime < openTime) {
            // Spans midnight (e.g., 22:00 - 06:00)
            return currentTime >= openTime || currentTime < closeTime;
          }
          // Normal case (e.g., 07:00 - 15:00)
          return currentTime >= openTime && currentTime < closeTime;
        });
      };

      return {
        ...place,
        photoUrl,
        photos: processedPhotos,
        rating: place.rating || null,
        totalRating: 5,
        userRatingCount: place.userRatingCount || 0,
        phoneNumber:
          place.internationalPhoneNumber || place.nationalPhoneNumber || null,
        openingHours: processOpeningHours(
          place.currentOpeningHours || place.regularOpeningHours
        ),
        isCurrentlyOpen: isCurrentlyOpen(),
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
