import type { Metadata } from "next";
import { MeetingsDesk } from "@/components/desk/meetings";

export const metadata: Metadata = { title: "Admin meetings" };

export default async function AdminMeetingsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  return <MeetingsDesk query={await searchParams} returnTo="admin" />;
}
