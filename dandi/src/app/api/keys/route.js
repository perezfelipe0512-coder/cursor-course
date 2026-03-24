import { NextResponse } from "next/server";
import { createKey, generateApiKey, listKeys } from "@/lib/apiKeysStore";

/**
 * Public shape returned to clients (no hash).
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

export async function GET() {
  const keys = await listKeys();
  return NextResponse.json({ keys: keys.map(toPublic) });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 200) {
    return NextResponse.json(
      { error: "name is required and must be at most 200 characters" },
      { status: 400 }
    );
  }

  const plaintext = generateApiKey();
  const { record } = await createKey({ name, plaintext });

  return NextResponse.json(
    {
      secret: plaintext,
      key: toPublic(record),
    },
    { status: 201 }
  );
}
