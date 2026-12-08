/*
 * This interface represents the response received after publishing an event to the event store.
 */
export interface IEventOnPublish {
  status: boolean;
  nextExpectedRevision: number;
  position: {
    commit: number;
    prepare: number;
  };
}
