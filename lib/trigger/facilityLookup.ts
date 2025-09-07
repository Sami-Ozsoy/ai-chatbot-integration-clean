import { task } from "@trigger.dev/sdk/v3";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../ai/supabase/database.types";

// TODO: Not sure why we have our own name similarity function. I think the search functions use postgres similarity functions.
// Give claude context on the function implementation so we can reconsider this. Also would be nice to use the FacilitySearchResult type.

// Create typed Supabase client for enriched schema operations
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

// Types for our enriched schema RPC functions
interface LocationInput {
  type: "zip" | "city";
  value: string;
  state?: string;
}

interface FacilitySearchResult {
  id: string;
  slug: string;
  facility_name: string;
  facility_type: string;
  address: {
    city: string;
    state: string;
    street: string;
    zip_code: string;
    full: string;
  };
  coordinates: {
    latitude: number;
    longitude: number;
  };
  google_data?: {
    rating: string;
    reviews: string;
    website?: string;
  };
  cms_ccn?: string;
  has_cms_data: boolean;
  distance_miles: number;
  similarity_score: number;
  match_type: "exact" | "strong" | "fuzzy" | "partial";
}

// Main facility lookup task using enriched schema
export const facilityLookup = task({
  id: "facility-lookup",
  run: async (payload: {
    facilityNames: string[];
    location: LocationInput;
    careType?:
      | "assisted_living"
      | "skilled_nursing"
      | "memory_care"
      | "independent_living";
    maxPrice?: number;
    limit?: number;
  }) => {
    const supabase = createSupabaseClient();
    const results = {
      searchedFacilities: [] as any[],
      areaOverview: null as any,
      comparisonMatrix: null as any,
      metadata: {
        totalSearched: payload.facilityNames.length,
        totalFound: 0,
        searchLocation: payload.location,
        timestamp: new Date().toISOString(),
      },
    };

    try {
      console.log("🚀 Starting enriched facility lookup");
      console.log("📍 Location:", payload.location);
      console.log("🏥 Facilities to search:", payload.facilityNames);

      // Step 1: Get area overview for market context
      console.log("📊 Fetching area overview...");
      const { data: areaOverview, error: areaError } = await supabase
        .schema("enriched")
        .rpc("search_area_overview", {
          location_type: payload.location.type,
          location_value: payload.location.value,
          state: payload.location.state || undefined,
          radius_miles: 10,
        });

      if (!areaError && areaOverview) {
        results.areaOverview = areaOverview;
        console.log(
          `✅ Area overview: ${
            (areaOverview as any).summary?.total_facilities || 0
          } facilities in area`
        );
      } else {
        console.warn("⚠️ Could not fetch area overview:", areaError?.message);
      }

      // Step 2: Search for each facility by name
      for (const facilityName of payload.facilityNames) {
        console.log(`\n🔍 Searching for: "${facilityName}"`);

        // Check if facility name looks like a slug (optional optimization)
        if (facilityName.match(/^[\w-]+-\d+$/)) {
          console.log(
            `🏷️ "${facilityName}" looks like a facility slug, trying direct lookup`
          );
          try {
            const { data: slugDetails, error: slugError } = await supabase
              .schema("enriched")
              .rpc("get_facility_details", {
                p_slug: facilityName,
              });

            if (!slugError && slugDetails) {
              console.log(
                `✅ Found facility by slug: ${
                  (slugDetails as any).basic_info?.facility_name
                }`
              );
              results.searchedFacilities.push({
                searched_name: facilityName,
                found: true,
                facility: slugDetails,
                match_confidence: 1.0, // Perfect match since it's a direct slug lookup
                match_type: "exact",
                distance_miles: null, // Distance not available for slug lookup
                found_via_slug: true,
              });
              results.metadata.totalFound++;
              continue; // Skip name-based search for this facility
            }
          } catch (slugError) {
            console.log(
              `⚠️ Slug lookup failed for "${facilityName}", falling back to name search`
            );
          }
        }

        try {
          // Use search_by_name RPC function
          const searchParams = {
            facility_name: facilityName,
            location: {
              type: payload.location.type,
              value: payload.location.value,
              state: payload.location.state || undefined,
            },
            limit: payload.limit || 5,
            min_similarity: 0.3,
            include_nearby: false,
          };

          console.log("📤 Search params:", JSON.stringify(searchParams));

          const { data: searchResult, error: searchError } = await supabase
            .schema("enriched")
            .rpc("search_by_name", {
              p_params: searchParams,
            });

          if (searchError) {
            console.error(
              `❌ Search error for "${facilityName}":`,
              searchError
            );
            results.searchedFacilities.push({
              searched_name: facilityName,
              found: false,
              error: searchError.message,
              facilities: [],
            });
            continue;
          }

          const searchData = searchResult as any;
          if (searchData?.facilities && searchData.facilities.length > 0) {
            console.log(
              `✅ Found ${searchData.facilities.length} matches for "${facilityName}"`
            );

            // Get detailed data for the top match
            const topMatch = searchData.facilities[0];
            console.log(
              `📋 Top match: ${topMatch.facility_name} (${topMatch.similarity_score} similarity)`
            );

            // Fetch complete facility details
            const { data: facilityDetails, error: detailsError } =
              await supabase.schema("enriched").rpc("get_facility_details", {
                p_slug: topMatch.slug,
              });

            if (!detailsError && facilityDetails) {
              // Debug: Log CMS data availability
              const details = facilityDetails as any;
              console.log(`📊 Facility details for ${topMatch.slug}:`);
              console.log(`  - Has CMS data: ${!!details.cms_data}`);
              if (details.cms_data) {
                console.log(
                  `  - CMS Overall Rating: ${details.cms_data.overview?.ratings?.overall}`
                );
                console.log(
                  `  - Staffing data: ${!!details.cms_data.overview?.staffing}`
                );
                console.log(
                  `  - Inspection data: ${!!details.cms_data.inspections}`
                );
              }

              results.searchedFacilities.push({
                searched_name: facilityName,
                found: true,
                facility: facilityDetails,
                match_confidence: topMatch.similarity_score,
                match_type: topMatch.match_type,
                distance_miles: topMatch.distance_miles,
                all_matches: searchData.facilities, // Include all matches for reference
              });
              results.metadata.totalFound++;
            } else {
              console.warn(
                `⚠️ Could not fetch details for ${topMatch.slug}:`,
                detailsError?.message
              );
              results.searchedFacilities.push({
                searched_name: facilityName,
                found: true,
                facility: topMatch, // Use search result if details fail
                match_confidence: topMatch.similarity_score,
                match_type: topMatch.match_type,
                all_matches: searchData.facilities,
              });
              results.metadata.totalFound++;
            }
          } else {
            console.log(`❌ No facilities found for "${facilityName}"`);

            // Smart geographic fallback: try coordinate-based search if we have location center
            const centerLat = searchData?.metadata?.location?.center_lat;
            const centerLng = searchData?.metadata?.location?.center_lng;

            if (centerLat && centerLng) {
              console.log(
                `🔄 Trying expanded search with coordinates: ${centerLat}, ${centerLng}`
              );

              const expandedParams = {
                facility_name: facilityName,
                location: {
                  type: "coordinates" as const,
                  value: `${centerLat},${centerLng}`,
                },
                limit: 10,
                min_similarity: 0.3,
                include_nearby: true, // Allow broader geographic matching
              };

              try {
                const { data: expandedResult, error: expandedError } =
                  await supabase.schema("enriched").rpc("search_by_name", {
                    p_params: expandedParams,
                  });

                if (
                  !expandedError &&
                  (expandedResult as any)?.facilities?.length > 0
                ) {
                  console.log(
                    `✅ Expanded search found ${
                      (expandedResult as any).facilities.length
                    } matches for "${facilityName}"`
                  );

                  // Get detailed data for the top match from expanded search
                  const topMatch = (expandedResult as any).facilities[0];
                  console.log(
                    `📋 Expanded top match: ${topMatch.facility_name} (${topMatch.similarity_score} similarity, ${topMatch.distance_miles} miles)`
                  );

                  // Fetch complete facility details
                  const { data: facilityDetails, error: detailsError } =
                    await supabase
                      .schema("enriched")
                      .rpc("get_facility_details", {
                        p_slug: topMatch.slug,
                      });

                  if (!detailsError && facilityDetails) {
                    results.searchedFacilities.push({
                      searched_name: facilityName,
                      found: true,
                      facility: facilityDetails,
                      match_confidence: topMatch.similarity_score,
                      match_type: topMatch.match_type,
                      distance_miles: topMatch.distance_miles,
                      all_matches: (expandedResult as any).facilities,
                      found_via_fallback: true, // Flag to indicate this was found via fallback
                    });
                    results.metadata.totalFound++;
                  } else {
                    results.searchedFacilities.push({
                      searched_name: facilityName,
                      found: true,
                      facility: topMatch,
                      match_confidence: topMatch.similarity_score,
                      match_type: topMatch.match_type,
                      distance_miles: topMatch.distance_miles,
                      all_matches: (expandedResult as any).facilities,
                      found_via_fallback: true,
                    });
                    results.metadata.totalFound++;
                  }
                } else {
                  console.log(
                    `❌ Expanded search also found no results for "${facilityName}"`
                  );

                  // Final fallback: Progressive radius expansion using search_by_location
                  console.log(
                    `🔄 Attempting progressive radius search for "${facilityName}"`
                  );
                  let foundViaRadiusSearch = false;

                  const radiusSearches = [25, 50, 75, 100]; // Reasonable expansion - stop at 100 miles

                  for (const radius of radiusSearches) {
                    console.log(
                      `🌎 Trying ${radius}-mile radius search for "${facilityName}"`
                    );

                    const locationSearchParams = {
                      location: {
                        type: "coordinates" as const,
                        value: `${centerLat},${centerLng}`,
                      },
                      radius_miles: radius,
                      filters: {
                        // Note: search_by_location doesn't have facility_name_contains
                        // We'll filter results manually by name similarity
                      },
                      limit: 50, // Get more results to filter through
                      sort_by: "distance",
                    };

                    try {
                      const { data: radiusResult, error: radiusError } =
                        await supabase
                          .schema("enriched")
                          .rpc("search_by_location", {
                            params: locationSearchParams,
                          });

                      if (
                        !radiusError &&
                        (radiusResult as any)?.facilities?.length > 0
                      ) {
                        const allFacilities = (radiusResult as any).facilities;
                        console.log(
                          `🔍 ${radius}-mile search found ${allFacilities.length} facilities to filter`
                        );

                        // Filter results by name similarity manually
                        const nameMatches = allFacilities.filter(
                          (facility: any) => {
                            const similarity = calculateNameSimilarity(
                              facilityName,
                              facility.facility_name
                            );
                            return similarity >= 0.25; // Lower threshold for distant searches
                          }
                        );

                        if (nameMatches.length > 0) {
                          // Sort by similarity score (we need to calculate it)
                          const topMatch = nameMatches.reduce(
                            (best: any, current: any) => {
                              const bestSim = calculateNameSimilarity(
                                facilityName,
                                best.facility_name
                              );
                              const currentSim = calculateNameSimilarity(
                                facilityName,
                                current.facility_name
                              );
                              return currentSim > bestSim ? current : best;
                            }
                          );

                          const similarityScore = calculateNameSimilarity(
                            facilityName,
                            topMatch.facility_name
                          );
                          console.log(
                            `✅ ${radius}-mile search found match: ${
                              topMatch.facility_name
                            } (${similarityScore.toFixed(2)} similarity, ${
                              topMatch.distance_miles
                            } miles)`
                          );

                          // Fetch complete facility details
                          const { data: facilityDetails, error: detailsError } =
                            await supabase
                              .schema("enriched")
                              .rpc("get_facility_details", {
                                p_slug: topMatch.slug,
                              });

                          if (!detailsError && facilityDetails) {
                            results.searchedFacilities.push({
                              searched_name: facilityName,
                              found: true,
                              facility: facilityDetails,
                              match_confidence: similarityScore,
                              match_type:
                                similarityScore > 0.7
                                  ? "strong"
                                  : similarityScore > 0.4
                                  ? "fuzzy"
                                  : "partial",
                              distance_miles: topMatch.distance_miles,
                              all_matches: nameMatches,
                              found_via_radius_search: true,
                              search_radius_miles: radius,
                            });
                            results.metadata.totalFound++;
                            foundViaRadiusSearch = true;
                            break;
                          } else {
                            results.searchedFacilities.push({
                              searched_name: facilityName,
                              found: true,
                              facility: topMatch,
                              match_confidence: similarityScore,
                              match_type:
                                similarityScore > 0.7
                                  ? "strong"
                                  : similarityScore > 0.4
                                  ? "fuzzy"
                                  : "partial",
                              distance_miles: topMatch.distance_miles,
                              all_matches: nameMatches,
                              found_via_radius_search: true,
                              search_radius_miles: radius,
                            });
                            results.metadata.totalFound++;
                            foundViaRadiusSearch = true;
                            break;
                          }
                        } else {
                          console.log(
                            `❌ ${radius}-mile search found no name matches for "${facilityName}"`
                          );
                        }
                      } else {
                        console.log(
                          `❌ ${radius}-mile search found no facilities for "${facilityName}"`
                        );
                      }
                    } catch (radiusError) {
                      console.error(
                        `💥 Error in ${radius}-mile search for "${facilityName}":`,
                        radiusError
                      );
                    }
                  }

                  // If still not found after all attempts
                  if (!foundViaRadiusSearch) {
                    console.log(
                      `❌ All search attempts exhausted for "${facilityName}" (searched up to 100 miles)`
                    );
                    results.searchedFacilities.push({
                      searched_name: facilityName,
                      found: false,
                      facilities: [],
                      reason:
                        "No matches found within 100 miles of search location",
                      suggestion:
                        "This facility may be too far from your search area for meaningful comparison",
                      max_radius_searched: 100,
                      search_attempts: [
                        "initial",
                        "expanded",
                        "radius-25mi",
                        "radius-50mi",
                        "radius-75mi",
                        "radius-100mi",
                      ],
                    });
                  }
                }
              } catch (expandedError) {
                console.error(
                  `💥 Error in expanded search for "${facilityName}":`,
                  expandedError
                );
                results.searchedFacilities.push({
                  searched_name: facilityName,
                  found: false,
                  facilities: [],
                  error: "Failed expanded search",
                });
              }
            } else {
              console.log(
                `⚠️ No center coordinates available for expanded search of "${facilityName}"`
              );

              // Try state-level search as final fallback even without coordinates
              console.log(
                `🔄 Attempting state-level search for "${facilityName}"`
              );

              // No coordinates available - skip radius search and provide clear message
              console.log(
                `❌ Cannot perform radius search for "${facilityName}" - no coordinates available`
              );
              results.searchedFacilities.push({
                searched_name: facilityName,
                found: false,
                facilities: [],
                reason: "No coordinates available for expanded search",
                suggestion:
                  "Try providing the city and state where this facility is located",
                search_attempts: ["initial"],
              });
            }
          }
        } catch (error) {
          console.error(`💥 Exception searching for "${facilityName}":`, error);
          results.searchedFacilities.push({
            searched_name: facilityName,
            found: false,
            error: error instanceof Error ? error.message : "Unknown error",
            facilities: [],
          });
        }
      }

      // Step 3: Generate comparison matrix if we found multiple facilities
      const foundFacilities = results.searchedFacilities.filter(
        (r) => r.found && r.facility
      );
      if (foundFacilities.length >= 2) {
        console.log("\n📊 Generating facility comparison matrix...");

        const slugs = foundFacilities
          .map((f) => f.facility.basic_info?.slug || f.facility.slug)
          .filter(Boolean);

        if (slugs.length >= 2) {
          const { data: comparison, error: compError } = await supabase
            .schema("enriched")
            .rpc("compare_facilities", {
              facility_slugs: slugs,
            });

          if (!compError && comparison) {
            // Clean up the comparison matrix - remove bloated amenities/features arrays
            const cleanComparison = comparison as any;
            results.comparisonMatrix = {
              facilities: cleanComparison.facilities,
              ratings: cleanComparison.ratings,
              pricing: cleanComparison.pricing,
              // Explicitly NOT including: features, services, amenities (150+ lines of true/false)
            };
            console.log("✅ Comparison matrix generated successfully");
          } else {
            console.warn(
              "⚠️ Could not generate comparison:",
              compError?.message
            );
          }
        }
      }

      // Summary logging
      console.log("\n📈 Facility Lookup Summary:");
      console.log(`- Searched: ${results.metadata.totalSearched} facilities`);
      console.log(`- Found: ${results.metadata.totalFound} facilities`);
      console.log(
        `- Area: ${
          results.areaOverview?.summary?.total_facilities || "Unknown"
        } total facilities`
      );
      if (results.comparisonMatrix) {
        console.log("- Comparison matrix: ✅ Generated");
      }

      return {
        success: true,
        ...results,
      };
    } catch (error) {
      console.error("💥 Fatal error in facility lookup:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        ...results,
      };
    }
  },
});

// Helper function to calculate name similarity using basic string matching
const calculateNameSimilarity = (
  searchName: string,
  facilityName: string
): number => {
  const search = searchName.toLowerCase().trim();
  const facility = facilityName.toLowerCase().trim();

  // Exact match
  if (search === facility) return 1.0;

  // Check if search is contained in facility name
  if (facility.includes(search)) return 0.8;

  // Check if facility name is contained in search
  if (search.includes(facility)) return 0.7;

  // Calculate Jaccard similarity of words
  const searchWords = new Set(search.split(/\s+/));
  const facilityWords = new Set(facility.split(/\s+/));

  const intersection = new Set(
    [...searchWords].filter((x) => facilityWords.has(x))
  );
  const union = new Set([...searchWords, ...facilityWords]);

  return intersection.size / union.size;
};

// Helper task to get area overview only
export const getAreaOverview = task({
  id: "get-area-overview",
  run: async (payload: { location: LocationInput; radius?: number }) => {
    const supabase = createSupabaseClient();

    try {
      const { data, error } = await supabase
        .schema("enriched")
        .rpc("search_area_overview", {
          location_type: payload.location.type,
          location_value: payload.location.value,
          state: payload.location.state || undefined,
          radius_miles: payload.radius || 10,
        });

      if (error) throw error;

      return {
        success: true,
        data,
      };
    } catch (error) {
      console.error("Error fetching area overview:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  },
});

// Helper task to compare facilities
export const compareFacilities = task({
  id: "compare-facilities",
  run: async (payload: { facility_slugs: string[] }) => {
    const supabase = createSupabaseClient();

    try {
      const { data, error } = await supabase
        .schema("enriched")
        .rpc("compare_facilities", {
          facility_slugs: payload.facility_slugs,
        });

      if (error) throw error;

      return {
        success: true,
        data,
      };
    } catch (error) {
      console.error("Error comparing facilities:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  },
});

// Helper task to get single facility details
export const getFacilityDetails = task({
  id: "get-facility-details",
  run: async (payload: { slug: string }) => {
    const supabase = createSupabaseClient();

    try {
      const { data, error } = await supabase
        .schema("enriched")
        .rpc("get_facility_details", {
          p_slug: payload.slug,
        });

      if (error) throw error;

      return {
        success: true,
        data,
      };
    } catch (error) {
      console.error("Error fetching facility details:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  },
});
