import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import Discuss from "@/models/Discuss";
import { requireAdmin, isNextResponse } from "@/lib/requireAdmin";
import { createAdminLog } from "@/lib/adminLog";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const payload = requireAdmin(req);
    if (isNextResponse(payload)) return payload;
    const { id } = await params;
    const body = await req.json();
    const post = await Discuss.findByIdAndUpdate(id, body, { new: true, runValidators: true });
    if (!post) return NextResponse.json({ message: "Post not found" }, { status: 404 });
    await createAdminLog({
      adminId: payload.id,
      action: typeof body.status === "string" ? `POST_${body.status.toUpperCase()}` : "POST_UPDATED",
      targetResource: "Discuss Post",
      targetId: id,
      details: typeof body.status === "string" ? `Post status set to ${post.status}.` : "Discuss post updated.",
    });
    return NextResponse.json(post);
  } catch (err: unknown) {
    return NextResponse.json({ message: err instanceof Error ? err.message : "Server error" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const payload = requireAdmin(req);
    if (isNextResponse(payload)) return payload;
    const { id } = await params;
    const post = await Discuss.findByIdAndDelete(id);
    if (!post) return NextResponse.json({ message: "Post not found" }, { status: 404 });
    await createAdminLog({
      adminId: payload.id,
      action: "POST_DELETED",
      targetResource: "Discuss Post",
      targetId: id,
      details: "Discuss post deleted.",
    });
    return NextResponse.json({ message: "Post deleted" });
  } catch (err: unknown) {
    return NextResponse.json({ message: err instanceof Error ? err.message : "Server error" }, { status: 400 });
  }
}
