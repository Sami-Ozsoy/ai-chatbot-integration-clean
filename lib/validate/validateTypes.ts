import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../ai/supabase/database.types";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Create typed Supabase client for testing
const createSupabaseClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL environment variable is required"
    );
  }

  if (!supabaseServiceKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable is required"
    );
  }

  return createClient<Database>(supabaseUrl, supabaseServiceKey);
};

// ==========================================
// ZOD SCHEMAS FOR ACTUAL DATABASE RESPONSES
// ==========================================

// Google Data Schema
const GooglePlacesDataSchema = z.object({
  place_id: z.string(),
  business_name: z.string(),
  rating: z.number(),
  review_count: z.number(),
  website_url: z.string().optional(),
  formatted_address: z.string(),
  opening_hours: z
    .object({
      periods: z
        .array(
          z.object({
            open: z
              .object({
                day: z.number().optional(),
                time: z.string().optional(),
              })
              .optional(),
            close: z
              .object({
                day: z.number().optional(),
                time: z.string().optional(),
              })
              .optional(),
          })
        )
        .optional(),
      weekdayDescriptions: z.array(z.string()).optional(),
    })
    .optional(),
  accessibility: z
    .object({
      wheelchairAccessibleEntrance: z.boolean().optional(),
      wheelchairAccessibleParking: z.boolean().optional(),
      wheelchairAccessibleRestroom: z.boolean().optional(),
      wheelchairAccessibleSeating: z.boolean().optional(),
    })
    .optional(),
});

// CMS Data Schema (Corrected based on actual response)
const CMSDataSchema = z.object({
  ccn: z.string(),
  match_confidence: z.string(),
  overview: z.object({
    ccn: z.string(),
    address: z.object({
      zip: z.string(),
      city: z.string(),
      phone: z.string(),
      state: z.string(),
      county: z.string(),
      street: z.string(),
    }),
    ratings: z.object({
      overall: z.number(),
      staffing: z.number(),
      quality_measures: z.number(),
      health_inspection: z.number(),
      long_stay_quality: z.number(), // Missing in current types
      short_stay_quality: z.number(), // Missing in current types
    }),
    location: z.object({
      latitude: z.number(),
      longitude: z.number(),
    }),
    staffing: z.object({
      administrators_left: z.number(),
      rn_turnover_percent: z.number(),
      rn_hours_per_resident_day: z.number(),
      lpn_hours_per_resident_day: z.number(),
      aide_hours_per_resident_day: z.number(),
      total_nursing_turnover_percent: z.number(),
      weekend_rn_hours_per_resident_day: z.number(),
      total_nurse_hours_per_resident_day: z.number(),
      weekend_total_hours_per_resident_day: z.number(),
      physical_therapist_hours_per_resident_day: z.number(),
    }),
    ownership: z.object({
      type: z.string(),
      affiliated_entity: z.string(),
      legal_business_name: z.string(),
      changed_last_12_months: z.boolean(),
    }),
    inspections: z.object({
      third_inspection: z.object({
        date: z.string(),
        deficiency_score: z.number(),
        total_deficiencies: z.number(),
      }),
      previous_inspection: z.object({
        date: z.string(),
        deficiency_score: z.number(),
        total_deficiencies: z.number(),
      }),
      most_recent_health_inspection: z.object({
        date: z.string(),
        deficiency_score: z.number(),
        total_deficiencies: z.number(),
      }),
    }),
    facility_info: z.object({
      councils: z.string(),
      abuse_icon: z.boolean(),
      in_hospital: z.boolean(),
      provider_type: z.string(),
      certified_beds: z.number(),
      sprinkler_system: z.string(),
      special_focus_status: z.string().nullable(),
      average_residents_per_day: z.number(),
      continuing_care_community: z.boolean(),
    }),
    facility_name: z.string(),
    processing_date: z.string(),
    complaints_penalties: z.object({
      fines_count: z.number(),
      payment_denials: z.number(),
      fines_total_dollars: z.number(),
      substantiated_complaints: z.number(),
      facility_reported_incidents: z.number(),
      infection_control_citations: z.number(),
    }),
  }),
  quality_measures: z.object({
    covid_vaccination: z.object({
      data_updated: z.string(),
      staff_up_to_date_percent: z.number(),
      residents_up_to_date_percent: z.number(),
    }),
    long_stay_measures: z.record(
      z.object({
        value: z.number(),
        category: z.string(),
        footnote: z.string().nullable(),
        q1_score: z.number().nullable(),
        q2_score: z.number().nullable(),
        q3_score: z.number().nullable(),
        q4_score: z.number().nullable(),
        description: z.string(),
        measure_code: z.string(),
        resident_type: z.string(),
        used_in_rating: z.boolean(),
      })
    ),
    short_stay_measures: z.record(
      z.object({
        value: z.number(),
        category: z.string(),
        footnote: z.string().nullable(),
        description: z.string(),
        measure_code: z.string(),
        expected_score: z.number(),
        observed_score: z.number(),
      })
    ),
    snf_quality_reporting: z.record(z.any()),
  }),
});

// Location Center Response Schema (Corrected)
const LocationCenterResultSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  location_type: z.enum(["zip", "city", "coordinates"]),
  facility_count: z.number().optional(),
  zip_code: z.string().optional(),
  city: z.string().optional(), // Missing in current types
  state: z.string().optional(), // Missing in current types
});

// Facility Details Schema (Corrected)
const FacilityDetailResultSchema = z.object({
  basic_info: z.object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    type: z.string(),
    operational_status: z.string(),
  }),
  location: z.object({
    address_full: z.string(),
    street: z.string(),
    city: z.string(),
    state: z.string(),
    state_long: z.string().optional(),
    zip: z.string(),
    coordinates: z.object({ lat: z.number(), lng: z.number() }),
    location_source: z.string(),
  }),
  contact: z.object({
    phone: z.string(),
    website: z.string().optional(),
  }),
  ratings: z.object({
    google_rating: z.number().nullable().optional(),
    google_reviews: z.number().nullable().optional(),
    original_rating: z.number().nullable().optional(),
    original_reviews: z.number().nullable().optional(),
    cms_rating: z.number().nullable().optional(),
  }),
  pricing: z.object({
    min: z.number().nullable(),
    max: z.number().nullable(),
    formatted: z.string(),
  }),
  services: z.object({
    types_of_care: z.array(z.string()).nullable().default([]),
    care_services: z.array(z.string()).nullable().default([]),
    amenities: z.array(z.string()).nullable().default([]),
    dining: z.array(z.string()).nullable().default([]),
    activities: z.array(z.string()).nullable().default([]),
    pet_policy: z.array(z.string()).nullable(),
    key_features: z.array(z.string()).nullable().default([]),
  }),
  descriptions: z.object({
    short: z.string().nullable().optional(),
    long: z.string().nullable().optional(),
    pros: z.array(z.string()).nullable(),
    cons: z.array(z.string()).nullable(),
  }),
  media: z.object({
    images: z
      .array(
        z.object({
          url: z.string(),
          caption: z.string().optional(),
          category: z.string(),
          alt_text: z.string().optional(),
        })
      )
      .nullable()
      .default([]),
  }),
  faqs: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
        category: z.string().optional(),
      })
    )
    .nullable()
    .default([]),
  google_data: GooglePlacesDataSchema,
  google_reviews: z.array(
    z.object({
      author_name: z.string().nullable(),
      rating: z.number(),
      text: z.string(),
      language: z.string(),
      publish_time: z.string(),
      relative_time: z.string(),
    })
  ),
  cms_data: CMSDataSchema.nullable(),
  metadata: z.object({
    created_at: z.string(),
    updated_at: z.string(),
    data_processed_at: z.string(),
    source_slug: z.string(),
  }),
});

// Search Area Overview Schema
const SearchAreaOverviewResultSchema = z.object({
  search_metadata: z.object({
    center_location: z.object({
      lat: z.string(),
      lng: z.string(),
    }),
    radius_searched: z.number(),
    search_type: z.enum(["zip", "city", "coordinates"]),
    search_value: z.string(),
    state: z.string().nullable(),
    facility_count_at_center: z.string(),
  }),
  summary: z.object({
    total_facilities: z.number(),
    avg_google_rating: z.number(),
    has_pricing_info: z.number(),
  }),
  by_type: z.object({
    assisted_living: z.number(),
    skilled_nursing: z.number(),
  }),
  distance_distribution: z.object({
    within_5_miles: z.number(),
    "5_to_10_miles": z.number(),
    beyond_10_miles: z.number(),
  }),
  ratings: z.object({
    "4_to_5_stars": z.number(),
    "3_to_4_stars": z.number(),
    "2_to_3_stars": z.number(),
    "1_to_2_stars": z.number(),
    not_rated: z.number(),
  }),
  price_ranges: z.union([
    z.object({
      under_3000: z.number(),
      "3000_to_5000": z.number(),
      "5000_to_7000": z.number(),
      over_7000: z.number(),
      avg_min_price: z.number(),
      avg_max_price: z.number(),
      with_pricing: z.number(),
    }),
    z.object({ note: z.string() }),
  ]),
  features: z.object({
    memory_care: z.object({ count: z.number(), percentage: z.number() }),
    pet_friendly: z.object({ count: z.number(), percentage: z.number() }),
    cms_rated: z.object({ count: z.number(), percentage: z.number() }),
    wheelchair_accessible: z.object({
      count: z.number(),
      percentage: z.number(),
    }),
  }),
  top_amenities: z.array(z.object({ name: z.string(), count: z.number() })),
  top_services: z.array(z.object({ name: z.string(), count: z.number() })),
});

// Search By Name Schema
const SearchByNameResultSchema = z.object({
  metadata: z.object({
    query: z.string(),
    location: z.object({
      type: z.string(),
      value: z.string(),
      state: z.string().nullable(),
      center_found: z.boolean(),
      center_lat: z.number(),
      center_lng: z.number(),
    }),
    total_matches: z.number(),
    returned: z.number(),
    limit: z.number(),
    min_similarity: z.number(),
    include_nearby: z.boolean(),
  }),
  facilities: z.array(
    z.object({
      id: z.string(),
      slug: z.string(),
      facility_name: z.string(),
      facility_type: z.string(),
      address: z.object({
        full: z.string(),
        street: z.string(),
        city: z.string(),
        state: z.string(),
        zip_code: z.string(),
      }),
      coordinates: z.object({ latitude: z.number(), longitude: z.number() }),
      phone_number: z.string(),
      google_data: z.object({
        rating: z.string().nullable(),
        reviews: z.string().nullable(),
        website: z.string().nullable(),
      }),
      has_cms_data: z.boolean(),
      cms_ccn: z.string().nullable(),
      similarity_score: z.number(),
      distance_miles: z.number(),
      match_type: z.enum(["exact", "strong", "fuzzy", "partial"]),
    })
  ),
});

// Compare Facilities Schema
const CompareFacilitiesResultSchema = z.object({
  facilities: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      type: z.string(),
      location: z.string(),
      phone: z.string(),
    })
  ),
  ratings: z.object({
    google: z.array(
      z.object({
        slug: z.string(),
        rating: z.number(),
        reviews: z.number(),
      })
    ),
    cms: z.array(
      z.object({
        slug: z.string(),
        overall: z.number().optional(),
        health: z.number().optional(),
        staffing: z.number().optional(),
        available: z.boolean().optional(),
      })
    ),
  }),
  pricing: z.array(
    z.object({
      slug: z.string(),
      range: z.string(),
      min: z.number().nullable(),
      max: z.number().nullable(),
    })
  ),
  features: z.array(
    z.object({
      feature: z.string(),
      facilities: z.array(z.boolean()),
    })
  ),
  amenities: z.array(
    z.object({
      amenity: z.string(),
      facilities: z.array(z.boolean()),
    })
  ),
  services: z.array(
    z.object({
      service: z.string(),
      facilities: z.array(z.boolean()),
    })
  ),
});

// ==========================================
// VALIDATION FUNCTIONS
// ==========================================

export class TypeValidationError extends Error {
  constructor(
    public functionName: string,
    public issues: z.ZodIssue[],
    public actualData: any
  ) {
    super(
      `Type validation failed for ${functionName}: ${issues
        .map((i) => i.message)
        .join(", ")}`
    );
  }
}

export async function validateLocationCenter(locationData: {
  type: "zip" | "city";
  value: string;
  state?: string;
}) {
  const supabase = createSupabaseClient();

  try {
    const { data, error } = await supabase
      .schema("enriched")
      .rpc("get_location_center", {
        location_type: locationData.type,
        location_value: locationData.value,
        state: locationData.state || undefined,
      });

    if (error) throw error;

    const result = LocationCenterResultSchema.safeParse(data);
    if (!result.success) {
      throw new TypeValidationError(
        "get_location_center",
        result.error.issues,
        data
      );
    }

    return { success: true, data: result.data };
  } catch (error) {
    if (error instanceof TypeValidationError) throw error;
    return { success: false, error: error as Error };
  }
}

export async function validateAreaOverview(locationData: {
  type: "zip" | "city";
  value: string;
  state?: string;
  radius?: number;
}) {
  const supabase = createSupabaseClient();

  try {
    const { data, error } = await supabase
      .schema("enriched")
      .rpc("search_area_overview", {
        location_type: locationData.type,
        location_value: locationData.value,
        state: locationData.state || undefined,
        radius_miles: locationData.radius || 10,
      });

    if (error) throw error;

    const result = SearchAreaOverviewResultSchema.safeParse(data);
    if (!result.success) {
      throw new TypeValidationError(
        "search_area_overview",
        result.error.issues,
        data
      );
    }

    return { success: true, data: result.data };
  } catch (error) {
    if (error instanceof TypeValidationError) throw error;
    return { success: false, error: error as Error };
  }
}

export async function validateFacilityDetails(slug: string) {
  const supabase = createSupabaseClient();

  try {
    const { data, error } = await supabase
      .schema("enriched")
      .rpc("get_facility_details", {
        p_slug: slug,
      });

    if (error) throw error;

    // Handle null response (facility not found)
    if (!data) {
      return { success: false, error: new Error("Facility not found") };
    }

    const result = FacilityDetailResultSchema.safeParse(data);
    if (!result.success) {
      throw new TypeValidationError(
        "get_facility_details",
        result.error.issues,
        data
      );
    }

    return { success: true, data: result.data };
  } catch (error) {
    if (error instanceof TypeValidationError) throw error;
    return { success: false, error: error as Error };
  }
}

export async function validateSearchByName(searchParams: {
  facility_name: string;
  location: { type: "zip" | "city"; value: string; state?: string };
  limit?: number;
  min_similarity?: number;
  include_nearby?: boolean;
}) {
  const supabase = createSupabaseClient();

  try {
    const { data, error } = await supabase
      .schema("enriched")
      .rpc("search_by_name", {
        p_params: searchParams,
      });

    if (error) throw error;

    const result = SearchByNameResultSchema.safeParse(data);
    if (!result.success) {
      throw new TypeValidationError(
        "search_by_name",
        result.error.issues,
        data
      );
    }

    return { success: true, data: result.data };
  } catch (error) {
    if (error instanceof TypeValidationError) throw error;
    return { success: false, error: error as Error };
  }
}

export async function validateCompareFacilities(slugs: string[]) {
  const supabase = createSupabaseClient();

  try {
    const { data, error } = await supabase
      .schema("enriched")
      .rpc("compare_facilities", {
        facility_slugs: slugs,
      });

    if (error) throw error;

    // Handle null response
    if (!data) {
      return {
        success: false,
        error: new Error("No comparison data returned"),
      };
    }

    const result = CompareFacilitiesResultSchema.safeParse(data);
    if (!result.success) {
      throw new TypeValidationError(
        "compare_facilities",
        result.error.issues,
        data
      );
    }

    return { success: true, data: result.data };
  } catch (error) {
    if (error instanceof TypeValidationError) throw error;
    return { success: false, error: error as Error };
  }
}

// ==========================================
// COMPREHENSIVE VALIDATION RUNNER
// ==========================================

export async function runAllValidations() {
  console.log("🔍 Starting comprehensive type validation...\n");

  const results: Array<{ test: string; success: boolean; error?: string }> = [];

  // Test 1: Location Center
  try {
    console.log("Testing get_location_center...");
    const result = await validateLocationCenter({
      type: "zip",
      value: "10001",
    });
    if (result.success) {
      console.log("✅ get_location_center passed");
      results.push({ test: "get_location_center", success: true });
    } else {
      throw result.error;
    }
  } catch (error) {
    console.log("❌ get_location_center failed:", error);
    results.push({
      test: "get_location_center",
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  // Test 2: Area Overview
  try {
    console.log("Testing search_area_overview...");
    const result = await validateAreaOverview({ type: "zip", value: "10001" });
    if (result.success) {
      console.log("✅ search_area_overview passed");
      results.push({ test: "search_area_overview", success: true });
    } else {
      throw result.error;
    }
  } catch (error) {
    console.log("❌ search_area_overview failed:", error);
    results.push({
      test: "search_area_overview",
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  // Test 3: Find a facility to test with
  try {
    console.log("Testing get_facility_details...");
    // First find a valid slug
    const supabase = createSupabaseClient();
    const { data: slugData } = await supabase
      .schema("enriched")
      .from("facilities")
      .select("slug")
      .limit(1)
      .single();

    if (slugData?.slug) {
      const result = await validateFacilityDetails(slugData.slug);
      if (result.success) {
        console.log("✅ get_facility_details passed");
        results.push({ test: "get_facility_details", success: true });
      } else {
        throw new Error("Validation failed");
      }
    } else {
      throw new Error("No facility found for testing");
    }
  } catch (error) {
    console.log("❌ get_facility_details failed:", error);
    results.push({
      test: "get_facility_details",
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  // Test 4: Search By Name
  try {
    console.log("Testing search_by_name...");
    const result = await validateSearchByName({
      facility_name: "Columbus Manor",
      location: { type: "zip", value: "10001" },
      limit: 2,
      min_similarity: 0.3,
      include_nearby: true,
    });
    if (result.success) {
      console.log("✅ search_by_name passed");
      results.push({ test: "search_by_name", success: true });
    } else {
      throw result.error;
    }
  } catch (error) {
    console.log("❌ search_by_name failed:", error);
    results.push({
      test: "search_by_name",
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  // Test 5: Compare Facilities
  try {
    console.log("Testing compare_facilities...");
    const result = await validateCompareFacilities([
      "columbus-manor-inc-new-york-ny-98120",
      "amsterdam-nursing-home-1992-new-york-ny-65677",
    ]);
    if (result.success) {
      console.log("✅ compare_facilities passed");
      results.push({ test: "compare_facilities", success: true });
    } else {
      throw result.error;
    }
  } catch (error) {
    console.log("❌ compare_facilities failed:", error);
    results.push({
      test: "compare_facilities",
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  // Summary
  console.log("\n📊 Validation Summary:");
  console.log("=".repeat(50));

  const passed = results.filter((r) => r.success).length;
  const total = results.length;

  results.forEach((result) => {
    const status = result.success ? "✅ PASS" : "❌ FAIL";
    console.log(`${status} ${result.test}`);
    if (!result.success && result.error) {
      console.log(`   Error: ${result.error}`);
    }
  });

  console.log(`\n${passed}/${total} tests passed`);

  if (passed === total) {
    console.log("🎉 All type validations passed!");
    return { success: true, results };
  } else {
    console.log("⚠️  Some validations failed. Check the errors above.");
    return { success: false, results };
  }
}

// Export schemas for use in other files
export {
  LocationCenterResultSchema,
  SearchAreaOverviewResultSchema,
  FacilityDetailResultSchema,
  SearchByNameResultSchema,
  CompareFacilitiesResultSchema,
  CMSDataSchema,
  GooglePlacesDataSchema,
};
