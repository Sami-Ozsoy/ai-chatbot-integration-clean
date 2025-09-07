import {
  runAllValidations,
  validateLocationCenter,
  validateAreaOverview,
  validateFacilityDetails,
  validateSearchByName,
  validateCompareFacilities,
  TypeValidationError,
} from "./validateTypes";

// Test configuration
const TEST_CONFIG = {
  // Test locations
  ZIP_CODE: "10001",
  CITY_STATE: { city: "New York", state: "NY" },

  // Known facility slugs for testing
  KNOWN_SLUGS: [
    "columbus-manor-inc-new-york-ny-98120",
    "amsterdam-nursing-home-1992-new-york-ny-65677",
  ],

  // Test search terms
  SEARCH_TERMS: ["Columbus Manor", "Rehabilitation"],
};

async function runIndividualTests() {
  console.log("🧪 Running Individual Type Validation Tests\n");

  const testResults: Array<{
    name: string;
    success: boolean;
    error?: string;
    duration?: number;
  }> = [];

  // Test 1: Location Center with ZIP
  console.log("1. Testing Location Center (ZIP)...");
  try {
    const start = Date.now();
    const result = await validateLocationCenter({
      type: "zip",
      value: TEST_CONFIG.ZIP_CODE,
    });

    if (result.success) {
      console.log(
        `   ✅ ZIP lookup successful - Found: ${result.data.city}, ${result.data.state}`
      );
      console.log(`   📍 Coordinates: ${result.data.lat}, ${result.data.lng}`);
      console.log(
        `   🏥 Facilities in area: ${result.data.facility_count || 0}`
      );
      testResults.push({
        name: "Location Center (ZIP)",
        success: true,
        duration: Date.now() - start,
      });
    } else {
      throw result.error;
    }
  } catch (error) {
    console.log(`   ❌ Failed: ${error}`);
    testResults.push({
      name: "Location Center (ZIP)",
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  // Test 2: Location Center with City
  console.log("\n2. Testing Location Center (City)...");
  try {
    const start = Date.now();
    const result = await validateLocationCenter({
      type: "city",
      value: TEST_CONFIG.CITY_STATE.city,
      state: TEST_CONFIG.CITY_STATE.state,
    });

    if (result.success) {
      console.log(
        `   ✅ City lookup successful - ${result.data.city}, ${result.data.state}`
      );
      testResults.push({
        name: "Location Center (City)",
        success: true,
        duration: Date.now() - start,
      });
    } else {
      throw result.error;
    }
  } catch (error) {
    console.log(`   ❌ Failed: ${error}`);
    testResults.push({
      name: "Location Center (City)",
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  // Test 3: Area Overview
  console.log("\n3. Testing Area Overview...");
  try {
    const start = Date.now();
    const result = await validateAreaOverview({
      type: "zip",
      value: TEST_CONFIG.ZIP_CODE,
      radius: 10,
    });

    if (result.success) {
      console.log(`   ✅ Area overview successful`);
      console.log(
        `   🏥 Total facilities: ${result.data.summary.total_facilities}`
      );
      console.log(`   ⭐ Avg rating: ${result.data.summary.avg_google_rating}`);
      console.log(
        `   🏠 Assisted Living: ${result.data.by_type.assisted_living}`
      );
      console.log(
        `   🏥 Skilled Nursing: ${result.data.by_type.skilled_nursing}`
      );
      testResults.push({
        name: "Area Overview",
        success: true,
        duration: Date.now() - start,
      });
    } else {
      throw result.error;
    }
  } catch (error) {
    console.log(`   ❌ Failed: ${error}`);
    testResults.push({
      name: "Area Overview",
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  // Test 4: Facility Details (without CMS data)
  console.log("\n4. Testing Facility Details (no CMS)...");
  try {
    const start = Date.now();
    const result = await validateFacilityDetails(TEST_CONFIG.KNOWN_SLUGS[0]);

    if (result.success) {
      console.log(`   ✅ Facility details successful`);
      console.log(`   🏢 Name: ${result.data.basic_info.name}`);
      console.log(
        `   📍 Location: ${result.data.location.city}, ${result.data.location.state}`
      );
      console.log(
        `   ⭐ Google Rating: ${result.data.ratings.google_rating || "N/A"}`
      );
      console.log(`   💰 Pricing: ${result.data.pricing.formatted}`);
      console.log(
        `   🏥 CMS Data: ${
          result.data.cms_data ? "Available" : "Not Available"
        }`
      );
      testResults.push({
        name: "Facility Details (no CMS)",
        success: true,
        duration: Date.now() - start,
      });
    } else {
      throw result.error;
    }
  } catch (error) {
    console.log(`   ❌ Failed: ${error}`);
    testResults.push({
      name: "Facility Details (no CMS)",
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  // Test 5: Facility Details (with CMS data)
  console.log("\n5. Testing Facility Details (with CMS)...");
  try {
    const start = Date.now();
    // Use a facility we know has CMS data
    const result = await validateFacilityDetails(
      "victoria-gardens-of-allen-allen-tx-45847"
    );

    if (result.success) {
      console.log(`   ✅ Facility details with CMS successful`);
      console.log(`   🏢 Name: ${result.data.basic_info.name}`);
      if (result.data.cms_data) {
        console.log(`   🏥 CMS CCN: ${result.data.cms_data.ccn}`);
        console.log(
          `   ⭐ CMS Overall Rating: ${result.data.cms_data.overview.ratings.overall}`
        );
        console.log(
          `   📊 Quality Measures: ${
            Object.keys(
              result.data.cms_data.quality_measures.long_stay_measures
            ).length
          } long-stay measures`
        );
      }
      testResults.push({
        name: "Facility Details (with CMS)",
        success: true,
        duration: Date.now() - start,
      });
    } else {
      throw result.error;
    }
  } catch (error) {
    console.log(`   ❌ Failed: ${error}`);
    testResults.push({
      name: "Facility Details (with CMS)",
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  // Test 6: Search By Name (with results)
  console.log("\n6. Testing Search By Name (with results)...");
  try {
    const start = Date.now();
    const result = await validateSearchByName({
      facility_name: TEST_CONFIG.SEARCH_TERMS[0],
      location: { type: "zip", value: TEST_CONFIG.ZIP_CODE },
      limit: 3,
      min_similarity: 0.3,
      include_nearby: true,
    });

    if (result.success) {
      console.log(`   ✅ Name search successful`);
      console.log(`   🔍 Query: "${result.data.metadata.query}"`);
      console.log(
        `   📍 Search Location: ${result.data.metadata.location.value} (${result.data.metadata.location.type})`
      );
      console.log(`   📊 Total Matches: ${result.data.metadata.total_matches}`);
      console.log(`   📋 Returned: ${result.data.metadata.returned}`);

      if (result.data.facilities.length > 0) {
        console.log(
          `   🏢 Top Match: ${result.data.facilities[0].facility_name}`
        );
        console.log(
          `   📏 Similarity: ${result.data.facilities[0].similarity_score}`
        );
        console.log(
          `   📍 Distance: ${result.data.facilities[0].distance_miles} miles`
        );
      }

      testResults.push({
        name: "Search By Name (with results)",
        success: true,
        duration: Date.now() - start,
      });
    } else {
      throw result.error;
    }
  } catch (error) {
    console.log(`   ❌ Failed: ${error}`);
    testResults.push({
      name: "Search By Name (with results)",
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  // Test 7: Search By Name (no results)
  console.log("\n7. Testing Search By Name (no results)...");
  try {
    const start = Date.now();
    const result = await validateSearchByName({
      facility_name: "NonExistentFacilityXYZ123",
      location: { type: "zip", value: TEST_CONFIG.ZIP_CODE },
      limit: 3,
      min_similarity: 0.8,
      include_nearby: false,
    });

    if (result.success) {
      console.log(`   ✅ No results search successful`);
      console.log(`   📊 Total Matches: ${result.data.metadata.total_matches}`);
      console.log(`   📋 Returned: ${result.data.metadata.returned}`);
      testResults.push({
        name: "Search By Name (no results)",
        success: true,
        duration: Date.now() - start,
      });
    } else {
      throw result.error;
    }
  } catch (error) {
    console.log(`   ❌ Failed: ${error}`);
    testResults.push({
      name: "Search By Name (no results)",
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  // Test 8: Compare Facilities
  console.log("\n8. Testing Compare Facilities...");
  try {
    const start = Date.now();
    const result = await validateCompareFacilities(TEST_CONFIG.KNOWN_SLUGS);

    if (result.success) {
      console.log(`   ✅ Facility comparison successful`);
      console.log(
        `   🏢 Facilities compared: ${result.data.facilities.length}`
      );
      console.log(
        `   ⭐ Google ratings available: ${result.data.ratings.google.length}`
      );
      console.log(
        `   🏥 CMS ratings available: ${
          result.data.ratings.cms.filter((c) => c.available).length
        }`
      );
      console.log(`   🎯 Features compared: ${result.data.features.length}`);
      console.log(`   🛎️ Amenities compared: ${result.data.amenities.length}`);
      console.log(`   🔧 Services compared: ${result.data.services.length}`);
      testResults.push({
        name: "Compare Facilities",
        success: true,
        duration: Date.now() - start,
      });
    } else {
      throw result.error;
    }
  } catch (error) {
    console.log(`   ❌ Failed: ${error}`);
    testResults.push({
      name: "Compare Facilities",
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  return testResults;
}

async function runEdgeCaseTests() {
  console.log("\n🔬 Running Edge Case Tests\n");

  const testResults: Array<{ name: string; success: boolean; error?: string }> =
    [];

  // Edge Case 1: Invalid ZIP code
  console.log("1. Testing Invalid ZIP Code...");
  try {
    const result = await validateLocationCenter({
      type: "zip",
      value: "00000", // Invalid ZIP
    });

    // This should either succeed with an error result or fail gracefully
    console.log(`   ✅ Invalid ZIP handled gracefully`);
    testResults.push({ name: "Invalid ZIP Code", success: true });
  } catch (error) {
    if (error instanceof TypeValidationError) {
      console.log(`   ❌ Type validation failed: ${error.message}`);
      testResults.push({
        name: "Invalid ZIP Code",
        success: false,
        error: error.message,
      });
    } else {
      console.log(`   ✅ Error handled gracefully: ${error}`);
      testResults.push({ name: "Invalid ZIP Code", success: true });
    }
  }

  // Edge Case 2: Empty facility name search
  console.log("\n2. Testing Empty Facility Name Search...");
  try {
    const result = await validateSearchByName({
      facility_name: "",
      location: { type: "zip", value: TEST_CONFIG.ZIP_CODE },
      limit: 5,
    });

    console.log(`   ✅ Empty search handled gracefully`);
    testResults.push({ name: "Empty Facility Name", success: true });
  } catch (error) {
    if (error instanceof TypeValidationError) {
      console.log(`   ❌ Type validation failed: ${error.message}`);
      testResults.push({
        name: "Empty Facility Name",
        success: false,
        error: error.message,
      });
    } else {
      console.log(`   ✅ Error handled gracefully`);
      testResults.push({ name: "Empty Facility Name", success: true });
    }
  }

  // Edge Case 3: Invalid facility slug
  console.log("\n3. Testing Invalid Facility Slug...");
  try {
    const result = await validateFacilityDetails("invalid-slug-does-not-exist");

    console.log(`   ✅ Invalid slug handled gracefully`);
    testResults.push({ name: "Invalid Facility Slug", success: true });
  } catch (error) {
    if (error instanceof TypeValidationError) {
      console.log(`   ❌ Type validation failed: ${error.message}`);
      testResults.push({
        name: "Invalid Facility Slug",
        success: false,
        error: error.message,
      });
    } else {
      console.log(`   ✅ Error handled gracefully`);
      testResults.push({ name: "Invalid Facility Slug", success: true });
    }
  }

  // Edge Case 4: Compare with invalid slugs
  console.log("\n4. Testing Compare with Invalid Slugs...");
  try {
    const result = await validateCompareFacilities([
      "invalid-slug-1",
      "invalid-slug-2",
    ]);

    console.log(`   ✅ Invalid slugs comparison handled gracefully`);
    testResults.push({ name: "Compare Invalid Slugs", success: true });
  } catch (error) {
    if (error instanceof TypeValidationError) {
      console.log(`   ❌ Type validation failed: ${error.message}`);
      testResults.push({
        name: "Compare Invalid Slugs",
        success: false,
        error: error.message,
      });
    } else {
      console.log(`   ✅ Error handled gracefully`);
      testResults.push({ name: "Compare Invalid Slugs", success: true });
    }
  }

  return testResults;
}

async function runPerformanceTests() {
  console.log("\n⚡ Running Performance Tests\n");

  const performanceResults: Array<{
    name: string;
    duration: number;
    success: boolean;
  }> = [];

  // Performance Test 1: Large area search
  console.log("1. Testing Large Area Search Performance...");
  try {
    const start = Date.now();
    const result = await validateAreaOverview({
      type: "zip",
      value: TEST_CONFIG.ZIP_CODE,
      radius: 50, // Large radius
    });
    const duration = Date.now() - start;

    if (result.success) {
      console.log(`   ✅ Large area search completed in ${duration}ms`);
      console.log(
        `   🏥 Facilities found: ${result.data.summary.total_facilities}`
      );
      performanceResults.push({
        name: "Large Area Search",
        duration,
        success: true,
      });
    }
  } catch (error) {
    console.log(`   ❌ Performance test failed: ${error}`);
    performanceResults.push({
      name: "Large Area Search",
      duration: 0,
      success: false,
    });
  }

  // Performance Test 2: Multiple facility details
  console.log("\n2. Testing Multiple Facility Details Performance...");
  try {
    const start = Date.now();
    const promises = TEST_CONFIG.KNOWN_SLUGS.map((slug) =>
      validateFacilityDetails(slug)
    );
    const results = await Promise.all(promises);
    const duration = Date.now() - start;

    const successful = results.filter((r) => r.success).length;
    console.log(
      `   ✅ ${successful}/${results.length} facility details completed in ${duration}ms`
    );
    console.log(
      `   📊 Avg time per facility: ${Math.round(duration / results.length)}ms`
    );
    performanceResults.push({
      name: "Multiple Facility Details",
      duration,
      success: successful === results.length,
    });
  } catch (error) {
    console.log(`   ❌ Performance test failed: ${error}`);
    performanceResults.push({
      name: "Multiple Facility Details",
      duration: 0,
      success: false,
    });
  }

  return performanceResults;
}

export async function runComprehensiveValidation() {
  console.log("🔍 COMPREHENSIVE TYPE VALIDATION SUITE");
  console.log("=".repeat(50));
  console.log(`Started at: ${new Date().toISOString()}\n`);

  const startTime = Date.now();

  try {
    // Run all basic validations
    console.log("📋 BASIC VALIDATIONS");
    console.log("-".repeat(30));
    const basicResults = await runAllValidations();

    // Run individual detailed tests
    console.log("\n📋 INDIVIDUAL TESTS");
    console.log("-".repeat(30));
    const individualResults = await runIndividualTests();

    // Run edge case tests
    console.log("\n📋 EDGE CASE TESTS");
    console.log("-".repeat(30));
    const edgeCaseResults = await runEdgeCaseTests();

    // Run performance tests
    console.log("\n📋 PERFORMANCE TESTS");
    console.log("-".repeat(30));
    const performanceResults = await runPerformanceTests();

    // Final Summary
    const totalTime = Date.now() - startTime;
    console.log(`\n${"=".repeat(50)}`);
    console.log("📊 FINAL SUMMARY");
    console.log("=".repeat(50));

    const allTests = [
      ...individualResults,
      ...edgeCaseResults,
      ...performanceResults,
    ];

    const passed = allTests.filter((t) => t.success).length;
    const failed = allTests.length - passed;

    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`⏱️  Total Time: ${totalTime}ms`);

    if (failed > 0) {
      console.log("\n❌ FAILURES:");
      allTests
        .filter((t) => !t.success)
        .forEach((test) => {
          console.log(`   • ${test.name}: ${test.error || "Unknown error"}`);
        });
    }

    const successRate = ((passed / allTests.length) * 100).toFixed(1);
    console.log(`\n📈 Success Rate: ${successRate}%`);

    if (passed === allTests.length) {
      console.log("\n🎉 ALL TESTS PASSED! Your type definitions are accurate.");
      return {
        success: true,
        summary: { passed, failed, totalTime, successRate },
      };
    } else {
      console.log(
        "\n⚠️  SOME TESTS FAILED. Check the errors above and update your type definitions."
      );
      return {
        success: false,
        summary: { passed, failed, totalTime, successRate },
      };
    }
  } catch (error) {
    console.error("💥 Test suite crashed:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
      summary: {
        passed: 0,
        failed: 0,
        totalTime: Date.now() - startTime,
        successRate: "0.0",
      },
    };
  }
}

// Export for CLI usage
if (require.main === module) {
  runComprehensiveValidation()
    .then((result) => {
      process.exit(result.success ? 0 : 1);
    })
    .catch((error) => {
      console.error("💥 Validation suite failed to run:", error);
      process.exit(1);
    });
}
