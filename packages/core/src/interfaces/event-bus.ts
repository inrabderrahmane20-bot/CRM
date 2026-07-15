export interface EventBus {
  emit<T>(eventType: string, data: T, metadata?: Record<string, unknown>): void;
  on<T>(eventType: string, handler: (data: T, metadata?: Record<string, unknown>) => Promise<void> | void): void;
  off(eventType: string, handler: Function): void;
}
