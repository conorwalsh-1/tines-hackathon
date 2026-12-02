"use client";
import { useParams } from "@/lib/params";
import { InviteClient } from "./InviteClient";

export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  return <InviteClient token={token} />;
}
