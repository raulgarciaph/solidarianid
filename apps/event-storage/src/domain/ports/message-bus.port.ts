// structure for sending messages to a message bus

export interface MessageBusPort {
  publish(topic: string, data: Record<string, unknown>): Promise<void>;
}
