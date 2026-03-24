import { NextResponse } from "next/server";
import { deleteKey, getKeyById, updateKey } from "@/lib/apiKeysStore";

/**
 * @param {import("@/lib/apiKeysStore").ApiKeyRecord} r
 */
function toPublic(r) {
  return {
    id: r.id,
    name: r.name,
    keyPrefix: r.keyPrefix,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    disabled: r.disabled,
  };
}

/**
 * @param {{ params: Promise<{ id: string }> }} ctx
 */
export async function PATCH(request, ctx) {
  const { id } = await ctx.params;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  /** @type {{ name?: string, disabled?: boolean }} */
  const patch = {};
  if (body?.name !== undefined) {
    if (typeof body.name !== "string") {
      return NextResponse.json({ error: "name must be a string" }, { status: 400 });
    }
    const trimmed = body.name.trim();
    if (!trimmed || trimmed.length > 200) {
      return NextResponse.json(
        { error: "name must be 1–200 characters" },
        { status: 400 }
      );
    }
    patch.name = trimmed;
  }
  if (body?.disabled !== undefined) {
    if (typeof body.disabled !== "boolean") {
      return NextResponse.json({ error: "disabled must be boolean" }, { status: 400 });
    }
    patch.disabled = body.disabled;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json(
      { error: "Provide name and/or disabled" },
      { status: 400 }
    );
  }

  const existing = await getKeyById(id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await updateKey(id, patch);
  return NextResponse.json({ key: toPublic(updated) });
}

/**
 * @param {{ params: Promise<{ id: string }> }} ctx
 */
export async function DELETE(_request, ctx) {
  const { id } = await ctx.params;
  const ok = await deleteKey(id);
  if (!ok) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return new NextResponse(null, { status: 204 });
}
