import type { BusinessData } from "./types";

/**
 * A realistic sample business so the full generate -> preview flow can be
 * demoed without performing a live Google Maps scrape (useful for local dev,
 * tests, and environments where scraping is blocked).
 */
export function getSampleBusiness(): BusinessData {
  return {
    name: "Blue Bottle Corner Cafe",
    category: "Coffee shop",
    description:
      "A cozy neighborhood cafe serving specialty single-origin coffee, fresh pastries, and all-day brunch.",
    rating: 4.7,
    reviewCount: 1284,
    address: "123 Market Street, San Francisco, CA 94103",
    phone: "+1 415-555-0142",
    website: "https://bluebottlecorner.example.com",
    priceLevel: "$$",
    hours: [
      "Monday: 7:00 AM – 7:00 PM",
      "Tuesday: 7:00 AM – 7:00 PM",
      "Wednesday: 7:00 AM – 7:00 PM",
      "Thursday: 7:00 AM – 7:00 PM",
      "Friday: 7:00 AM – 8:00 PM",
      "Saturday: 8:00 AM – 8:00 PM",
      "Sunday: 8:00 AM – 6:00 PM",
    ],
    reviews: [
      {
        author: "Jordan M.",
        rating: 5,
        text: "Best flat white in the city and the staff are incredibly friendly. My go-to morning spot.",
      },
      {
        author: "Priya S.",
        rating: 5,
        text: "Lovely atmosphere, great for working. The almond croissant is a must-try.",
      },
      {
        author: "Daniel K.",
        rating: 4,
        text: "Solid coffee and cozy seating. Can get busy on weekends but worth the wait.",
      },
    ],
    isSample: true,
  };
}
