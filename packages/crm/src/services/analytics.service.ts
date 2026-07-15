import { defaultConnector, type DataConnector } from '@crm/database';

export class AnalyticsService {
  private repo;
  constructor(connector?: DataConnector) {
    this.repo = connector?.analytics || defaultConnector.analytics;
  }

  async getDashboard(tenantId: number) {
    return this.repo.getAnalytics(tenantId);
  }
}

export const analyticsService = new AnalyticsService();
