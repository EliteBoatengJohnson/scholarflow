"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileEdit,
  ImagePlus,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Monitor,
  Plus,
  Send,
  Smartphone,
  Users,
  X,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { FadeIn, PageTransition, SlideOver } from "@/components/motion";
import { FAST_TRANSITION } from "@/components/motion/presets";
import { api, type NotificationTemplate } from "@/lib/api";
import { cn } from "@/lib/utils";

export interface NotificationTemplateViewProps {
  initialTemplates: NotificationTemplate[];
}

const DEFAULT_SEGMENTS = [
  "All Grade Levels (G1–G12)",
  "Faculty & Staff Members",
  "Student Council",
  "Sports Teams",
];

function formatPreviewDateTime(iso: string): string {
  if (!iso) return "Sat, Dec 15 • 09:00 AM";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

export function NotificationTemplateView({
  initialTemplates,
}: NotificationTemplateViewProps) {
  const { tenant } = useTenant();
  const imageInputRef = useRef<HTMLInputElement>(null);

  const first = initialTemplates[0];
  const [templates, setTemplates] =
    useState<NotificationTemplate[]>(initialTemplates);
  const [activeId, setActiveId] = useState<string | undefined>(first?.id);

  // Editable fields
  const [title, setTitle] = useState(
    first?.title ?? "Annual Sports Day 2026"
  );
  const [eventDateTime, setEventDateTime] = useState(
    first?.eventDateTime ?? "2026-12-15T09:00"
  );
  const [location, setLocation] = useState(
    first?.location ?? "Olympic Stadium Complex"
  );
  const [body, setBody] = useState(
    first?.body ??
      "Join us for the most anticipated event of the academic year! Students from all houses will compete in various track and field events. Please remember to wear your house colors and bring a water bottle."
  );
  const [headerImageUrl, setHeaderImageUrl] = useState<string | undefined>(
    first?.headerImageUrl
  );

  // Audience segments & channels
  const [segments, setSegments] = useState<string[]>(DEFAULT_SEGMENTS);
  const [selectedAudiences, setSelectedAudiences] = useState<string[]>(
    first?.audiences ?? ["Faculty & Staff Members"]
  );
  const [customSegment, setCustomSegment] = useState("");
  const [addingSegment, setAddingSegment] = useState(false);

  const [channels, setChannels] = useState(
    first?.channels ?? { email: true, sms: false, push: true }
  );

  // Preview mode & status
  const [previewMode, setPreviewMode] = useState<"mobile" | "desktop">(
    "mobile"
  );
  const [isSaving, setIsSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleTime, setScheduleTime] = useState("2026-12-14T08:00");

  const showBanner = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 3200);
  };

  const loadTemplate = (tpl: NotificationTemplate) => {
    setActiveId(tpl.id);
    setTitle(tpl.title);
    setEventDateTime(tpl.eventDateTime);
    setLocation(tpl.location);
    setBody(tpl.body);
    setHeaderImageUrl(tpl.headerImageUrl);
    setSelectedAudiences(tpl.audiences);
    setChannels(tpl.channels);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setHeaderImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleAudience = (seg: string) => {
    setSelectedAudiences((prev) =>
      prev.includes(seg) ? prev.filter((s) => s !== seg) : [...prev, seg]
    );
  };

  const handleAddSegment = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customSegment.trim();
    if (!cleaned) return;
    if (!segments.includes(cleaned)) {
      setSegments((prev) => [...prev, cleaned]);
    }
    if (!selectedAudiences.includes(cleaned)) {
      setSelectedAudiences((prev) => [...prev, cleaned]);
    }
    setCustomSegment("");
    setAddingSegment(false);
  };

  const handleSaveTemplate = async () => {
    setIsSaving(true);
    try {
      const saved = await api.events.saveNotificationTemplate(tenant.id, {
        id: activeId,
        title: title.trim() || "Untitled Event Alert",
        eventDateTime,
        location,
        body,
        headerImageUrl,
        audiences: selectedAudiences,
        channels,
      });
      setActiveId(saved.id);
      setTemplates((prev) => {
        const exists = prev.some((t) => t.id === saved.id);
        return exists
          ? prev.map((t) => (t.id === saved.id ? saved : t))
          : [saved, ...prev];
      });
      showBanner(`Saved "${saved.title}" to ${tenant.shortName} templates.`);
    } finally {
      setIsSaving(false);
    }
  };

  const enabledChannelNames = [
    channels.email && "Email",
    channels.sms && "SMS",
    channels.push && "Push",
  ].filter(Boolean) as string[];

  const handleSendNow = () => {
    if (enabledChannelNames.length === 0) {
      showBanner("Enable at least one delivery channel (Email, SMS, or Push).");
      return;
    }
    showBanner(
      `Dispatched "${title || "Event Alert"}" via ${enabledChannelNames.join(", ")} to ${selectedAudiences.length || 1} audience segment(s).`
    );
  };

  return (
    <PageTransition className="space-y-8 max-w-[1440px] mx-auto">
      {/* Header (Matches Stitch #19) */}
      <FadeIn>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs font-bold text-on-surface-variant mb-2"
            >
              <span>Templates</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-primary">New Event Notification</span>
            </nav>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-primary tracking-tight">
              Event Notification Template
            </h1>
            <p className="text-on-surface-variant max-w-xl mt-1 font-medium">
              Curate professional event alerts for {tenant.shortName} students,
              parents, and faculty. Draft, preview, and deploy across channels.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSaveTemplate()}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-pill bg-surface-container-lowest hover:bg-surface-container-low text-primary font-bold text-sm shadow-ambient active:scale-95 transition-all"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save as Template</span>
            </button>

            <button
              type="button"
              onClick={() => setScheduleOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-pill bg-secondary-container text-on-secondary-container font-bold text-sm shadow-md hover:brightness-105 active:scale-95 transition-all"
            >
              <Clock className="w-4 h-4" />
              <span>Schedule</span>
            </button>

            <button
              type="button"
              onClick={handleSendNow}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-pill bg-primary hover:bg-primary-hover text-on-primary font-bold text-sm shadow-lg shadow-primary/20 active:scale-95 transition-all"
            >
              <Send className="w-4 h-4" />
              <span>Send Now</span>
            </button>
          </div>
        </div>
      </FadeIn>

      {/* Saved Templates Switcher & Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-on-surface-variant">
            Saved Templates:
          </span>
          {templates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => loadTemplate(tpl)}
              className={cn(
                "px-3.5 py-1.5 rounded-pill text-xs font-bold transition-colors",
                activeId === tpl.id
                  ? "bg-primary-fixed text-on-primary-fixed"
                  : "bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container"
              )}
            >
              {tpl.title}
            </button>
          ))}
        </div>

        <AnimatePresence>
          {statusBanner && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={FAST_TRANSITION}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-pill bg-success-container text-on-success-container text-xs font-bold shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{statusBanner}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Main 12-Col Split Workspace: Editor (7 cols) + Live Preview (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Editor Panel */}
        <section className="lg:col-span-7 space-y-6">
          <div className="bg-surface-container-lowest p-6 sm:p-8 rounded-3xl shadow-ambient space-y-6">
            <h2 className="text-lg font-extrabold text-primary flex items-center gap-2">
              <FileEdit className="w-5 h-5" />
              <span>Notification Details</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-on-surface-variant mb-2">
                  Event Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Annual Sports Day 2026"
                  className="w-full px-5 py-3.5 rounded-2xl bg-surface-container text-sm font-semibold text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-2">
                  Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={eventDateTime}
                  onChange={(e) => setEventDateTime(e.target.value)}
                  className="w-full px-5 py-3.5 rounded-2xl bg-surface-container text-sm font-semibold text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-2">
                  Location
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Main Stadium or Zoom Link"
                  className="w-full px-5 py-3.5 rounded-2xl bg-surface-container text-sm font-semibold text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none transition-all"
                />
              </div>

              {/* Header Image Dropzone */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-on-surface-variant mb-2">
                  Header Image
                </label>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                {headerImageUrl ? (
                  <div className="relative rounded-2xl overflow-hidden h-40 group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={headerImageUrl}
                      alt="Notification header"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setHeaderImageUrl(undefined)}
                      aria-label="Remove header image"
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-on-surface/75 text-white flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="w-full border-2 border-dashed border-outline-variant/60 rounded-2xl p-8 flex flex-col items-center justify-center gap-2 bg-surface-container-low/50 hover:bg-primary-fixed/15 transition-colors"
                  >
                    <ImagePlus className="w-8 h-8 text-outline" />
                    <p className="text-xs font-bold text-primary">
                      Click to upload header banner
                    </p>
                    <p className="text-[11px] text-on-surface-variant">
                      Recommended size: 1200 × 600px (Max 5MB)
                    </p>
                  </button>
                )}
              </div>

              {/* Description / Body */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-on-surface-variant mb-2">
                  Description / Body Text
                </label>
                <textarea
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Describe the event details, rules, and what to bring..."
                  className="w-full px-5 py-4 rounded-2xl bg-surface-container text-sm font-medium text-on-surface leading-relaxed focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none transition-all resize-none"
                />
              </div>
            </div>
          </div>

          {/* Target Audience + Delivery Channels */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Target Audience */}
            <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient space-y-4">
              <h3 className="text-base font-extrabold text-primary flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>Target Audience</span>
              </h3>

              <div className="space-y-2.5">
                {segments.map((seg) => {
                  const checked = selectedAudiences.includes(seg);
                  return (
                    <button
                      key={seg}
                      type="button"
                      onClick={() => toggleAudience(seg)}
                      className={cn(
                        "w-full px-4 py-3 rounded-2xl flex items-center justify-between text-xs font-bold transition-colors",
                        checked
                          ? "bg-primary-fixed/50 text-on-primary-fixed"
                          : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                      )}
                    >
                      <span>{seg}</span>
                      <span
                        className={cn(
                          "w-5 h-5 rounded-md flex items-center justify-center transition-colors",
                          checked
                            ? "bg-primary text-on-primary"
                            : "border border-outline-variant bg-surface-container-lowest"
                        )}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {addingSegment ? (
                <form onSubmit={handleAddSegment} className="flex gap-2">
                  <input
                    autoFocus
                    value={customSegment}
                    onChange={(e) => setCustomSegment(e.target.value)}
                    placeholder="Segment name..."
                    className="flex-1 px-3 py-2 rounded-xl bg-surface-container text-xs font-semibold outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
                  >
                    Add
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingSegment(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-primary hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Segment</span>
                </button>
              )}
            </div>

            {/* Delivery Channels (Email / SMS / Push) */}
            <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient space-y-4">
              <h3 className="text-base font-extrabold text-primary flex items-center gap-2">
                <Bell className="w-4 h-4" />
                <span>Delivery Channels</span>
              </h3>

              <div className="space-y-3">
                {(
                  [
                    {
                      key: "email",
                      label: "Email Notification",
                      sub: "Formatted institutional email",
                      icon: Mail,
                      well: "bg-primary-fixed text-primary",
                    },
                    {
                      key: "sms",
                      label: "SMS Alert",
                      sub: "Direct parent text dispatch",
                      icon: MessageSquare,
                      well: "bg-tertiary-fixed text-on-tertiary-fixed",
                    },
                    {
                      key: "push",
                      label: "Push Notification",
                      sub: "Mobile parent & student app",
                      icon: Smartphone,
                      well: "bg-secondary-fixed text-secondary",
                    },
                  ] as const
                ).map((ch) => {
                  const Icon = ch.icon;
                  const enabled = channels[ch.key];
                  return (
                    <div
                      key={ch.key}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-container-low/70"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            "w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
                            ch.well
                          )}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-on-surface truncate">
                            {ch.label}
                          </p>
                          <p className="text-[11px] text-on-surface-variant truncate">
                            {ch.sub}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={`Toggle ${ch.label}`}
                        onClick={() =>
                          setChannels((prev) => ({
                            ...prev,
                            [ch.key]: !prev[ch.key],
                          }))
                        }
                        className={cn(
                          "w-11 h-6 rounded-full p-0.5 transition-colors shrink-0",
                          enabled
                            ? "bg-primary"
                            : "bg-surface-container-highest"
                        )}
                      >
                        <span
                          className={cn(
                            "block w-5 h-5 rounded-full bg-white shadow-sm transition-transform",
                            enabled ? "translate-x-5" : "translate-x-0"
                          )}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Right Live Preview Pane (Sticky, 5 cols) */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
          <div className="flex items-center justify-between px-1">
            <span className="text-sm font-extrabold text-primary">
              Live Preview
            </span>
            <div className="inline-flex items-center gap-1 p-1 rounded-pill bg-surface-container-lowest shadow-ambient">
              <button
                type="button"
                onClick={() => setPreviewMode("mobile")}
                aria-label="Mobile preview"
                className={cn(
                  "p-2 rounded-full transition-colors",
                  previewMode === "mobile"
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-primary"
                )}
              >
                <Smartphone className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode("desktop")}
                aria-label="Email and SMS preview"
                className={cn(
                  "p-2 rounded-full transition-colors",
                  previewMode === "desktop"
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-primary"
                )}
              >
                <Monitor className="w-4 h-4" />
              </button>
            </div>
          </div>

          {previewMode === "mobile" ? (
            /* Phone Frame Preview (Matches Stitch #19) */
            <div className="mx-auto max-w-[340px] rounded-[2.75rem] border-[10px] border-inverse-surface bg-surface-container-lowest shadow-floating overflow-hidden">
              <div className="h-5 bg-inverse-surface flex justify-center items-center">
                <span className="w-16 h-1.5 rounded-full bg-white/20" />
              </div>

              <div className="px-4 py-3 flex items-center justify-between border-b border-surface-container-low">
                <span className="text-xs font-extrabold text-on-surface">
                  ← {tenant.shortName} App
                </span>
                <span className="text-[10px] font-bold text-primary uppercase">
                  {channels.push ? "Push Live" : "Preview"}
                </span>
              </div>

              {/* Hero Banner */}
              <div className="relative h-36 bg-primary-gradient flex items-end p-4 overflow-hidden">
                {headerImageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={headerImageUrl}
                    alt="Event banner preview"
                    className="absolute inset-0 w-full h-full object-cover opacity-85"
                  />
                )}
                <span className="relative z-10 px-3 py-1 rounded-pill bg-secondary-container text-on-secondary-container text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
                  Upcoming Event
                </span>
              </div>

              {/* Card Body */}
              <div className="p-5 space-y-4">
                <div>
                  <h3 className="text-lg font-extrabold text-primary leading-tight">
                    {title || "Untitled Event"}
                  </h3>
                  <div className="mt-2 space-y-1 text-[11px] font-semibold text-on-surface-variant">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-primary" />
                      <span>{formatPreviewDateTime(eventDateTime)}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-secondary" />
                      <span>{location || "Campus Location"}</span>
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-surface-container-low text-xs text-on-surface leading-relaxed">
                  {body || "Your event description will appear here."}
                </div>

                <div className="space-y-2 pt-1">
                  <div className="w-full py-2.5 rounded-pill bg-primary text-on-primary text-center text-xs font-bold">
                    RSVP Now
                  </div>
                  <div className="w-full py-2 rounded-pill ghost-border text-on-surface text-center text-xs font-bold">
                    Add to Calendar
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Desktop Email + SMS Preview */
            <div className="space-y-4">
              <div className="bg-surface-container-lowest rounded-3xl p-6 shadow-ambient space-y-4">
                <div className="flex items-center justify-between text-xs border-b border-surface-container-low pb-3">
                  <div>
                    <p className="font-extrabold text-on-surface">
                      From: {tenant.name} &lt;{tenant.contactEmail}&gt;
                    </p>
                    <p className="text-on-surface-variant mt-0.5">
                      Subject: {title || "Campus Event Alert"}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-pill bg-primary-fixed text-primary text-[10px] font-bold">
                    {channels.email ? "Email On" : "Email Off"}
                  </span>
                </div>

                <div className="space-y-3 text-sm text-on-surface leading-relaxed">
                  <p className="font-bold text-primary">
                    {formatPreviewDateTime(eventDateTime)} • {location}
                  </p>
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    {body}
                  </p>
                </div>
              </div>

              {channels.sms && (
                <div className="bg-surface-container-lowest rounded-3xl p-5 shadow-ambient space-y-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-secondary">
                    SMS Preview
                  </p>
                  <p className="text-xs text-on-surface bg-surface-container-low p-3.5 rounded-2xl">
                    [{tenant.shortName}] {title}:{" "}
                    {formatPreviewDateTime(eventDateTime)} at {location}.{" "}
                    {body.slice(0, 90)}
                    {body.length > 90 ? "..." : ""}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="p-4 rounded-2xl bg-primary-fixed/40 text-center text-xs italic text-primary">
            &ldquo;WYSIWYG: Live preview reflects exactly how the notification
            renders across enabled channels ({enabledChannelNames.join(", ") || "none selected"}).&rdquo;
          </div>
        </aside>
      </div>

      {/* Schedule Dispatch SlideOver */}
      <SlideOver
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="Schedule Notification Dispatch"
        description={`Queue "${title}" across ${enabledChannelNames.join(", ") || "selected channels"}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setScheduleOpen(false);
            showBanner(
              `Scheduled "${title}" for ${formatPreviewDateTime(scheduleTime)}.`
            );
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Dispatch Date & Time
            </label>
            <input
              type="datetime-local"
              required
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-surface-container text-sm font-semibold text-on-surface outline-none"
            />
          </div>
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setScheduleOpen(false)}
              className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold"
            >
              Confirm Schedule
            </button>
          </div>
        </form>
      </SlideOver>
    </PageTransition>
  );
}
