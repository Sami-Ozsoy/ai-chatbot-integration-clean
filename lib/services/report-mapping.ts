class ReportMappingService {
  private static instance: ReportMappingService;
  private reportToRunMap = new Map<string, string>();
  private runToReportMap = new Map<string, string>();

  static getInstance(): ReportMappingService {
    if (!ReportMappingService.instance) {
      ReportMappingService.instance = new ReportMappingService();
    }
    return ReportMappingService.instance;
  }

  setMapping(reportId: string, runId: string) {
    this.reportToRunMap.set(reportId, runId);
    this.runToReportMap.set(runId, reportId);
    console.log(`Mapping set: ${reportId} -> ${runId}`);
  }

  getRunId(reportId: string): string | undefined {
    return this.reportToRunMap.get(reportId);
  }

  getReportId(runId: string): string | undefined {
    return this.runToReportMap.get(runId);
  }

  removeMapping(reportId: string) {
    const runId = this.reportToRunMap.get(reportId);
    if (runId) {
      this.reportToRunMap.delete(reportId);
      this.runToReportMap.delete(runId);
      console.log(`Mapping removed: ${reportId} -> ${runId}`);
    }
  }

  // Debug için tüm mapping'leri listele
  getAllMappings() {
    return {
      reportToRun: Object.fromEntries(this.reportToRunMap),
      runToReport: Object.fromEntries(this.runToReportMap)
    };
  }
}

export const reportMappingService = ReportMappingService.getInstance();