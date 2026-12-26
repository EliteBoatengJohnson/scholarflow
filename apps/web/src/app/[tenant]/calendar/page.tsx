import { notFound } from "next/navigation";
import { SchoolCalendarView } from "@/components/calendar/SchoolCalendarView";
import { api } from "@/lib/api";

interface CalendarPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function CalendarPage({ params }: CalendarPageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const initialEvents = await api.events.listEvents(activeTenant.id);

  return <SchoolCalendarView initialEvents={initialEvents} />;
}
