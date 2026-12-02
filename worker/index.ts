import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";
import { applySecurityHeaders, BODY_LIMITS, checkDeclaredSize, createContentSecurityPolicy, isAdminPath, requestErrorResponse, requireSameOrigin } from "../lib/request-security.mjs";

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const path = new URL(request.url).pathname;
    const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))));
    const policy = createContentSecurityPolicy(nonce);
    try {
      if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method) && (isAdminPath(path) || path === "/api/prayer")) {
        requireSameOrigin(request);
        checkDeclaredSize(request, path === "/api/admin/upload" ? BODY_LIMITS.upload : path === "/api/prayer" ? BODY_LIMITS.prayer : BODY_LIMITS.admin);
      }
      // Vinext uses this request CSP to nonce its own inline hydration scripts.
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set("Content-Security-Policy", policy);
      request = new Request(request, { headers: requestHeaders });
      let binding = ctx.props?.CONNECTORS;
      // Local preview emulates the same request-scoped capability. This branch and
      // the auxiliary service binding are absent from production builds.
      if (import.meta.env.DEV && !binding && env.CONNECTORS) {
        const preview = env.CONNECTORS;
        const expiresAt = Date.now() + 60_000;
        binding = {
          async getContext() {
            if (Date.now() >= expiresAt) return { status: "request_context_expired" };
            return preview.getContext?.() ?? { status: "binding_unavailable" };
          },
          async invoke(connectorId, actionName, args) {
            if (Date.now() >= expiresAt) {
              return { status: "request_context_expired", message: "This request has expired. Please try again." };
            }
            return preview.invoke(connectorId, actionName, args);
          },
        };
      }
      const response = await runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
      return applySecurityHeaders(response, path, policy);
    } catch (error) {
      return applySecurityHeaders(requestErrorResponse(error), path, policy);
    }
  },
};

export default worker;
