import { NextResponse } from "next/server";
import { getInventoryPreview } from "@/lib/inventory-preview";

export async function GET() {
  return NextResponse.json(getInventoryPreview());
}
