import "server-only";
import { error, isAppClient, sameOrigin } from "./http";
import { currentUser, type SessionUser } from "./session";

type Handler = (request: Request, user: SessionUser) => Promise<Response>;

/** Wraps a route: same-origin check for writes, signed-in user, and no internal details on failure. */
export function withUser(handler: Handler) {
  return async (request: Request): Promise<Response> => {
    if (request.method !== "GET" && !sameOrigin(request) && !isAppClient(request)) return error("origin", 403);
    try {
      const user = await currentUser();
      if (!user) return error("unauthorized", 401);
      return await handler(request, user);
    } catch (err) {
      console.error("account api error", (err as Error).message);
      return error("server", 500);
    }
  };
}

export function withErrors(handler: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    if (request.method !== "GET" && !sameOrigin(request) && !isAppClient(request)) return error("origin", 403);
    try {
      return await handler(request);
    } catch (err) {
      console.error("account api error", (err as Error).message);
      return error("server", 500);
    }
  };
}
