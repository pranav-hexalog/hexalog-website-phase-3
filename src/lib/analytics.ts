export type AnalyticsEvent =
  | { name: "faq_feedback"; questionId: string; helpful: boolean }
  | { name: "faq_search"; query: string; results: number }
  | { name: "glossary_search"; query: string; results: number };

/**
 * Analytics hook. Wire this up to GA / PostHog / Segment later — for now it
 * dispatches a DOM event (`hexalog:analytics`) and logs in development.
 */
export function track(event: AnalyticsEvent): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("hexalog:analytics", { detail: event }));
  if (process.env.NODE_ENV === "development") {
    console.debug("[analytics]", event);
  }
}
