# Type-Safe Supabase Client Implementation Guide

## Setup

### 1. Install Dependencies

```bash
npm install type-fest @supabase/supabase-js
npm install -D typescript
```

### 2. Create Enhanced Client Factory

```typescript
// lib/supabase-enhanced.ts
import { createClient } from '@supabase/supabase-js'
import { Database, EnrichedFunctions, FunctionArgs, FunctionReturns } from './database.enhanced.types'

// Schema-specific client for enriched functions
export const createEnrichedClient = () => {
  return createClient<Database["enriched"]>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY! // or ANON_KEY for frontend
  )
}

// Multi-schema client for direct table access
export const createFullClient = () => {
  return createClient<Database>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!
  )
}

// Type-safe RPC function caller
export class EnrichedAPI {
  private client = createEnrichedClient()

  async searchAreaOverview(
    params: FunctionArgs<'search_area_overview'>
  ): Promise<FunctionReturns<'search_area_overview'>> {
    const { data, error } = await this.client.rpc('search_area_overview', params)
    if (error) throw error
    return data
  }

  async searchByLocation(
    params: FunctionArgs<'search_by_location'>
  ): Promise<FunctionReturns<'search_by_location'>> {
    const { data, error } = await this.client.rpc('search_by_location', params)
    if (error) throw error
    return data
  }

  async getFacilityDetails(
    slug: string
  ): Promise<FunctionReturns<'get_facility_details'>> {
    const { data, error } = await this.client.rpc('get_facility_details', {
      p_slug: slug
    })
    if (error) throw error
    return data
  }

  async getFacilityGoogleData(
    slug: string
  ): Promise<FunctionReturns<'get_facility_google_data'>> {
    const { data, error } = await this.client.rpc('get_facility_google_data', {
      p_slug: slug
    })
    if (error) throw error
    return data
  }

  async getFacilityCMSData(
    slug: string
  ): Promise<FunctionReturns<'get_facility_cms_data'>> {
    const { data, error } = await this.client.rpc('get_facility_cms_data', {
      p_slug: slug
    })
    if (error) throw error
    return data
  }

  async compareFacilities(
    facility_slugs: string[]
  ): Promise<FunctionReturns<'compare_facilities'>> {
    const { data, error } = await this.client.rpc('compare_facilities', {
      facility_slugs
    })
    if (error) throw error
    return data
  }

  async searchByName(
    params: FunctionArgs<'search_by_name'>
  ): Promise<FunctionReturns<'search_by_name'>> {
    const { data, error } = await this.client.rpc('search_by_name', params)
    if (error) throw error
    return data
  }
}
```

## Type-Safe JSON Querying

### 1. Direct Table Queries with JSON Selectors

```typescript
// services/facility-service.ts
import { createFullClient } from '../lib/supabase-enhanced'
import { EnrichedFacility, GooglePlacesData, CMSData } from '../database.enhanced.types'

export class FacilityService {
  private client = createFullClient()

  // Type-safe JSON field access
  async getFacilitiesWithGoogleRating(minRating: number) {
    const { data, error } = await this.client
      .from('facilities')
      .select(`
        id,
        slug,
        facility_name,
        google->rating,
        google->review_count,
        google->website_url,
        google->>business_name
      `)
      .gte('google->rating', minRating)
      .eq('is_operational', true)

    if (error) throw error

    // TypeScript now knows the shape of the returned data:
    // Array<{
    //   id: string
    //   slug: string
    //   facility_name: string
    //   rating: number           // google->rating returns number
    //   review_count: number     // google->review_count returns number
    //   website_url: string | null   // google->website_url returns string
    //   business_name: string    // google->>business_name returns string (text extraction)
    // }>

    return data
  }

  // Complex JSON querying with nested paths
  async getAccessibleFacilities() {
    const { data, error } = await this.client
      .from('facilities')
      .select(`
        id,
        facility_name,
        google->accessibility->wheelchairAccessibleEntrance,
        google->accessibility->wheelchairAccessibleParking,
        cms->overview->facility_info->beds
      `)
      .eq('google->accessibility->wheelchairAccessibleEntrance', true)

    if (error) throw error
    return data
  }

  // JSON array operations
  async getFacilitiesWithMemoryCare() {
    const { data, error } = await this.client
      .from('facilities')
      .select(`
        id,
        facility_name,
        types_of_care,
        facility_care_services
      `)
      .contains('types_of_care', ['Memory Care'])

    if (error) throw error
    
    // TypeScript knows types_of_care is string[]
    return data?.map(facility => ({
      ...facility,
      hasMemoryCare: facility.types_of_care?.includes('Memory Care') ?? false
    }))
  }

  // CMS data with typed access
  async getTopRatedCMSFacilities() {
    const { data, error } = await this.client
      .from('facilities')
      .select(`
        id,
        facility_name,
        cms_ccn,
        cms->overview->ratings->overall,
        cms->overview->ratings->health_inspection,
        cms->overview->staffing->rn_hours_per_resident_day
      `)
      .eq('has_cms_data', true)
      .gte('cms->overview->ratings->overall', 4)
      .order('cms->overview->ratings->overall', { ascending: false })

    if (error) throw error
    return data
  }
}
```

### 2. Type-Safe Function Calls

```typescript
// services/search-service.ts
import { EnrichedAPI } from '../lib/supabase-enhanced'
import { FunctionArgs } from '../database.enhanced.types'

export class SearchService {
  private api = new EnrichedAPI()

  async performLocationSearch(params: {
    location: { type: 'zip' | 'city' | 'coordinates'; value: string; state?: string }
    radius?: number
    filters?: {
      facility_type?: 'assisted_living' | 'skilled_nursing'
      min_rating?: number
      max_price?: number
      has_memory_care?: boolean
      is_pet_friendly?: boolean
    }
    sort_by?: 'distance' | 'rating' | 'price' | 'cms_rating'
    limit?: number
    offset?: number
  }) {
    // TypeScript ensures all parameters match function signature
    const searchParams: FunctionArgs<'search_by_location'> = {
      params: {
        location: params.location,
        radius_miles: params.radius || 10,
        filters: params.filters || {},
        sort_by: params.sort_by || 'distance',
        limit: params.limit || 20,
        offset: params.offset || 0
      }
    }

    const result = await this.api.searchByLocation(searchParams)
    
    // TypeScript knows the exact return type structure
    return {
      facilities: result.facilities.map(facility => ({
        ...facility,
        // Type-safe property access
        hasWebsite: !!facility.google_data.website,
        priceFormatted: facility.pricing 
          ? `$${facility.pricing.min.toLocaleString()} - $${facility.pricing.max.toLocaleString()}`
          : 'Contact for pricing',
        features: {
          ...facility.features,
          // Additional computed properties with type safety
          careTypesCount: facility.features.types_of_care.length
        }
      })),
      metadata: result.metadata,
      totalPages: Math.ceil(result.metadata.total_results / result.metadata.limit)
    }
  }

  async getMarketOverview(location: { type: string; value: string; state?: string }) {
    const overview = await this.api.searchAreaOverview({
      location_type: location.type,
      location_value: location.value,
      state: location.state,
      radius_miles: 15
    })

    // Type-safe access to nested properties
    return {
      totalFacilities: overview.summary.total_facilities,
      averageRating: overview.summary.avg_google_rating,
      facilityMix: {
        assistedLiving: overview.by_type.assisted_living,
        skilledNursing: overview.by_type.skilled_nursing,
        assistedLivingPercentage: (overview.by_type.assisted_living / overview.summary.total_facilities) * 100
      },
      qualityDistribution: overview.ratings,
      keyFeatures: {
        memoryCare: overview.features.memory_care,
        petFriendly: overview.features.pet_friendly,
        wheelchairAccessible: overview.features.wheelchair_accessible
      },
      topAmenities: overview.top_amenities.slice(0, 5)
    }
  }
}
```

### 3. Advanced Type-Safe Patterns

```typescript
// types/api-types.ts
import { FunctionReturns } from '../database.enhanced.types'

// Create derived types from function returns
export type FacilitySearchResult = FunctionReturns<'search_by_location'>['facilities'][0]
export type FacilityDetail = FunctionReturns<'get_facility_details'>
export type CMSFacilityData = FunctionReturns<'get_facility_cms_data'>

// Custom type guards
export const hasGoogleData = (facility: FacilitySearchResult): facility is FacilitySearchResult & {
  google_data: NonNullable<FacilitySearchResult['google_data']>
} => {
  return facility.google_data.rating !== null
}

export const hasCMSData = (facility: FacilitySearchResult): facility is FacilitySearchResult & {
  cms_data: NonNullable<FacilitySearchResult['cms_data']>
} => {
  return facility.cms_data !== null
}

// Usage with type guards
export const filterHighQualityFacilities = (facilities: FacilitySearchResult[]) => {
  return facilities.filter(facility => {
    if (hasGoogleData(facility)) {
      // TypeScript knows google_data is not null here
      return parseFloat(facility.google_data.rating) >= 4.0
    }
    if (hasCMSData(facility)) {
      // TypeScript knows cms_data is not null here
      return parseInt(facility.cms_data.overall_rating) >= 4
    }
    return false
  })
}
```

### 4. Error Handling with Type Safety

```typescript
// services/error-handling.ts
import { PostgrestError } from '@supabase/supabase-js'
import { EnrichedAPI } from '../lib/supabase-enhanced'

export class SafeSearchService {
  private api = new EnrichedAPI()

  async safeLocationSearch(location: string, type: 'zip' | 'city' = 'zip') {
    try {
      const result = await this.api.searchByLocation({
        params: {
          location: { type, value: location },
          radius_miles: 10,
          limit: 20
        }
      })

      // Type-safe success handling
      return {
        success: true as const,
        data: result,
        facilityCount: result.metadata.total_results
      }
    } catch (error) {
      // Type-safe error handling
      if (error && typeof error === 'object' && 'code' in error) {
        const pgError = error as PostgrestError
        return {
          success: false as const,
          error: {
            code: pgError.code,
            message: pgError.message,
            details: pgError.details,
            hint: pgError.hint
          }
        }
      }

      return {
        success: false as const,
        error: {
          message: 'An unexpected error occurred',
          details: String(error)
        }
      }
    }
  }

  // Function-level error responses (from your SQL functions)
  async getFacilityWithErrorHandling(slug: string) {
    const result = await this.api.getFacilityDetails(slug)

    // Your SQL functions return error objects in the data
    if ('error' in result) {
      return {
        success: false as const,
        error: result.error,
        slug: result.slug
      }
    }

    return {
      success: true as const,
      data: result
    }
  }
}
```

### 5. React Hook Integration

```typescript
// hooks/use-facility-search.ts
import { useState, useCallback } from 'react'
import { SearchService } from '../services/search-service'
import { FunctionReturns } from '../database.enhanced.types'

type SearchParams = Parameters<SearchService['performLocationSearch']>[0]
type SearchResult = Awaited<ReturnType<SearchService['performLocationSearch']>>

export const useFacilitySearch = () => {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<SearchResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const searchService = new SearchService()

  const search = useCallback(async (params: SearchParams) => {
    setLoading(true)
    setError(null)
    
    try {
      const result = await searchService.performLocationSearch(params)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed')
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    loading,
    data,
    error,
    search,
    // Type-safe derived state
    facilities: data?.facilities || [],
    totalResults: data?.metadata.total_results || 0,
    hasResults: (data?.facilities.length || 0) > 0
  }
}
```

## Key Benefits

1. **Full Type Safety**: All JSON fields have proper TypeScript types
2. **IntelliSense Support**: Auto-completion for JSON field access
3. **Compile-time Validation**: Catch errors before runtime
4. **Schema Evolution**: Types automatically update when database schema changes
5. **Function Safety**: RPC calls are fully typed with parameter and return validation

## JSON Querying Patterns

- Use `->` for JSON field access (returns JSON)
- Use `->>` for text extraction (returns string)
- Combine with PostgreSQL operators (`@>`, `?`, `?&`, etc.) for complex queries
- Leverage TypeScript's type narrowing with custom type guards
- Use MergeDeep for surgical type overrides when needed

<function_calls>
<invoke name="TodoWrite">
<parameter name="todos">[{"content": "Examine enriched schema SQL files to understand JSON field structures", "status": "completed"}, {"content": "Analyze function return types and JSON schemas", "status": "completed"}, {"content": "Create enhanced type definitions for JSON fields", "status": "completed"}, {"content": "Provide implementation guidance for type-safe JSON querying", "status": "completed"}]