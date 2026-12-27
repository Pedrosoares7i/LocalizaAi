import type { Place } from "@/types/place";

export type OsmElementType = "node" | "way" | "relation";

export type OsmElement = {
  type: OsmElementType;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

export type ProviderName = "osm" | "geoapify" | "foursquare";

export type SearchParams = {
  lat: number;
  lng: number;
  radiusKm: number;
  category: string;
  q?: string;
  limit?: number;
};

export type ProviderPlace = {
  source: ProviderName;
  sourceId: string; // provider-native id
  osmType?: OsmElementType;
  osmId?: number;
  name: string | null;
  lat: number;
  lng: number;
  tags: Record<string, string>; // raw/original tags when available
  raw: Record<string, unknown>; // original payload snapshot
};

export type ProviderResult = {
  provider: ProviderName;
  places: ProviderPlace[];
  partial: boolean;
  partialReason?: string;
  meta: Record<string, unknown>;
};

export interface PlaceProvider {
  readonly name: ProviderName;
  search(params: SearchParams): Promise<ProviderResult>;
  /** Future: regional coverage/quality score (0-1) for provider selection. */
  getRegionCoverage?(region: { countryCode?: string; lat: number; lng: number }): Promise<number>;
}

export type NormalizedPlace = Place & {
  source: ProviderName;
  sourceId: string;
  nameMissing: boolean;
  rawTags: Record<string, string>;
  completenessScore: number;
  relevanceScore?: number;
};

export type DiscoveryResult = {
  places: NormalizedPlace[];
  source: ProviderName | "mixed";
  partial: boolean;
  partialReason?: string;
  meta: {
    count: number;
    radiusKm: number;
    category: string;
    center: { lat: number; lng: number };
    providers: ProviderName[];
    totalFetched: number;
    totalAfterDedupe: number;
  };
  attribution: string;
};
