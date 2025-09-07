# Supabase Schema-Specific Client Solution

## Problem

When using Supabase with multiple schemas (e.g., `cms`, `enriched`, `raw_data`), TypeScript compilation fails when calling RPC functions that exist in specific schemas.

**Error Example:**

```
Type error: Argument of type '"search_area_overview"' is not assignable to parameter of type 'never'.
```

## Root Cause

The default Supabase client is typed as `Database` which includes all schemas, but the RPC method's generic constraints expect functions from a single schema context. When the client doesn't know which schema to use, TypeScript infers `never` for the function name parameter.

## Solution

Create schema-specific clients by specifying the exact schema in the generic type parameter.

### Before (❌ Fails)

```typescript
// This creates a client that knows about all schemas but can't resolve RPC functions
const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

// TypeScript error: 'search_area_overview' is not assignable to 'never'
await supabase.rpc('search_area_overview', {...});
```

### After (✅ Works)

```typescript
// This creates a client specifically for the enriched schema
const supabase = createClient<Database["enriched"]>(supabaseUrl, supabaseServiceKey);

// TypeScript now knows this function exists in the enriched schema
await supabase.rpc('search_area_overview', {...});
```

## Why This Works

1. **Type Resolution**: `Database["enriched"]` resolves to only the enriched schema's type definition, which includes its specific RPC functions.

2. **Generic Constraints**: The Supabase client's RPC method uses these generics:

   ```typescript
   rpc<FnName extends string & keyof Schema['Functions'], Fn extends Schema['Functions'][FnName]>
   ```

3. **Function Registry**: When `Schema` is `Database["enriched"]`, TypeScript can properly resolve `Schema['Functions']` to include functions like `search_area_overview`.

## Implementation Pattern

```typescript
// Create typed Supabase client for specific schema operations
const createEnrichedSchemaClient = () => {
  return createClient<Database["enriched"]>(supabaseUrl, supabaseServiceKey);
};

// All RPC calls now work with proper typing
const client = createEnrichedSchemaClient();
await client.rpc('search_area_overview', { location_type: 'zip', ... });
await client.rpc('search_by_name', { p_params: {...} });
await client.rpc('get_facility_details', { p_slug: 'facility-slug' });
```

## Alternative Approaches (Not Recommended)

1. **Type Assertions**: `supabase.rpc('search_area_overview' as any, {...})` - Loses type safety
2. **Schema Prefixing**: `supabase.rpc('enriched.search_area_overview', {...})` - May not work with Supabase client
3. **Client Casting**: `(supabase as any).rpc(...)` - Completely removes type safety

## Key Benefits

- ✅ Full TypeScript type safety for RPC functions
- ✅ Autocomplete for function names and parameters
- ✅ Compile-time error checking
- ✅ Clear schema separation in code organization
- ✅ No runtime overhead or workarounds needed

## When to Use

Use schema-specific clients when:

- Your database has multiple schemas with RPC functions
- You need type-safe access to schema-specific functions
- You want clear separation between different functional areas
- TypeScript shows `never` type errors for RPC calls

This approach maintains full type safety while allowing access to schema-specific database functions.
