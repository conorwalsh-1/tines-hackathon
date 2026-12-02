"use client";
import { OrgHeader } from "@/components/org/OrgHeader";
import { EventWizard } from "@/components/org/EventWizard";

export default function NewEvent() {
  return (
    <div className="min-h-dvh text-[#111827]">
      <OrgHeader back={{ href: "/dashboard", label: "Events" }} />
      <EventWizard />
    </div>
  );
}
