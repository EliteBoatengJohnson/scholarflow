import { simulateLatency } from "../client";
import type { NotificationTemplate, SchoolEvent } from "../types";

const INITIAL_EVENTS: SchoolEvent[] = [
  {
    id: "cal_01",
    tenantId: "ten_oakridge_01",
    title: "Staff Meeting & Curriculum Sync",
    description:
      "Monthly department alignment for Term 2 instructional goals and lab readiness.",
    date: "2026-12-04",
    startTime: "09:00 AM",
    endTime: "10:30 AM",
    location: "Conference Room B",
    audience: "All Faculty & Department Heads",
    category: "Admin",
  },
  {
    id: "cal_02",
    tenantId: "ten_oakridge_01",
    title: "Field Trip: Science Museum",
    description:
      "Guided astrophysics and robotics exhibition visit for STEM scholars.",
    date: "2026-12-08",
    startTime: "08:30 AM",
    endTime: "02:30 PM",
    location: "Museum of Science, Downtown",
    audience: "Grades 10 to 11",
    category: "Extracurricular",
  },
  {
    id: "cal_03",
    tenantId: "ten_oakridge_01",
    title: "Final Exam Period",
    description:
      "The final assessment period for the term. All specialized rooms are reserved. Attendance is mandatory for faculty.",
    date: "2026-12-09",
    startTime: "08:30 AM",
    endTime: "03:00 PM",
    location: "Main Hall & Laboratory",
    audience: "Grades 9 to 12",
    category: "Academic",
    isHighlight: true,
  },
  {
    id: "cal_04",
    tenantId: "ten_oakridge_01",
    title: "Mid-Term Break",
    description:
      "Campus-wide mid-term recess for students and faculty. Administrative offices remain open half-day.",
    date: "2026-12-10",
    startTime: "All Day",
    endTime: "All Day",
    location: "Campus Closed",
    audience: "All Students & Staff",
    category: "Holiday",
  },
  {
    id: "cal_05",
    tenantId: "ten_oakridge_01",
    title: "Parent-Teacher Meeting",
    description:
      "Individual progress reviews and semester report card walkthroughs with homeroom tutors.",
    date: "2026-12-12",
    startTime: "04:00 PM",
    endTime: "07:00 PM",
    location: "Virtual Conference & Main Hall",
    audience: "Parents & Homeroom Faculty",
    category: "Admin",
  },
  {
    id: "cal_06",
    tenantId: "ten_oakridge_01",
    title: "Annual Sports Day",
    description:
      "Inter-house track, field, and team relays at the Olympic Stadium Complex.",
    date: "2026-12-15",
    startTime: "09:00 AM",
    endTime: "04:00 PM",
    location: "Main Stadium",
    audience: "All Grade Levels (G1–G12)",
    category: "Extracurricular",
  },
  {
    id: "cal_07",
    tenantId: "ten_oakridge_01",
    title: "Founder's Holiday",
    description:
      "Commemorative holiday celebrating the academy's founding heritage.",
    date: "2026-12-22",
    startTime: "All Day",
    endTime: "All Day",
    location: "Campus Closed",
    audience: "School-Wide",
    category: "Holiday",
  },
  {
    id: "cal_08",
    tenantId: "ten_oakridge_01",
    title: "Annual Founders Showcase",
    description:
      "Keynote address, academic honors ceremony, and robotics student exhibition.",
    date: "2026-12-28",
    startTime: "09:00 AM",
    endTime: "02:00 PM",
    location: "Main Auditorium",
    audience: "Students, Parents & Alumni",
    category: "Academic",
  },
];

const INITIAL_TEMPLATES: NotificationTemplate[] = [
  {
    id: "tpl_sports",
    tenantId: "ten_oakridge_01",
    title: "Annual Sports Day 2026",
    eventDateTime: "2026-12-15T09:00",
    location: "Olympic Stadium Complex",
    body: "Join us for the most anticipated event of the academic year! Students from all houses will compete in various track and field events. Please remember to wear your house colors and bring a water bottle.",
    audiences: ["All Grade Levels (G1–G12)", "Faculty & Staff Members"],
    channels: { email: true, sms: false, push: true },
    updatedAt: "2026-12-20",
  },
  {
    id: "tpl_ptm",
    tenantId: "ten_oakridge_01",
    title: "Term 2 Parent-Teacher Conference",
    eventDateTime: "2026-12-12T16:00",
    location: "Curator Hall & Zoom",
    body: "We invite all parents and guardians to review Term 2 academic milestones and attendance trends with homeroom advisors. Please confirm your 15-minute slot via the RSVP button below.",
    audiences: ["All Grade Levels (G1–G12)"],
    channels: { email: true, sms: true, push: true },
    updatedAt: "2026-12-18",
  },
];

const eventStore: SchoolEvent[] = [...INITIAL_EVENTS];
const templateStore: NotificationTemplate[] = [...INITIAL_TEMPLATES];

function ensureTenantEvents(tenantId: string): SchoolEvent[] {
  const existing = eventStore.filter((e) => e.tenantId === tenantId);
  if (existing.length > 0) return existing;
  return INITIAL_EVENTS.map((e) => ({ ...e, tenantId }));
}

function ensureTenantTemplates(tenantId: string): NotificationTemplate[] {
  const existing = templateStore.filter((t) => t.tenantId === tenantId);
  if (existing.length > 0) return existing;
  return INITIAL_TEMPLATES.map((t) => ({ ...t, tenantId }));
}

export const eventService = {
  async listEvents(
    tenantId: string,
    params: { category?: string; search?: string } = {}
  ): Promise<SchoolEvent[]> {
    await simulateLatency(160);
    const { category = "ALL", search = "" } = params;
    const query = search.trim().toLowerCase();

    return ensureTenantEvents(tenantId).filter((evt) => {
      if (
        category !== "ALL" &&
        evt.category.toLowerCase() !== category.toLowerCase()
      ) {
        return false;
      }
      if (!query) return true;
      return (
        evt.title.toLowerCase().includes(query) ||
        evt.description.toLowerCase().includes(query) ||
        evt.location.toLowerCase().includes(query) ||
        evt.category.toLowerCase().includes(query)
      );
    });
  },

  async createEvent(
    tenantId: string,
    input: Omit<SchoolEvent, "id" | "tenantId">
  ): Promise<SchoolEvent> {
    await simulateLatency(200);
    const created: SchoolEvent = {
      ...input,
      id: `cal_${Date.now()}`,
      tenantId,
    };
    eventStore.push(created);
    return created;
  },

  async deleteEvent(tenantId: string, eventId: string): Promise<boolean> {
    await simulateLatency(140);
    const idx = eventStore.findIndex(
      (e) => e.tenantId === tenantId && e.id === eventId
    );
    if (idx === -1) return false;
    eventStore.splice(idx, 1);
    return true;
  },

  async listNotificationTemplates(
    tenantId: string
  ): Promise<NotificationTemplate[]> {
    await simulateLatency(140);
    return ensureTenantTemplates(tenantId);
  },

  async saveNotificationTemplate(
    tenantId: string,
    input: Omit<NotificationTemplate, "id" | "tenantId" | "updatedAt"> & {
      id?: string;
    }
  ): Promise<NotificationTemplate> {
    await simulateLatency(200);
    const now = new Date().toISOString().slice(0, 10);

    if (input.id) {
      const idx = templateStore.findIndex(
        (t) => t.tenantId === tenantId && t.id === input.id
      );
      if (idx >= 0) {
        templateStore[idx] = {
          ...templateStore[idx],
          ...input,
          id: input.id,
          tenantId,
          updatedAt: now,
        };
        return templateStore[idx];
      }
    }

    const created: NotificationTemplate = {
      ...input,
      id: `tpl_${Date.now()}`,
      tenantId,
      updatedAt: now,
    };
    templateStore.unshift(created);
    return created;
  },
};
