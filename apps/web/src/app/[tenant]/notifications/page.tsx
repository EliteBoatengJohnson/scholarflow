import { notFound } from "next/navigation";
import { NotificationTemplateView } from "@/components/notifications/NotificationTemplateView";
import { api } from "@/lib/api";

interface NotificationsPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function NotificationsPage({
  params,
}: NotificationsPageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const initialTemplates = await api.events.listNotificationTemplates(
    activeTenant.id
  );

  return <NotificationTemplateView initialTemplates={initialTemplates} />;
}
