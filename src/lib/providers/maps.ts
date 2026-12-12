import { DEFAULT_DELIVERY_SETTINGS } from "../data/sample-store";

export interface GeocodeResult {
  provider: "google" | "mock";
  formattedAddress: string;
  city: string;
  area: string;
  pincode: string;
  lat: number;
  lng: number;
  serviceable: boolean;
  estimatedMinutes: number;
  isMock: boolean;
}

export interface MapsProvider {
  name: "google" | "mock";
  resolveAddress(query: string, serviceablePincodes?: string[]): Promise<GeocodeResult>;
}

const MOCK_LOCATIONS: Record<string, Omit<GeocodeResult, "provider" | "serviceable" | "isMock">> = {
  "517501": {
    formattedAddress: "KT Road, Tirupati, Andhra Pradesh 517501",
    city: "Tirupati",
    area: "KT Road",
    pincode: "517501",
    lat: 13.6288,
    lng: 79.4192,
    estimatedMinutes: 25,
  },
  "517507": {
    formattedAddress: "Renigunta Road, Tirupati, Andhra Pradesh 517507",
    city: "Tirupati",
    area: "Renigunta Road",
    pincode: "517507",
    lat: 13.6355,
    lng: 79.4421,
    estimatedMinutes: 30,
  },
  "560001": {
    formattedAddress: "MG Road, Bengaluru, Karnataka 560001",
    city: "Bengaluru",
    area: "MG Road",
    pincode: "560001",
    lat: 12.9716,
    lng: 77.5946,
    estimatedMinutes: 32,
  },
};

class MockMapsProvider implements MapsProvider {
  name = "mock" as const;

  async resolveAddress(
    query: string,
    serviceablePincodes = DEFAULT_DELIVERY_SETTINGS.serviceablePincodes
  ): Promise<GeocodeResult> {
    const pinMatch = query.match(/\b\d{6}\b/);
    const pincode = pinMatch ? pinMatch[0] : "517501";
    const preset = MOCK_LOCATIONS[pincode];
    const serviceable = serviceablePincodes.includes(pincode);

    return {
      provider: "mock",
      formattedAddress: preset ? preset.formattedAddress : `${query.trim()} (${pincode})`,
      city: preset ? preset.city : "Tirupati",
      area: preset ? preset.area : query.trim() || "Central Ward",
      pincode,
      lat: preset ? preset.lat : 13.6288,
      lng: preset ? preset.lng : 79.4192,
      serviceable,
      estimatedMinutes: preset ? preset.estimatedMinutes : 35,
      isMock: true,
    };
  }
}

class GoogleMapsProvider implements MapsProvider {
  name = "google" as const;

  async resolveAddress(
    query: string,
    serviceablePincodes = DEFAULT_DELIVERY_SETTINGS.serviceablePincodes
  ): Promise<GeocodeResult> {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey || apiKey.includes("your_google_maps")) {
      throw new Error("Google Maps API key not configured.");
    }

    const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
    url.searchParams.set("address", query);
    url.searchParams.set("key", apiKey);

    const res = await fetch(url.toString(), { cache: "no-store" });
    if (!res.ok) {
      throw new Error("Failed to reach Google Geocoding API.");
    }
    const data = await res.json();
    const first = data.results?.[0];
    if (!first) {
      return new MockMapsProvider().resolveAddress(query, serviceablePincodes);
    }

    const components: Array<{ long_name: string; types: string[] }> =
      first.address_components || [];
    const findType = (t: string) =>
      components.find((c) => c.types.includes(t))?.long_name || "";

    const pincode = findType("postal_code") || "517501";
    const city = findType("locality") || findType("administrative_area_level_2") || "Tirupati";
    const area = findType("sublocality_level_1") || findType("neighborhood") || city;

    return {
      provider: "google",
      formattedAddress: first.formatted_address,
      city,
      area,
      pincode,
      lat: first.geometry.location.lat,
      lng: first.geometry.location.lng,
      serviceable: serviceablePincodes.includes(pincode),
      estimatedMinutes: 30,
      isMock: false,
    };
  }
}

export function getMapsProvider(): MapsProvider {
  const configured = process.env.MAPS_PROVIDER;
  const hasKey =
    Boolean(process.env.GOOGLE_MAPS_API_KEY) &&
    !process.env.GOOGLE_MAPS_API_KEY!.includes("your_google_maps");

  if (configured === "google" && hasKey) {
    return new GoogleMapsProvider();
  }
  return new MockMapsProvider();
}
