import {
  type DomainEvent,
  type HandleEvent,
  addEventListener,
} from "@overbookd/domain-events";
import { useOidcUtils } from "./useOidcUtils";

let sharedSource: EventSource | null = null;

function openSharedSource(): EventSource {
  if (sharedSource && sharedSource.readyState !== EventSource.CLOSED) {
    return sharedSource;
  }
  const config = useRuntimeConfig();
  const url = new URL(`${config.public.apiURL}/live-notifications/stream`);

  const { userAccessToken } = useOidcUtils();
  url.searchParams.append("token", userAccessToken.value ?? "");
  sharedSource = new EventSource(url.href);
  return sharedSource;
}

export function useLiveNotification() {
  function listen<T extends DomainEvent["type"]>(
    type: T,
    handler: HandleEvent<T>,
  ): void {
    // live events happen in the current edition only
    if (useEditionStore().isBrowsingPastEdition) return;
    addEventListener(openSharedSource(), type, handler);
  }

  function stopListening(): void {
    if (!sharedSource) return;
    sharedSource.close();
    sharedSource = null;
  }

  return { listen, stopListening };
}
