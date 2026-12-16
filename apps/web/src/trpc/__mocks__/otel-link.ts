import type { TRPCLink } from '@trpc/client';
import type { AnyRouter } from '@trpc/server';

// Used in Storybook, where the OpenTelemetry API bundled with Next can't load

export function otelLink<TRouter extends AnyRouter>(): TRPCLink<TRouter> {
  return () =>
    ({ next, op }) =>
      next(op);
}

// Stories have no API to answer, so a mutation stays pending
export function createMutationFetch(): () => Promise<Response> {
  return () => new Promise(() => {});
}
