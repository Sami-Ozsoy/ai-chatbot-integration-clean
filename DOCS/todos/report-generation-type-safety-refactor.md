# Report Generation Type Safety Refactor Plan

## Problem Statement
The current implementation of `tool-triggerReportGeneration` in `components/message.tsx` directly accesses properties on `input` and `output` objects (which are typed as `unknown` by the AI SDK), causing TypeScript compilation errors. This breaks from the pattern used by other tools in the codebase.

## Current Issues
1. Direct property access on `input` (line 322): `input.reportType`, `input.topic`
2. Type assertions using `as any` feel hacky and inconsistent with other tools
3. Not following the established pattern of passing raw data to components

## Analysis of Existing Patterns

### Pattern 1: Simple Skeleton (tool-getWeather)
```typescript
// Input state: No data access, just show skeleton
if (state === 'input-available') {
  return <Weather />;  // Component shows loading state
}
// Output state: Pass raw output to component
if (state === 'output-available') {
  return <Weather weatherAtLocation={output} />;
}
```

### Pattern 2: Pass Raw Data to Component (tool-createDocument)
```typescript
// Input state: Pass raw input to component
if (state === 'input-available') {
  const { input } = part;
  return <DocumentPreview args={input} />;  // Component handles typing
}
// Output state: Type guard for errors, then pass raw output
if (state === 'output-available') {
  const { output } = part;
  if ('error' in output) {  // Type guard narrows type
    return <ErrorDisplay error={output.error} />;
  }
  return <DocumentPreview result={output} />;
}
```

## Proposed Solution

### Step 1: Update message.tsx to follow established patterns
Remove direct property access and pass raw data to ReportGenerator:

```typescript
if (type === 'tool-triggerReportGeneration') {
  const { toolCallId, state } = part;

  if (state === 'input-available') {
    const { input } = part;
    return (
      <div key={toolCallId}>
        <ReportGenerator 
          input={input}  // Pass raw input
          isLoading={true}
        />
      </div>
    );
  }

  if (state === 'output-available') {
    const { output } = part;
    
    // Use type guard pattern for error checking
    if (output && typeof output === 'object' && 'error' in output) {
      return (
        <div key={toolCallId} className="text-red-500 p-2 border rounded">
          Error: {String((output as any).error)}
        </div>
      );
    }

    return (
      <div key={toolCallId}>
        <ReportGenerator 
          reportData={output}  // Pass raw output
          isLoading={false}
        />
      </div>
    );
  }
}
```

### Step 2: Update ReportGenerator component to handle typing internally

Update the component props interface and add type guards:

```typescript
// Define proper types
interface ReportInput {
  topic?: string;
  reportType?: string;
  conversationId?: string;
  userPreferences?: any;
}

interface ReportOutput {
  reportId: string;
  topic?: string;
  reportType?: string;
  status?: string;
  startedAt?: string;
  triggerDevRunId?: string;
  streamUrl?: string;
  // ... other fields
}

interface ReportGeneratorProps {
  input?: unknown;       // Raw input from tool
  reportData?: unknown;  // Raw output from tool
  isLoading: boolean;
}

// Type guard functions
function isReportInput(value: unknown): value is ReportInput {
  return typeof value === 'object' && value !== null;
}

function isReportOutput(value: unknown): value is ReportOutput {
  return (
    typeof value === 'object' && 
    value !== null && 
    'reportId' in value
  );
}

export function ReportGenerator({ input, reportData, isLoading }: ReportGeneratorProps) {
  // Handle input state (skeleton/loading)
  if (isLoading && input) {
    const safeInput = isReportInput(input) ? input : {};
    return (
      <div className="skeleton p-4 border rounded">
        {/* Skeleton UI */}
        <div className="text-xs text-muted-foreground mt-2">
          Preparing to generate {safeInput.reportType || 'research'} report
          {safeInput.topic ? ` on "${safeInput.topic}"` : ''}...
        </div>
      </div>
    );
  }

  // Handle output state (actual report)
  if (!isLoading && reportData) {
    const safeData = isReportOutput(reportData) ? reportData : null;
    
    if (!safeData) {
      return <div className="text-red-500">Invalid report data</div>;
    }

    // Rest of the component logic using safeData
    // ... existing SSE connection and progress tracking code
  }

  // Default/error state
  return null;
}
```

## Implementation Steps

1. **Update message.tsx**
   - Remove the `safeInput` and `safeOutput` type assertions
   - Remove direct property access in JSX
   - Pass raw `input` and `output` to ReportGenerator
   - Keep the error checking pattern consistent with other tools

2. **Update ReportGenerator component**
   - Add proper TypeScript interfaces for input/output types
   - Create type guard functions
   - Handle typing internally within the component
   - Show skeleton state when `isLoading` is true and `input` is provided
   - Process report data when `isLoading` is false and `reportData` is provided

3. **Benefits of this approach**
   - Consistent with existing tool patterns in the codebase
   - Type safety is handled where the data is actually used
   - Cleaner separation of concerns
   - No hacky `as any` type assertions in message.tsx
   - Better maintainability

## Testing Plan

1. Verify TypeScript compilation passes without errors
2. Test report generation flow:
   - Initial skeleton state shows correct loading message
   - SSE connection establishes properly
   - Progress updates display correctly
   - Completion state shows download link
3. Test error cases:
   - Invalid input data
   - Missing reportId
   - Connection failures
4. Deploy to Vercel and verify build succeeds

## Files to Modify

1. `/components/message.tsx` - Simplify tool handler
2. `/components/report-generator.tsx` - Add proper type handling

## Expected Outcome

After this refactor:
- No TypeScript compilation errors
- Consistent code patterns across all tool handlers
- Better type safety without hacky workarounds
- Cleaner, more maintainable code
- Successful Vercel deployments