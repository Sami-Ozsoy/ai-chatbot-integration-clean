// Export all trigger.dev tasks
export { generateReport } from "./generateReport";
export { mainModel } from "./aiModel";

// Export facility research tasks
export {
  facilityLookup,
  getAreaOverview,
  compareFacilities,
  getFacilityDetails,
} from "./facilityLookup";
export { searchWebTask, type SearchResult } from "./searchWeb";
export { generateHtmlAndUpload } from "./generateHtmlAndUpload";
export { deepResearchOrchestrator, deepResearch } from "./deepResearch";
