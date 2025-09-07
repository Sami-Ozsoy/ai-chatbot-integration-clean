// Helper to extract complete facility profile with ALL data
export function extractCompleteFacilityProfile(facility: any) {
  // The facility object comes from get_facility_details RPC
  // It has structure: { basic_info: {...}, ratings: {...}, cms_data: {...} }
  
  return {
    // Basic info - these ARE nested under basic_info from RPC
    name: facility.basic_info?.name || facility.basic_info?.facility_name || 'Unknown',
    type: facility.basic_info?.type || facility.basic_info?.facility_type,
    slug: facility.basic_info?.slug,
    operationalStatus: facility.basic_info?.operational_status,
    
    // Location data
    location: {
      fullAddress: facility.location?.address_full || facility.location?.full,
      street: facility.location?.street,
      city: facility.location?.city,
      state: facility.location?.state,
      zip: facility.location?.zip || facility.location?.zip_code,
      coordinates: facility.location?.coordinates,
      distanceMiles: facility.distance_miles || facility.location?.distance_miles
    },
    
    // COMPLETE ratings including CMS
    ratings: {
      google: {
        rating: facility.ratings?.google_rating,
        reviews: facility.ratings?.google_reviews,
        originalRating: facility.ratings?.original_rating,
        originalReviews: facility.ratings?.original_reviews
      },
      cms: facility.cms_data ? {
        overallRating: facility.cms_data.overview?.ratings?.overall,
        healthInspectionRating: facility.cms_data.overview?.ratings?.health_inspection,
        qualityRating: facility.cms_data.overview?.ratings?.quality_measures,
        staffingRating: facility.cms_data.overview?.ratings?.staffing,
        // Add more CMS details
        certificationNumber: facility.cms_data.ccn,
        certifiedBeds: facility.cms_data.overview?.facility_info?.certified_beds,
        providerType: facility.cms_data.overview?.facility_info?.provider_type
      } : null
    },
    
    // Staffing metrics (CRITICAL for quality assessment)
    staffing: facility.cms_data?.overview?.staffing ? {
      rnHoursPerDay: facility.cms_data.overview.staffing.rn_hours_per_resident_day,
      totalNursingHoursPerDay: facility.cms_data.overview.staffing.total_nurse_hours_per_resident_day,
      rnTurnoverPercent: facility.cms_data.overview.staffing.rn_turnover_percent,
      totalTurnoverPercent: facility.cms_data.overview.staffing.total_nursing_turnover_percent,
      administratorsLeft: facility.cms_data.overview.staffing.administrators_left
    } : null,
    
    // Inspection data (CRITICAL for safety assessment)
    inspections: facility.cms_data?.inspections ? {
      mostRecent: {
        date: facility.cms_data.inspections.most_recent_health_inspection?.date,
        deficiencyCount: facility.cms_data.inspections.most_recent_health_inspection?.total_deficiencies,
        deficiencyScore: facility.cms_data.inspections.most_recent_health_inspection?.deficiency_score
      },
      citations: facility.cms_data.recent_citations?.map((c: any) => ({
        date: c.survey_date,
        description: c.deficiency_description,
        severity: c.scope_severity_code
      }))
    } : null,
    
    // Clinical quality measures - ALL measures from database
    qualityMeasures: facility.cms_data?.quality_measures ? {
      longStay: facility.cms_data.quality_measures.long_stay_measures || {},
      shortStay: facility.cms_data.quality_measures.short_stay_measures || {}
    } : null,
    
    // Complete pricing
    pricing: {
      min: facility.pricing?.min,
      max: facility.pricing?.max,
      formatted: facility.pricing?.formatted
    },
    
    // ALL services and amenities (don't truncate!)
    services: {
      keyFeatures: facility.services?.key_features || [],
      careServices: facility.services?.care_services || [],
      typesOfCare: facility.services?.types_of_care || [],
      amenities: facility.services?.amenities || [],
      activities: facility.services?.activities || [],
      dining: facility.services?.dining || [],
      petPolicy: facility.services?.pet_policy || []
    },
    
    // FULL reviews with complete text
    reviews: facility.google_reviews?.map((review: any) => ({
      rating: review.rating,
      text: review.text?.text || review.text, // Handle nested text structure
      publishTime: review.publishTime || review.publish_time,
      relativeTime: review.relativePublishTimeDescription || review.relative_time,
      authorName: review.authorAttribution?.displayName || review.author_name
    })) || [],
    
    // Complete FAQs
    faqs: facility.faqs?.map((faq: any) => ({
      question: faq.question,
      answer: faq.answer // DO NOT TRUNCATE
    })) || [],
    
    // Full descriptions
    descriptions: {
      short: facility.descriptions?.short,
      long: facility.descriptions?.long,
      pros: facility.descriptions?.pros || [],
      cons: facility.descriptions?.cons || []
    },
    
    // Contact info
    contact: {
      phone: facility.contact?.phone,
      website: facility.contact?.website || facility.google_data?.website_url
    },
    
    // Ownership and complaints (important context)
    ownership: facility.cms_data?.overview?.ownership ? {
      type: facility.cms_data.overview.ownership.type,
      legalName: facility.cms_data.overview.ownership.legal_business_name,
      changedRecently: facility.cms_data.overview.ownership.changed_last_12_months
    } : null,
    
    complaints: facility.cms_data?.overview?.complaints_penalties ? {
      substantiatedComplaints: facility.cms_data.overview.complaints_penalties.substantiated_complaints,
      finesCount: facility.cms_data.overview.complaints_penalties.fines_count,
      finesTotalDollars: facility.cms_data.overview.complaints_penalties.fines_total_dollars
    } : null,
    
    // Media descriptions (can hint at facility features)
    media: facility.media?.images?.map((img: any) => ({
      caption: img.caption,
      category: img.category
    })) || []
  };
}

// Helper to analyze reviews for insights
export function analyzeReviewsForInsights(reviews: any[]) {
  if (!reviews || reviews.length === 0) return null;
  
  const insights = {
    recentReviews: reviews.slice(0, 3), // Most recent 3
    commonThemes: [] as any[],
    concernsMentioned: [] as any[],
    strengthsMentioned: [] as any[],
    averageRating: 0,
    temporalTrend: null as string | null // Are reviews improving or declining?
  };
  
  // Extract themes from review text
  reviews.forEach(review => {
    // Look for keywords indicating concerns
    const concernKeywords = ['concern', 'problem', 'issue', 'disappointed', 'poor', 'bad'];
    const strengthKeywords = ['excellent', 'great', 'wonderful', 'caring', 'clean', 'professional'];
    
    // Simple keyword analysis (could be enhanced)
    concernKeywords.forEach(keyword => {
      if (review.text?.toLowerCase().includes(keyword)) {
        insights.concernsMentioned.push({
          keyword,
          context: review.text.substring(0, 200),
          rating: review.rating
        });
      }
    });
    
    strengthKeywords.forEach(keyword => {
      if (review.text?.toLowerCase().includes(keyword)) {
        insights.strengthsMentioned.push({
          keyword,
          context: review.text.substring(0, 200),
          rating: review.rating
        });
      }
    });
  });
  
  return insights;
}

// Helper to extract concerns from FAQs
export function extractConcernsFromFAQs(faqs: any[]) {
  if (!faqs || faqs.length === 0) return [];
  
  // FAQs often address common concerns
  const concernPatterns = [
    { pattern: /cost|price|afford|expense/i, category: 'cost_concerns' },
    { pattern: /staff|nurse|care|attention/i, category: 'staffing_concerns' },
    { pattern: /safe|secure|wander|lock/i, category: 'safety_concerns' },
    { pattern: /visit|family|guest/i, category: 'visitation_concerns' },
    { pattern: /meal|food|diet|nutrition/i, category: 'dining_concerns' },
    { pattern: /medica|drug|prescri/i, category: 'medication_concerns' }
  ];
  
  return faqs.map(faq => {
    const categories = concernPatterns
      .filter(p => p.pattern.test(faq.question))
      .map(p => p.category);
    
    return {
      question: faq.question,
      answer: faq.answer,
      concernCategories: categories
    };
  });
}

// Helper to create information gap analysis
export function identifyInformationGaps(facilityData: any, userPriorities: string[]) {
  const gaps = {
    missingCriticalInfo: [] as string[],
    outdatedInfo: [] as string[],
    needsVerification: [] as string[],
    questionsToAsk: [] as string[]
  };
  
  // Check for missing critical information
  const criticalFields = [
    { field: 'staffing_ratio', path: 'staffing?.ratio', question: 'What is the current staff-to-resident ratio?' },
    { field: 'recent_inspections', path: 'inspections?.recent', question: 'What were the results of recent state inspections?' },
    { field: 'waitlist_status', path: 'availability?.waitlist', question: 'Is there currently a waitlist?' },
    { field: 'insurance_accepted', path: 'payment?.insurance', question: 'Which insurance plans are accepted?' }
  ];
  
  criticalFields.forEach(item => {
    if (!getNestedValue(facilityData, item.path)) {
      gaps.missingCriticalInfo.push(item.field);
      gaps.questionsToAsk.push(item.question);
    }
  });
  
  // Check if reviews are recent (within 6 months)
  if (facilityData.google_reviews?.length > 0) {
    const newestReview = facilityData.google_reviews[0];
    const reviewDate = new Date(newestReview.publish_time);
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    if (reviewDate < sixMonthsAgo) {
      gaps.outdatedInfo.push('reviews');
      gaps.questionsToAsk.push('Are there any recent changes since the last reviews?');
    }
  }
  
  // Check user priorities against available data
  userPriorities.forEach(priority => {
    const priorityMap: Record<string, string | null> = {
      'staff-to-resident ratio': 'staffing information',
      'quality of care': 'recent quality metrics',
      'amenities': null, // Usually available
      'cost transparency': 'detailed pricing breakdown'
    };
    
    const mappedPriority = priorityMap[priority];
    if (mappedPriority && !facilityData[priority]) {
      gaps.needsVerification.push(mappedPriority);
    }
  });
  
  return gaps;
}

// Helper to get nested object values safely
function getNestedValue(obj: any, path: string) {
  return path.split('.').reduce((curr, prop) => curr?.[prop], obj);
}

// Helper to identify key differentiators
export function identifyKeyDifferentiators(facilities: any[]) {
  const differentiators: string[] = [];
  
  if (facilities.length > 1) {
    // Compare pricing ranges
    const prices = facilities.map(f => f.pricing?.min).filter(p => p);
    if (prices.length > 0) {
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      if (maxPrice - minPrice > 1000) {
        differentiators.push(`Significant price variation: $${minPrice} to $${maxPrice} per month`);
      }
    }
    
    // Compare ratings
    const ratings = facilities.map(f => f.ratings?.google?.rating).filter(r => r);
    if (ratings.length > 0) {
      const bestRating = Math.max(...ratings);
      const worstRating = Math.min(...ratings);
      if (bestRating - worstRating > 1) {
        differentiators.push(`Rating spread from ${worstRating} to ${bestRating} stars`);
      }
    }
    
    // Compare amenity counts
    const amenityCounts = facilities.map(f => f.services?.amenities?.length || 0);
    const maxAmenities = Math.max(...amenityCounts);
    const minAmenities = Math.min(...amenityCounts);
    if (maxAmenities - minAmenities > 10) {
      differentiators.push(`Amenity offerings vary from ${minAmenities} to ${maxAmenities} features`);
    }
  }
  
  return differentiators;
}

// Helper to generate cost analysis
export function generateCostAnalysis(facilities: any[], budgetRange?: { min: number; max: number }) {
  const analysis: string[] = [];
  
  facilities.forEach(facility => {
    if (facility.pricing && budgetRange) {
      const facilityMin = facility.pricing.min;
      const facilityMax = facility.pricing.max;
      
      if (facilityMin > budgetRange.max) {
        analysis.push(`${facility.name} exceeds budget at $${facilityMin}/month minimum`);
      } else if (facilityMax < budgetRange.min) {
        analysis.push(`${facility.name} is well under budget at $${facilityMax}/month maximum`);
      } else {
        analysis.push(`${facility.name} fits within budget range`);
      }
    }
  });
  
  return analysis.join('; ');
}

// Helper to extract quality metrics
export function extractQualityMetrics(facilities: any[]) {
  const metrics: string[] = [];
  
  facilities.forEach(facility => {
    if (facility.ratings?.cms) {
      metrics.push(`${facility.name}: CMS Overall ${facility.ratings.cms.overallRating}★`);
    }
    if (facility.ratings?.google?.rating) {
      metrics.push(`${facility.name}: Google ${facility.ratings.google.rating}★ (${facility.ratings.google.reviews} reviews)`);
    }
  });
  
  return metrics;
}