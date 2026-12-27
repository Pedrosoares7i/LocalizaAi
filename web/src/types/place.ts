export type PlaceCategory =
  | "Restaurante"
  | "Fast-food"
  | "Lanchonete"
  | "Cafeteria"
  | "Padaria"
  | "Pizzaria"
  | "Bar"
  | "Sorveteria"
  | "Farmácia"
  | "Hospital"
  | "Supermercado"
  | "Posto de combustível"
  | "Escola"
  | "Banco"
  | "Hamburgueria"
  | "Confeitaria"
  | "Praça de alimentação"
  | "Lanchonete/Delicatéssen"
  | "Local";

export type PriceLevel = 1 | 2 | 3 | 4;

export interface Place {
  id: string;
  name: string;
  categories: PlaceCategory[];
  rating: number;
  reviewsCount: number;
  priceLevel: PriceLevel;
  description: string;
  address: string;
  neighborhood: string;
  city: string;
  lat: number;
  lng: number;
  distanceKm: number;
  isOpen: boolean;
  opensAt?: string;
  closesAt?: string;
  phone: string;
  whatsapp?: string;
  website?: string;
  openingHours?: string;
  image: string;
  tags: string[];
  delivery: boolean;
  takeout: boolean;
  featured?: boolean;
  osmId?: string;
  osmType?: string;
  osmIdsMerged?: string[];
  source?: "osm" | "mock" | "google" | "geoapify" | "foursquare";
  sourceId?: string;
  nameMissing?: boolean;
  completenessScore?: number;
  relevanceScore?: number;
}
