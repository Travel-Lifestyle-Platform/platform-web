import { registerOTel } from "@vercel/otel";

/**
 * ADR-026: server-side traces over OTLP to the dev LGTM pod, only when the cluster sets OTEL_EXPORTER_OTLP_ENDPOINT.
 * Calls to the gateway carry the trace on (traceparent), so one page load is one trace across the services.
 */
export function register() {
  if (!process.env.OTEL_EXPORTER_OTLP_ENDPOINT) return;
  registerOTel({
    serviceName: "platform-web",
    instrumentationConfig: { fetch: { propagateContextUrls: process.env.GATEWAY_URL ? [process.env.GATEWAY_URL] : [] } },
  });
}
