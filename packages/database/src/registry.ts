import { MariaDBConnector, type DataConnector } from './connector';

const registry = new Map<number, DataConnector>();
const defaultConnector = new MariaDBConnector();

export function getConnector(tenantId: number): DataConnector {
  return registry.get(tenantId) || defaultConnector;
}

export function setConnector(tenantId: number, connector: DataConnector): void {
  registry.set(tenantId, connector);
}
