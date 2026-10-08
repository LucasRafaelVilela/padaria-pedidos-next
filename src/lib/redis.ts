import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";
import { config } from "@/lib/config";

let _redis: Redis | null = null;

export function getRedis(): Redis {
  if (_redis === null) {
    _redis = new Redis({
      url: config.redis.getUrl(),
      token: config.redis.getToken(),
    });
  }
  return _redis;
}

// Rate limits — nomes espelham os throttles do Laravel original.
export const rateLimiters = {
  login: () =>
    new Ratelimit({
      redis: getRedis(),
      limiter: Ratelimit.slidingWindow(10, "1 m"),
      prefix: "rl:login",
    }),
  webhook: () =>
    new Ratelimit({
      redis: getRedis(),
      limiter: Ratelimit.slidingWindow(120, "1 m"),
      prefix: "rl:webhook",
    }),
} as const;
