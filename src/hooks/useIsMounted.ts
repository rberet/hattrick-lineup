import { useSyncExternalStore } from 'react';

const emptySubscribe = () => () => {};

/**
 * Returns true after the component has mounted on the client.
 * Uses useSyncExternalStore to avoid setState-in-effect issues.
 */
export function useIsMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,   // client snapshot
    () => false   // server snapshot
  );
}
