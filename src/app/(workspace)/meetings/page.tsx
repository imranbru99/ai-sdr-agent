import type { Metadata } from "next";
import { MeetingsDesk } from "@/components/desk/meetings";

export const metadata: Metadata = { title: "Meetings" };

export default async function MeetingsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  return <MeetingsDesk query={await searchParams} />;
}
