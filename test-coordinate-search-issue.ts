#!/usr/bin/env tsx
/**
 * Specific test script for the coordinate search issue in search_by_name function
 * 
 * This test demonstrates the exact problem where:
 * - search_by_name with coordinates returns 0 results 
 * - search_by_location with same coordinates finds facilities
 * - search_by_name with "New York, NY" finds the same facility
 * 
 * Run with: npx tsx test-coordinate-search-issue.ts
 */

import { createClient } from "@supabase/supabase-js";
import type { Database } from "./lib/ai/supabase/database.types";

// Load environment variables
import dotenv from "dotenv";
dotenv.config({ path: ".env" });

async function testCoordinateSearchIssue() {
  console.log("🔍 Testing Coordinate Search Issue");
  console.log("=" .repeat(60));

  // Create Supabase client
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error("❌ Missing Supabase environment variables");
    process.exit(1);
  }

  const supabase = createClient<Database>(supabaseUrl, supabaseKey);
  console.log("✅ Supabase client created\n");

  // Test case data
  const facilityName = "Atria Kew Gardens";
  const queensCoordinates = "40.75134367,-73.7087868"; // Queens center from failed search
  const atriaCoordinates = "40.7042435,-73.8345856";   // Actual Atria location

  console.log("📋 Test Case Details:");
  console.log(`   Facility: ${facilityName}`);
  console.log(`   Queens Center: ${queensCoordinates}`);
  console.log(`   Atria Location: ${atriaCoordinates}`);
  console.log(`   Expected: Should find Atria ~8.76 miles from Queens center\n`);

  // ========================================================================
  // Test 1: BROKEN - search_by_name with coordinates (Queens center)
  // ========================================================================
  console.log("🚨 Test 1: search_by_name with Queens coordinates (BROKEN)");
  console.log("-".repeat(60));

  try {
    const { data: brokenResult, error: brokenError } = await supabase
      .schema("enriched")
      .rpc("search_by_name", {
        p_params: {
          facility_name: facilityName,
          location: {
            type: "coordinates",
            value: queensCoordinates
          },
          limit: 10,
          min_similarity: 0.3,
          include_nearby: true
        }
      });

    if (brokenError) {
      console.error("❌ Error:", brokenError);
    } else {
      console.log("📊 Results:");
      console.log(`   Found: ${(brokenResult as any)?.facilities?.length || 0} facilities`);
      console.log(`   Total matches: ${(brokenResult as any)?.metadata?.total_matches || 0}`);
      console.log(`   Center found: ${(brokenResult as any)?.metadata?.location?.center_found || false}`);
      
      if ((brokenResult as any)?.facilities?.length > 0) {
        console.log("✅ UNEXPECTED: Found facilities! The issue might be fixed.");
        const first = (brokenResult as any).facilities[0];
        console.log(`   First result: ${first.facility_name} (${first.distance_miles} miles)`);
      } else {
        console.log("❌ EXPECTED: No facilities found (this is the bug)");
      }
    }
  } catch (error) {
    console.error("💥 Exception:", error);
  }

  console.log();

  // ========================================================================
  // Test 2: WORKING - search_by_location with same coordinates
  // ========================================================================
  console.log("✅ Test 2: search_by_location with Queens coordinates (WORKING)");
  console.log("-".repeat(60));

  try {
    const { data: workingResult, error: workingError } = await supabase
      .schema("enriched")
      .rpc("search_by_location", {
        params: {
          location: {
            type: "coordinates",
            value: queensCoordinates
          },
          radius_miles: 15,
          limit: 10
        }
      });

    if (workingError) {
      console.error("❌ Error:", workingError);
    } else {
      const facilities = (workingResult as any)?.facilities || [];
      console.log("📊 Results:");
      console.log(`   Found: ${facilities.length} facilities`);
      console.log(`   Total results: ${(workingResult as any)?.metadata?.total_results || 0}`);
      
      // Look for Atria Kew Gardens specifically
      const atriaFound = facilities.find((f: any) => 
        f.facility_name.toLowerCase().includes("atria") && 
        f.facility_name.toLowerCase().includes("kew")
      );
      
      if (atriaFound) {
        console.log(`✅ FOUND: ${atriaFound.facility_name}`);
        console.log(`   Distance: ${atriaFound.distance_miles} miles`);
        console.log(`   Address: ${atriaFound.address.city}, ${atriaFound.address.state}`);
        console.log(`   Rating: ${atriaFound.google_data?.rating || 'N/A'} stars`);
      } else {
        console.log("❌ Atria Kew Gardens not found in results");
      }
      
      // Show first few results
      console.log("\n📋 First 3 facilities:");
      facilities.slice(0, 3).forEach((f: any, i: number) => {
        console.log(`   ${i + 1}. ${f.facility_name} (${f.distance_miles} mi) - ${f.address.city}`);
      });
    }
  } catch (error) {
    console.error("💥 Exception:", error);
  }

  console.log();

  // ========================================================================
  // Test 3: WORKING - search_by_name with "New York, NY"
  // ========================================================================
  console.log("✅ Test 3: search_by_name with 'New York, NY' (WORKING)");
  console.log("-".repeat(60));

  try {
    const { data: nycResult, error: nycError } = await supabase
      .schema("enriched")
      .rpc("search_by_name", {
        p_params: {
          facility_name: facilityName,
          location: {
            type: "city",
            value: "New York",
            state: "NY"
          },
          limit: 10,
          min_similarity: 0.3,
          include_nearby: true
        }
      });

    if (nycError) {
      console.error("❌ Error:", nycError);
    } else {
      console.log("📊 Results:");
      console.log(`   Found: ${(nycResult as any)?.facilities?.length || 0} facilities`);
      console.log(`   Total matches: ${(nycResult as any)?.metadata?.total_matches || 0}`);
      
      if ((nycResult as any)?.facilities?.length > 0) {
        const first = (nycResult as any).facilities[0];
        console.log(`✅ FOUND: ${first.facility_name}`);
        console.log(`   Match type: ${first.match_type}`);
        console.log(`   Similarity: ${first.similarity_score}`);
        console.log(`   Distance: ${first.distance_miles} miles from NYC center`);
        console.log(`   Address: ${first.address.city}, ${first.address.state}`);
      } else {
        console.log("❌ No facilities found");
      }
    }
  } catch (error) {
    console.error("💥 Exception:", error);
  }

  console.log();

  // ========================================================================
  // Test 4: BROKEN - search_by_name with Atria's exact coordinates  
  // ========================================================================
  console.log("🚨 Test 4: search_by_name with Atria's exact coordinates (BROKEN)");
  console.log("-".repeat(60));

  try {
    const { data: exactResult, error: exactError } = await supabase
      .schema("enriched")
      .rpc("search_by_name", {
        p_params: {
          facility_name: facilityName,
          location: {
            type: "coordinates",
            value: atriaCoordinates
          },
          limit: 10,
          min_similarity: 0.3,
          include_nearby: true
        }
      });

    if (exactError) {
      console.error("❌ Error:", exactError);
    } else {
      console.log("📊 Results:");
      console.log(`   Found: ${(exactResult as any)?.facilities?.length || 0} facilities`);
      console.log(`   Total matches: ${(exactResult as any)?.metadata?.total_matches || 0}`);
      
      if ((exactResult as any)?.facilities?.length > 0) {
        console.log("✅ UNEXPECTED: Found facilities! The coordinate issue might be fixed.");
        const first = (exactResult as any).facilities[0];
        console.log(`   First result: ${first.facility_name} (${first.distance_miles} miles)`);
      } else {
        console.log("❌ EXPECTED: No facilities found (this confirms the coordinate bug)");
        console.log("   Note: This should find Atria at distance 0.0 miles");
      }
    }
  } catch (error) {
    console.error("💥 Exception:", error);
  }

  console.log();

  // ========================================================================
  // Test 5: Verify the fallback system simulation
  // ========================================================================
  console.log("🔄 Test 5: Simulating Complete Fallback System");
  console.log("-".repeat(60));

  console.log("Step 1: Search 'Queens, NY' (should fail)...");
  try {
    const { data: queensResult, error: queensError } = await supabase
      .schema("enriched")
      .rpc("search_by_name", {
        p_params: {
          facility_name: facilityName,
          location: {
            type: "city",
            value: "Queens",
            state: "NY"
          },
          limit: 5,
          min_similarity: 0.3,
          include_nearby: false
        }
      });

    if (queensError) {
      console.error("❌ Error:", queensError);
    } else {
      const facilitiesFound = (queensResult as any)?.facilities?.length || 0;
      console.log(`   Result: ${facilitiesFound} facilities found`);
      
      if (facilitiesFound === 0) {
        console.log("✅ Expected: Queens search failed, extracting coordinates...");
        const centerLat = (queensResult as any)?.metadata?.location?.center_lat;
        const centerLng = (queensResult as any)?.metadata?.location?.center_lng;
        console.log(`   Extracted coordinates: ${centerLat}, ${centerLng}`);
        
        if (centerLat && centerLng) {
          console.log("\nStep 2: Fallback with coordinates (will fail due to bug)...");
          console.log(`   This is where the bug occurs - see Test 1 results above`);
          console.log("   After fixing the bug, this should find Atria Kew Gardens");
        } else {
          console.log("❌ No coordinates extracted from failed search");
        }
      } else {
        console.log("❌ Unexpected: Queens search succeeded");
      }
    }
  } catch (error) {
    console.error("💥 Exception:", error);
  }

  // ========================================================================
  // Summary
  // ========================================================================
  console.log(`\n${"=".repeat(60)}`);
  console.log("📋 SUMMARY");
  console.log("=".repeat(60));
  console.log("❌ search_by_name + coordinates = BROKEN (Tests 1, 4)");
  console.log("✅ search_by_location + coordinates = WORKING (Test 2)");
  console.log("✅ search_by_name + city = WORKING (Test 3)");
  console.log("\n🎯 TO FIX:");
  console.log("   Update the search_by_name PostgreSQL function to handle coordinate parsing");
  console.log("   Use the same coordinate logic as search_by_location");
  console.log("\n🧪 VERIFICATION:");
  console.log("   After fixing, re-run this test script");
  console.log("   Tests 1 and 4 should find Atria Kew Gardens");
  console.log("   The fallback system in facilityLookup.ts will then work correctly");
}

// Run the test
testCoordinateSearchIssue().catch((error) => {
  console.error("💥 Test failed:", error);
  process.exit(1);
});