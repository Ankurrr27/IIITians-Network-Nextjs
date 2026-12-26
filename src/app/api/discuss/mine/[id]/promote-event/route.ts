import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import connectDB from "@/lib/mongoose";
import Discuss from "@/models/Discuss";
import DiscussAccount from "@/models/DiscussAccount";
import Event from "@/models/Event";

function getAccountId(req: NextRequest) {
  const authorization = req.headers.get("authorization") || "";
  if (!authorization.startsWith("Bearer ")) return null;
  try {
    const decoded = jwt.verify(authorization.slice(7), process.env.JWT_SECRET || "") as { id?: string; kind?: string };
    return decoded.kind === "discuss_account" ? decoded.id || null : null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const accountId = getAccountId(req);
    if (!accountId) return NextResponse.json({ message: "Club account login required." }, { status: 401 });

    const account = await DiscussAccount.findById(accountId);
    if (!account) return NextResponse.json({ message: "Club account not found." }, { status: 404 });
    if (!account.isAuthorized) return NextResponse.json({ message: "Your club account must be approved first." }, { status: 403 });

    const { id } = await params;
    const post = await Discuss.findOne({ _id: id, account: accountId });
    if (!post) return NextResponse.json({ message: "Discuss post not found." }, { status: 404 });

    const existing = await Event.findOne({ sourceDiscussPostId: post._id });
    if (existing) return NextResponse.json({ message: "This Discuss post is already linked to an event." }, { status: 409 });

    const body = await req.json().catch(() => ({})) as { date?: string };
    const date = body.date || (post.eventDate ? new Date(post.eventDate).toISOString().slice(0, 10) : "");
    if (!date) return NextResponse.json({ message: "An event date is required." }, { status: 400 });

    const event = await Event.create({
      title: post.title,
      description: post.description,
      date,
      collegeName: account.collegeName,
      clubName: account.clubName,
      link: post.actionLink || "",
      banner: post.banner?.url ? post.banner : post.photos?.[0],
      sourceDiscussPostId: post._id,
      status: "pending",
      submittedByEmail: account.email,
      submittedByName: account.clubName,
    });

    return NextResponse.json({ event, message: "Event submitted for approval." }, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Could not promote post to event." }, { status: 400 });
  }
}
