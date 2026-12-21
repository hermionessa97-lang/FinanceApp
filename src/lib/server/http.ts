import { NextResponse } from "next/server";
import { z } from "zod";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const json = <T>(data: T, status = 200) => NextResponse.json(data, { status });

type Context = { params: Promise<Record<string, string | string[] | undefined>> };

function sqliteCode(error: unknown): string {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.cause?.code ?? e?.code ?? "";
}

/** Gives every route the same `{ error, details? }` failure shape. */
export function route(handler: (request: Request, context: Context) => Promise<Response> | Response) {
  return async (request: Request, context: Context): Promise<Response> => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof HttpError) {
        return json({ error: error.message, details: error.details }, error.status);
      }
      if (error instanceof z.ZodError) {
        const issue = error.issues[0];
        const where = issue?.path.join(".");
        return json(
          { error: where ? `${where}: ${issue.message}` : issue?.message, details: error.issues },
          400,
        );
      }
      const code = sqliteCode(error);
      if (code === "SQLITE_CONSTRAINT_UNIQUE" || code === "SQLITE_CONSTRAINT_PRIMARYKEY") {
        return json({ error: "That entry already exists" }, 409);
      }
      console.error(error);
      return json({ error: "Something went wrong on the server" }, 500);
    }
  };
}

/** `optional` accepts an empty body; malformed JSON is always a 400. */
export async function readJson(request: Request, optional = false): Promise<unknown> {
  const text = await request.text();
  if (!text.trim()) {
    if (optional) return {};
    throw new HttpError(400, "Request body is required");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "Request body is not valid JSON");
  }
}

export async function readId(context: Context): Promise<number> {
  const id = Number((await context.params).id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, "Not found");
  return id;
}

export const searchParams = (request: Request) =>
  Object.fromEntries(new URL(request.url).searchParams);
