interface TruncateOptions {
  maxStringLength?: number;
  showArrayCount?: boolean;
  maxDepth?: number;
  enableCaching?: boolean;
}

interface CachedObjectInfo {
  id: string;
  timestamp: Date;
  path: string;
  identifier?: string; // extracted meaningful name if available
}

class ObjectLogger {
  private cache = new Map<string, CachedObjectInfo>();
  private counter = 0;

  // Generate a consistent hash for an object
  private hashObject(obj: any): string {
    const seen = new WeakSet();

    const stringify = (value: any): string => {
      if (value === null) return "null";
      if (value === undefined) return "undefined";
      if (typeof value !== "object") return JSON.stringify(value);

      if (seen.has(value)) return "[Circular]";
      seen.add(value);

      if (Array.isArray(value)) {
        return `[${value.map(stringify).join(",")}]`;
      }

      // Sort keys to ensure consistent hashing regardless of property order
      const sortedKeys = Object.keys(value).sort();
      const pairs = sortedKeys.map(
        (key) => `"${key}":${stringify(value[key])}`
      );
      return `{${pairs.join(",")}}`;
    };

    return this.simpleHash(stringify(obj));
  }

  // Simple hash function (you could use crypto.subtle in browser or crypto in Node.js for better hashing)
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString(16);
  }

  // Try to extract a meaningful identifier from an object
  private extractIdentifier(obj: any): string | undefined {
    if (typeof obj !== "object" || obj === null) return undefined;

    // Common identifier fields to look for
    const identifierFields = [
      "name",
      "id",
      "title",
      "slug",
      "key",
      "type",
      "facility_name",
    ];

    for (const field of identifierFields) {
      if (obj[field] && typeof obj[field] === "string") {
        return obj[field].substring(0, 30); // Truncate long identifiers
      }
    }

    // If it's an array, try the first element
    if (Array.isArray(obj) && obj.length > 0) {
      return this.extractIdentifier(obj[0]);
    }

    return undefined;
  }

  truncateForLogging(
    obj: any,
    options: TruncateOptions = {},
    currentPath = "root"
  ): any {
    const {
      maxStringLength = 50,
      showArrayCount = true,
      maxDepth = 10,
      enableCaching = true,
    } = options;

    const truncateRecursive = (
      value: any,
      currentDepth = 0,
      path = "root"
    ): any => {
      // Prevent infinite recursion
      if (currentDepth > maxDepth) {
        return "[Max depth reached]";
      }

      // Handle null/undefined
      if (value === null || value === undefined) {
        return value;
      }

      // Handle strings - truncate if too long
      if (typeof value === "string") {
        return value.length > maxStringLength
          ? `${value.substring(0, maxStringLength)}...`
          : value;
      }

      // Handle primitives (numbers, booleans, etc.)
      if (typeof value !== "object") {
        return value;
      }

      // Check cache for objects (only if caching is enabled)
      if (enableCaching) {
        const hash = this.hashObject(value);
        const cached = this.cache.get(hash);

        if (cached) {
          const timeDiff = Date.now() - cached.timestamp.getTime();
          const timeAgo = this.formatTimeAgo(timeDiff);

          return {
            __cached_reference__: true,
            message: `(unchanged from ${
              cached.identifier || cached.id
            } logged ${timeAgo} at ${cached.path})`,
          };
        } else {
          // Cache this object
          this.counter++;
          const identifier = this.extractIdentifier(value);
          const id = `obj_${this.counter}`;

          this.cache.set(hash, {
            id,
            timestamp: new Date(),
            path,
            identifier,
          });
        }
      }

      // Handle arrays - only keep first element
      if (Array.isArray(value)) {
        if (value.length === 0) {
          return [];
        }

        const truncatedArray = [
          truncateRecursive(value[0], currentDepth + 1, `${path}[0]`),
        ];

        // Optionally show count of remaining items
        if (showArrayCount && value.length > 1) {
          truncatedArray.push(`... (${value.length - 1} more items)`);
        }

        return truncatedArray;
      }

      // Handle objects - recursively process all properties
      const result: any = {};
      for (const [key, val] of Object.entries(value)) {
        result[key] = truncateRecursive(
          val,
          currentDepth + 1,
          `${path}.${key}`
        );
      }
      return result;
    };

    return truncateRecursive(obj, 0, currentPath);
  }

  private formatTimeAgo(milliseconds: number): string {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    if (seconds > 10) return `${seconds}s ago`;
    return "just now";
  }

  // Clear the cache
  clearCache(): void {
    this.cache.clear();
    this.counter = 0;
  }

  // Get cache statistics
  getCacheStats(): { totalObjects: number; cacheSize: number } {
    return {
      totalObjects: this.counter,
      cacheSize: this.cache.size,
    };
  }
}

// Create a singleton instance for global use
const globalLogger = new ObjectLogger();

// Convenience functions that use the global logger
function truncateForLogging(obj: any, options?: TruncateOptions): any {
  return globalLogger.truncateForLogging(obj, options);
}

function logTruncated(obj: any, options?: TruncateOptions): void {
  console.log(JSON.stringify(truncateForLogging(obj, options), null, 2));
}

function clearLogCache(): void {
  globalLogger.clearCache();
}

function getLogCacheStats(): { totalObjects: number; cacheSize: number } {
  return globalLogger.getCacheStats();
}

// Usage examples:
const facilityData = {
  searched_name: "Atria Kew Gardens",
  found: true,
  facility: {
    name: "Atria Kew Gardens",
    faqs: [
      {
        answer:
          "Atria Kew Gardens offers a range of monthly costs that reflect its premium location...",
        question: "How much does it cost to live at Atria Kew Gardens?",
      },
    ],
    ratings: {
      google_rating: 4.3,
      google_reviews: 57,
    },
  },
};

console.log("=== First log ===");
logTruncated(facilityData);

console.log("\n=== Second log (should show cached reference) ===");
logTruncated(facilityData);

console.log("\n=== Nested in another object ===");
const wrappedData = {
  timestamp: new Date(),
  data: facilityData, // Same object nested
  metadata: { source: "api" },
};
logTruncated(wrappedData);

console.log("\n=== Cache stats ===");
console.log(getLogCacheStats());

// Export for use in other files
export {
  ObjectLogger,
  truncateForLogging,
  logTruncated,
  clearLogCache,
  getLogCacheStats,
  type TruncateOptions,
};
