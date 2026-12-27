import type { PlaceProvider, ProviderResult, SearchParams } from "./types";

/**
 * Placeholder adapter for future Geoapify integration.
 * Not implemented (would require API key / paid plan). Kept for multi-provider architecture.
 */
export class GeoapifyProvider implements PlaceProvider {
  readonly name = "geoapify" as const;
  async search(_params: SearchParams): Promise<ProviderResult> { void _params;
    throw new Error("Geoapify provider not configured.");
  }
}

/**
 * Placeholder adapter for future Foursquare integration.
 * Not implemented (would require API key / paid plan). Kept for multi-provider architecture.
 */
export class FoursquareProvider implements PlaceProvider {
  readonly name = "foursquare" as const;
  async search(_params: SearchParams): Promise<ProviderResult> { void _params;
    throw new Error("Foursquare provider not configured.");
  }
}
