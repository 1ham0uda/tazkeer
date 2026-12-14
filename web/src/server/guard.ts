import "server-only";
import { error, isAppClient, sameOrigin } from "./http";
import { apiAccess } from "./flags";
import { currentUser, type SessionUser } from "./session";
import { recordApi, recordError } from "./telemetry";

type Handler = (request: Request, user: SessionUser) => Promise<Response>;

/** Times the request and records route, status and duration (ADR 0025). */
function tracked(request: Request, t0: number, res: Response): Response {
  recordApi(new URL(request.url).pathname, res.status, Date.now() - t0);
  return res;
}

/**
 * Maintenance mode and feature flags for API paths (the proxy only covers
 * pages). Returns null when the request may proceed.
 */
async function blocked(request: Request): Promise<Response | null> {
  const access = await apiAccess(new URL(request.url).pathname);
  return access ? error(access.code, access.status) : null;
}

/** Wraps a route: same-origin check for writes, signed-in user, and no internal details on failure. */
export function withUser(handler: Handler) {
  return async (request: Request): Promise<Response> => {
    const t0 = Date.now();
    if (request.method !== "GET" && !sameOrigin(request) && !isAppClient(request)) return tracked(request, t0, error("origin", 403));
    try {
      const denied = await blocked(request);
      if (denied) return tracked(request, t0, denied);
      const user = await currentUser();
      if (!user) return tracked(request, t0, error("unauthorized", 401));
      return tracked(request, t0, await handler(request, user));
    } catch (err) {
      console.error("account api error", (err as Error).message);
      recordError("server", new URL(request.url).pathname, (err as Error).message);
      return tracked(request, t0, error("server", 500));
    }
  };
}

export function withErrors(handler: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    const t0 = Date.now();
    if (request.method !== "GET" && !sameOrigin(request)) return tracked(request, t0, error("origin", 403));
    try {
      const denied = await blocked(request);
      if (denied) return tracked(request, t0, denied);
      return tracked(request, t0, await handler(request));
    } catch (err) {
      console.error("account api error", (err as Error).message);
      recordError("server", new URL(request.url).pathname, (err as Error).message);
      return tracked(request, t0, error("server", 500));
    }
  };
}
