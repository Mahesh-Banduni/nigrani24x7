import type { Context } from "hono";
import type { z } from "zod";
import { uuidSchema } from "@nigrani24x7/shared";

export async function parseJsonBody<T extends z.ZodTypeAny>(
  c: Context,
  schema: T
): Promise<
  | { ok: true; data: z.infer<T> }
  | { ok: false; response: Response }
> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    return {
      ok: false,
      response: c.json({ error: "Invalid JSON body" }, 400),
    };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      response: c.json(
        {
          error: "Validation failed",
          issues: parsed.error.flatten().fieldErrors,
        },
        400
      ),
    };
  }

  return { ok: true, data: parsed.data };
}

export function parseQuery<T extends z.ZodTypeAny>(
  c: Context,
  schema: T
):
  | { ok: true; data: z.infer<T> }
  | { ok: false; response: Response } {
  const raw = c.req.query();
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      response: c.json(
        {
          error: "Invalid query parameters",
          issues: parsed.error.flatten().fieldErrors,
        },
        400
      ),
    };
  }
  return { ok: true, data: parsed.data };
}

export function parseUuidParam(
  c: Context,
  paramName: string
): { ok: true; value: string } | { ok: false; response: Response } {
  const value = c.req.param(paramName);
  const parsed = uuidSchema.safeParse(value);
  if (!parsed.success) {
    return {
      ok: false,
      response: c.json({ error: `Invalid ${paramName}` }, 400),
    };
  }
  return { ok: true, value: parsed.data };
}
