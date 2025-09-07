import type { MergeDeep } from "type-fest";
import type { Database as DatabaseGenerated } from "./database.types";

// ===============================
// JSON Type Definitions
// ===============================

// Google Places Data Structure
export interface GooglePlacesData {
  place_id: string;
  business_name: string;
  rating: number;
  review_count: number;
  website_url?: string;
  formatted_address: string;
  opening_hours?: {
    periods?: Array<{
      open: { day: number; time: string };
      close?: { day: number; time: string };
    }>;
    weekdayDescriptions?: string[];
  };
  accessibility?: {
    wheelchairAccessibleEntrance?: boolean;
    wheelchairAccessibleParking?: boolean;
    wheelchairAccessibleRestroom?: boolean;
    wheelchairAccessibleSeating?: boolean;
  };
  types?: string[];
  phone_number?: string;
  business_status?: "OPERATIONAL" | "CLOSED_TEMPORARILY" | "CLOSED_PERMANENTLY";
}

// Google Reviews Structure
export interface GoogleReview {
  authorName: string;
  rating: number;
  text: {
    text: string;
    languageCode: string;
  };
  publishTime: string;
  relativePublishTimeDescription: string;
  originalLanguage?: string;
  translated?: boolean;
}

// Google Photos Structure
export interface GooglePhoto {
  name: string;
  widthPx: number;
  heightPx: number;
  authorAttributions?: Array<{
    displayName: string;
    uri: string;
    photoUri: string;
  }>;
}

// CMS (Medicare/Medicaid) Data Structure
export interface CMSData {
  overview: {
    ccn: string;
    facility_name: string;
    processing_date: string;
    address: {
      zip: string;
      city: string;
      phone: string;
      state: string;
      county: string;
      street: string;
    };
    location: {
      latitude: number;
      longitude: number;
    };
    ratings: {
      overall: number; // 1-5 stars
      health_inspection: number;
      staffing: number;
      quality_measures: number;
      long_stay_quality: number;
      short_stay_quality: number;
    };
    staffing: {
      administrators_left: number;
      rn_turnover_percent: number;
      rn_hours_per_resident_day: number;
      lpn_hours_per_resident_day: number;
      aide_hours_per_resident_day: number;
      total_nursing_turnover_percent: number;
      weekend_rn_hours_per_resident_day: number;
      total_nurse_hours_per_resident_day: number;
      weekend_total_hours_per_resident_day: number;
      physical_therapist_hours_per_resident_day: number;
    };
    inspections: {
      third_inspection: {
        date: string;
        deficiency_score: number;
        total_deficiencies: number;
      };
      previous_inspection: {
        date: string;
        deficiency_score: number;
        total_deficiencies: number;
      };
      most_recent_health_inspection: {
        date: string;
        deficiency_score: number;
        total_deficiencies: number;
      };
    };
    complaints_penalties: {
      fines_count: number;
      payment_denials: number;
      fines_total_dollars: number;
      substantiated_complaints: number;
      facility_reported_incidents: number;
      infection_control_citations: number;
    };
    ownership: {
      type: string;
      affiliated_entity: string;
      legal_business_name: string;
      changed_last_12_months: boolean;
    };
    facility_info: {
      councils: string;
      abuse_icon: boolean;
      in_hospital: boolean;
      provider_type: string;
      certified_beds: number;
      sprinkler_system: string;
      special_focus_status: string | null;
      average_residents_per_day: number;
      continuing_care_community: boolean;
    };
  };
  quality_measures: {
    covid_vaccination: {
      data_updated: string;
      staff_up_to_date_percent: number;
      residents_up_to_date_percent: number;
    };
    long_stay_measures: Record<
      string,
      {
        value: number;
        category: string;
        footnote: string | null;
        q1_score: number | null;
        q2_score: number | null;
        q3_score: number | null;
        q4_score: number | null;
        description: string;
        measure_code: string;
        resident_type: string;
        used_in_rating: boolean;
      }
    >;
    short_stay_measures: Record<
      string,
      {
        value: number;
        category: string;
        footnote: string | null;
        description: string;
        measure_code: string;
        expected_score: number;
        observed_score: number;
      }
    >;
    snf_quality_reporting: Record<string, any>;
  };
  recent_citations?: Array<{
    citation_date: string;
    category: string;
    tag: string;
    description: string;
    scope_severity: string;
  }>;
}

// Facility Details Array Types
export type FacilityAmenities = string[];
export type FacilityCareServices = string[];
export type FacilityDiningFeatures = string[];
export type FacilityActivityFeatures = string[];
export type FacilityPetsAllowed = string[];
export type TypesOfCare = string[];

// Facility Images
export interface FacilityImage {
  url: string;
  caption?: string;
  category:
    | "Exterior"
    | "Interior"
    | "Dining"
    | "Activities"
    | "Rooms"
    | "Amenities";
  alt_text?: string;
}

// Facility FAQs
export interface FacilityFAQ {
  question: string;
  answer: string;
  category?: "Pricing" | "Care" | "Amenities" | "Policies" | "General";
}

// ===============================
// Function Return Types
// ===============================

// Location Resolution Function Returns (Fixed: added missing city and state fields)
export interface LocationCenterResult {
  lat: number;
  lng: number;
  location_type: "zip" | "city" | "coordinates";
  facility_count?: number;
  zip_code?: string;
  city?: string; // This was missing before
  state?: string; // This was missing before
}

export interface LocationErrorResult {
  error: string;
  location_type?: string;
  location_value?: string;
  state?: string;
  facility_count?: number;
}

// Search Area Overview Result
export interface SearchAreaOverviewResult {
  search_metadata: {
    center_location: { lat: string; lng: string };
    radius_searched: number;
    search_type: "zip" | "city" | "coordinates";
    search_value: string;
    state?: string;
    facility_count_at_center: string;
  };
  summary: {
    total_facilities: number;
    avg_google_rating: number;
    has_pricing_info: number;
  };
  by_type: {
    assisted_living: number;
    skilled_nursing: number;
  };
  distance_distribution: {
    within_5_miles: number;
    "5_to_10_miles": number;
    beyond_10_miles: number;
  };
  ratings: {
    "4_to_5_stars": number;
    "3_to_4_stars": number;
    "2_to_3_stars": number;
    "1_to_2_stars": number;
    not_rated: number;
  };
  price_ranges:
    | {
        under_3000: number;
        "3000_to_5000": number;
        "5000_to_7000": number;
        over_7000: number;
        avg_min_price: number;
        avg_max_price: number;
        with_pricing: number;
      }
    | { note: string };
  features: {
    memory_care: { count: number; percentage: number };
    pet_friendly: { count: number; percentage: number };
    cms_rated: { count: number; percentage: number };
    wheelchair_accessible: { count: number; percentage: number };
  };
  top_amenities: Array<{ name: string; count: number }>;
  top_services: Array<{ name: string; count: number }>;
}

// Search By Location Result
export interface SearchByLocationResult {
  metadata: {
    total_results: number;
    returned: number;
    limit: number;
    offset: number;
    center_location: { lat: string; lng: string };
    radius_searched: number;
    sort_by: "distance" | "rating" | "price" | "cms_rating";
    filters_applied: Record<string, any>;
  };
  facilities: Array<{
    id: string;
    slug: string;
    facility_name: string;
    facility_type:
      | "assisted_living"
      | "skilled_nursing"
      | "memory_care"
      | "independent_living";
    address: {
      full: string;
      street: string;
      city: string;
      state: string;
      zip_code: string;
    };
    coordinates: { latitude: number; longitude: number };
    phone_number: string;
    google_data: {
      rating: string | null;
      reviews: string | null;
      website: string | null;
      wheelchair_accessible: string | null;
    };
    pricing: { min: number; max: number } | null;
    cms_data: {
      ccn: string;
      overall_rating: string;
      health_rating: string;
    } | null;
    features: {
      types_of_care: TypesOfCare;
      has_memory_care: boolean;
      is_pet_friendly: boolean;
    };
    distance_miles: number;
  }>;
}

// Facility Detail Result
export interface FacilityDetailResult {
  basic_info: {
    id: string;
    slug: string;
    name: string;
    type: string;
    operational_status: string;
  };
  location: {
    address_full: string;
    street: string;
    city: string;
    state: string;
    state_long?: string;
    zip: string;
    coordinates: { lat: number; lng: number };
    location_source: string;
  };
  contact: {
    phone: string;
    website?: string;
  };
  ratings: {
    google_rating?: number;
    google_reviews?: number;
    original_rating?: number;
    original_reviews?: number;
    cms_rating?: number;
  };
  pricing: {
    min?: number;
    max?: number;
    formatted: string;
  };
  services: {
    types_of_care: TypesOfCare;
    care_services: FacilityCareServices;
    amenities: FacilityAmenities;
    dining: FacilityDiningFeatures;
    activities: FacilityActivityFeatures;
    pet_policy: FacilityPetsAllowed;
    key_features: string[];
  };
  descriptions: {
    short?: string;
    long?: string;
    pros: string[];
    cons: string[];
  };
  media: {
    images: FacilityImage[];
  };
  faqs: FacilityFAQ[];
  google_data: GooglePlacesData;
  google_reviews: Array<{
    author_name: string;
    rating: number;
    text: string;
    language: string;
    publish_time: string;
    relative_time: string;
  }>;
  cms_data: {
    ccn: string;
    match_confidence: string;
    overview: CMSData["overview"];
    quality_measures: CMSData["quality_measures"];
  } | null;
  metadata: {
    created_at: string;
    updated_at: string;
    data_processed_at: string;
    source_slug: string;
  };
}

// ===============================
// Enhanced Database Type
// ===============================

export type Database = MergeDeep<
  DatabaseGenerated,
  {
    enriched: {
      Tables: {
        facilities: {
          Row: {
            // Enhanced JSONB field types
            google: GooglePlacesData | null;
            google_photos: GooglePhoto[];
            google_reviews: GoogleReview[];
            cms: CMSData | null;
            types_of_care: TypesOfCare | null;
            facility_amenities: FacilityAmenities;
            facility_care_services: FacilityCareServices;
            facility_dining_features: FacilityDiningFeatures;
            facility_activity_features: FacilityActivityFeatures;
            facility_pets_allowed: FacilityPetsAllowed;
            facility_images: FacilityImage[];
            facility_faqs: FacilityFAQ[];
            facility_pros: string[];
            facility_cons: string[];
          };
          Insert: {
            google?: GooglePlacesData | null;
            google_photos?: GooglePhoto[];
            google_reviews?: GoogleReview[];
            cms?: CMSData | null;
            types_of_care?: TypesOfCare | null;
            facility_amenities?: FacilityAmenities;
            facility_care_services?: FacilityCareServices;
            facility_dining_features?: FacilityDiningFeatures;
            facility_activity_features?: FacilityActivityFeatures;
            facility_pets_allowed?: FacilityPetsAllowed;
            facility_images?: FacilityImage[];
            facility_faqs?: FacilityFAQ[];
            facility_pros?: string[];
            facility_cons?: string[];
          };
          Update: {
            google?: GooglePlacesData | null;
            google_photos?: GooglePhoto[];
            google_reviews?: GoogleReview[];
            cms?: CMSData | null;
            types_of_care?: TypesOfCare | null;
            facility_amenities?: FacilityAmenities;
            facility_care_services?: FacilityCareServices;
            facility_dining_features?: FacilityDiningFeatures;
            facility_activity_features?: FacilityActivityFeatures;
            facility_pets_allowed?: FacilityPetsAllowed;
            facility_images?: FacilityImage[];
            facility_faqs?: FacilityFAQ[];
            facility_pros?: string[];
            facility_cons?: string[];
          };
        };
      };
      Functions: {
        get_location_center: {
          Returns: LocationCenterResult | LocationErrorResult;
        };
        search_area_overview: {
          Returns: SearchAreaOverviewResult;
        };
        search_by_location: {
          Returns: SearchByLocationResult;
        };
        get_facility_details: {
          Returns: FacilityDetailResult;
        };
        get_facility_google_data: {
          Returns: {
            place_id: string;
            business_name: string;
            rating: number;
            review_count: number;
            website?: string;
            formatted_address: string;
            opening_hours?: GooglePlacesData["opening_hours"];
            accessibility?: GooglePlacesData["accessibility"];
            recent_reviews: Array<{
              author_name: string;
              rating: number;
              text: string;
              language: string;
              time: string;
              relative_time: string;
            }>;
            total_reviews: number;
          };
        };
        get_facility_cms_data: {
          Returns: {
            facility_info: {
              name: string;
              cms_name: string;
              type: string;
              state: string;
            };
            certification: {
              cms_ccn: string;
              match_confidence: string;
              match_distance_meters: number;
              provider_type: string;
            };
            ratings: {
              overall: number;
              health_inspection: number;
              staffing: number;
              quality_measures: number;
              national_percentile: number;
              state_percentile: number;
            };
            staffing_levels: CMSData["overview"]["staffing"];
            facility_details: CMSData["overview"]["facility_info"];
            quality_measures: {
              long_stay?: Record<
                string,
                {
                  value: number;
                  description: string;
                  used_in_rating: boolean;
                  national_percentile?: number;
                }
              >;
              short_stay?: Record<
                string,
                {
                  value: number;
                  description: string;
                  used_in_rating: boolean;
                  national_percentile?: number;
                }
              >;
            };
            inspections: CMSData["overview"]["inspections"];
            recent_citations: CMSData["recent_citations"];
            penalties: CMSData["overview"]["complaints_penalties"];
            ownership: CMSData["overview"]["ownership"];
          };
        };
        get_facility_summary: {
          Returns: {
            count: number;
            summaries: Array<{
              id: string;
              slug: string;
              name: string;
              type: string;
              address: string;
              city: string;
              state: string;
              phone: string;
              google_rating?: number;
              google_reviews?: number;
              cms_overall?: number;
              cms_health?: number;
              price_range: string;
              key_features: string[];
              top_amenities: string[];
              has_cms_data: boolean;
              wheelchair_accessible: boolean;
            }>;
          };
        };
        compare_facilities: {
          Returns: {
            facilities: Array<{
              slug: string;
              name: string;
              type: string;
              location: string;
              phone: string;
            }>;
            ratings: {
              google: Array<{ slug: string; rating: number; reviews: number }>;
              cms: Array<{
                slug: string;
                overall?: number;
                health?: number;
                staffing?: number;
                available?: boolean;
              }>;
            };
            pricing: Array<{
              slug: string;
              range: string;
              min?: number;
              max?: number;
            }>;
            features: Array<{ feature: string; facilities: boolean[] }>;
            amenities: Array<{ amenity: string; facilities: boolean[] }>;
            services: Array<{ service: string; facilities: boolean[] }>;
          };
        };
        search_by_name: {
          Returns: {
            metadata: {
              query: string;
              location: {
                type: string;
                value: string;
                state?: string;
                center_found: boolean;
                center_lat: number;
                center_lng: number;
              };
              total_matches: number;
              returned: number;
              limit: number;
              min_similarity: number;
              include_nearby: boolean;
            };
            facilities: Array<{
              id: string;
              slug: string;
              facility_name: string;
              facility_type: string;
              address: {
                full: string;
                street: string;
                city: string;
                state: string;
                zip_code: string;
              };
              coordinates: { latitude: number; longitude: number };
              phone_number: string;
              google_data: {
                rating?: string;
                reviews?: string;
                website?: string;
              };
              has_cms_data: boolean;
              cms_ccn?: string;
              similarity_score: number;
              distance_miles: number;
              match_type: "exact" | "strong" | "fuzzy" | "partial";
            }>;
          };
        };
      };
    };
  }
>;

// ===============================
// Helper Types for Table Access
// ===============================

export type EnrichedTables<T extends keyof Database["enriched"]["Tables"]> =
  Database["enriched"]["Tables"][T]["Row"];

export type EnrichedFacility = EnrichedTables<"facilities">;

// ===============================
// Type-safe RPC Client
// ===============================

export type EnrichedFunctions = Database["enriched"]["Functions"];

// Helper type to extract function parameter types
export type FunctionArgs<T extends keyof EnrichedFunctions> =
  EnrichedFunctions[T]["Args"];

// Helper type to extract function return types
export type FunctionReturns<T extends keyof EnrichedFunctions> =
  EnrichedFunctions[T]["Returns"];
