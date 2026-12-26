"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCheck,
  FileText,
  Mail,
  MessageSquarePlus,
  Paperclip,
  Pin,
  Send,
} from "lucide-react";
import { usePortalWard } from "@/contexts/PortalWardProvider";
import { SearchInput } from "@/components/ui/SearchInput";
import { FadeIn, PageTransition, SlideOver } from "@/components/motion";
import { FAST_TRANSITION } from "@/components/motion/presets";
import { cn } from "@/lib/utils";

type FilterTab = "All" | "Unread" | "Faculty" | "Admin";

export function PortalMessagesView() {
  const {
    activeWard,
    conversations,
    loading,
    sendConversationMessage,
    startConversation,
    markConversationRead,
  } = usePortalWard();

  const [selectedId, setSelectedId] = useState<string>("");
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [filterTab, setFilterTab] = useState<FilterTab>("All");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [draft, setDraft] = useState("");
  const [attachedFile, setAttachedFile] = useState<string | undefined>(
    undefined
  );
  const [sending, setSending] = useState(false);

  const [composeOpen, setComposeOpen] = useState(false);
  const [composeTeacherId, setComposeTeacherId] = useState("");
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [creatingThread, setCreatingThread] = useState(false);

  useEffect(() => {
    if (conversations.length > 0 && !selectedId) {
      setSelectedId(conversations[0].id);
    }
  }, [conversations, selectedId]);

  const pinnedContacts = useMemo(
    () => conversations.filter((c) => c.pinned),
    [conversations]
  );

  const filteredConversations = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return conversations.filter((conv) => {
      if (filterTab === "Unread" && conv.unreadCount === 0) return false;
      if (filterTab === "Faculty" && conv.staffDepartment !== "Faculty")
        return false;
      if (filterTab === "Admin" && conv.staffDepartment !== "Admin")
        return false;
      if (!q) return true;
      const latestMsg = conv.messages[conv.messages.length - 1]?.body ?? "";
      return (
        conv.staffName.toLowerCase().includes(q) ||
        conv.staffRole.toLowerCase().includes(q) ||
        conv.subject.toLowerCase().includes(q) ||
        latestMsg.toLowerCase().includes(q)
      );
    });
  }, [conversations, filterTab, debouncedSearch]);

  const activeConversation = useMemo(
    () =>
      conversations.find((c) => c.id === selectedId) ??
      filteredConversations[0] ??
      null,
    [conversations, filteredConversations, selectedId]
  );

  const handleSelectConversation = (convId: string) => {
    setSelectedId(convId);
    setMobileShowChat(true);
    markConversationRead(convId);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !draft.trim()) return;
    setSending(true);
    try {
      await sendConversationMessage(
        activeConversation.id,
        draft.trim(),
        attachedFile
      );
      setDraft("");
      setAttachedFile(undefined);
    } finally {
      setSending(false);
    }
  };

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeSubject.trim() || !composeBody.trim()) return;
    const teacher =
      activeWard?.assignedTeachers.find((t) => t.id === composeTeacherId) ??
      activeWard?.assignedTeachers[0];

    setCreatingThread(true);
    try {
      const created = await startConversation({
        staffName: teacher?.fullName ?? "Academic Advisory Office",
        staffRole: teacher ? `${teacher.subject} Teacher` : "Admin Office",
        staffInitials: teacher?.initials ?? "AO",
        staffEmail: teacher?.email ?? "office@school.edu",
        subject: composeSubject.trim(),
        body: composeBody.trim(),
      });
      setSelectedId(created.id);
      setMobileShowChat(true);
      setComposeOpen(false);
      setComposeSubject("");
      setComposeBody("");
    } finally {
      setCreatingThread(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
        <div className="lg:col-span-4 h-[620px] rounded-card-lg bg-surface-container" />
        <div className="lg:col-span-8 h-[620px] rounded-card-lg bg-surface-container" />
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header */}
        <FadeIn>
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl lg:text-4xl font-extrabold text-primary tracking-tight">
                Messages
              </h1>
              <p className="text-on-surface-variant text-sm mt-1">
                Direct two-way communication with {activeWard?.firstName ?? "your child"}&apos;s
                teachers, coaches, and campus offices.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setComposeOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-secondary-container hover:bg-secondary-container/90 text-on-secondary text-xs font-extrabold shadow-lg shadow-secondary-container/20 active:scale-95 transition-all self-start sm:self-auto"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>New Message</span>
            </button>
          </header>
        </FadeIn>

        {/* Two-Pane Messaging Workspace (lg: 4 / 8 split, responsive on mobile) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[620px]">
          {/* Left Pane: Search, Pinned & Conversation List */}
          <div
            className={cn(
              "lg:col-span-4 bg-surface-container-lowest rounded-card-lg shadow-ambient p-5 flex flex-col gap-5",
              mobileShowChat && "hidden lg:flex"
            )}
          >
            {/* Debounced Search */}
            <SearchInput
              value={searchInput}
              onChange={setSearchInput}
              onDebouncedChange={setDebouncedSearch}
              placeholder="Find teachers or staff..."
              variant="pill"
            />

            {/* Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {(["All", "Unread", "Faculty", "Admin"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterTab(tab)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-bold transition-colors",
                    filterTab === tab
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Pinned Contacts (#26) */}
            {pinnedContacts.length > 0 && !debouncedSearch && (
              <div className="space-y-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-on-surface-variant flex items-center gap-1.5 px-1">
                  <Pin className="w-3 h-3 text-secondary-container" />
                  Pinned
                </p>
                <div className="flex gap-4 overflow-x-auto pb-1">
                  {pinnedContacts.map((contact) => {
                    const isSelected = activeConversation?.id === contact.id;
                    return (
                      <button
                        key={contact.id}
                        type="button"
                        onClick={() => handleSelectConversation(contact.id)}
                        className="shrink-0 flex flex-col items-center gap-1.5 group"
                      >
                        <div className="relative">
                          <div
                            className={cn(
                              "w-12 h-12 rounded-full flex items-center justify-center text-xs font-extrabold transition-all",
                              isSelected
                                ? "bg-primary text-on-primary ring-2 ring-secondary-container ring-offset-2"
                                : "bg-primary-fixed text-primary group-hover:scale-105"
                            )}
                          >
                            {contact.staffInitials}
                          </div>
                          {contact.online && (
                            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-secondary-container ring-2 ring-surface-container-lowest" />
                          )}
                        </div>
                        <span className="text-[11px] font-bold text-on-surface max-w-[74px] truncate">
                          {contact.staffName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Recent Conversations */}
            <div className="space-y-2 flex-1 overflow-y-auto">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-on-surface-variant px-1">
                Recent Conversations
              </p>

              {filteredConversations.length === 0 ? (
                <div className="py-10 text-center text-xs text-on-surface-variant">
                  No conversations match your filter.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {filteredConversations.map((conv) => {
                    const isSelected = activeConversation?.id === conv.id;
                    const lastMsg = conv.messages[conv.messages.length - 1];
                    return (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => handleSelectConversation(conv.id)}
                        className={cn(
                          "w-full text-left p-3.5 rounded-2xl transition-all flex items-start gap-3",
                          isSelected
                            ? "bg-primary-fixed/60 shadow-sm"
                            : "hover:bg-surface-container-low"
                        )}
                      >
                        <div className="relative shrink-0">
                          <div
                            className={cn(
                              "w-11 h-11 rounded-full flex items-center justify-center text-xs font-extrabold",
                              isSelected
                                ? "bg-primary text-on-primary"
                                : "bg-surface-container text-on-surface-variant"
                            )}
                          >
                            {conv.staffInitials}
                          </div>
                          {conv.unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-secondary-container text-on-secondary text-[10px] font-extrabold flex items-center justify-center ring-2 ring-surface-container-lowest">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={cn(
                                "text-sm font-bold truncate",
                                isSelected ? "text-primary" : "text-on-surface"
                              )}
                            >
                              {conv.staffName}
                            </p>
                            <span
                              className={cn(
                                "text-[10px] font-semibold shrink-0",
                                conv.unreadCount > 0
                                  ? "text-secondary"
                                  : "text-outline"
                              )}
                            >
                              {conv.lastTimestamp}
                            </span>
                          </div>
                          <p className="text-[10px] font-extrabold tracking-wider text-tertiary uppercase mt-0.5 truncate">
                            {conv.staffRole}
                          </p>
                          <p className="text-xs text-on-surface-variant line-clamp-1 mt-1">
                            {lastMsg?.body ?? conv.subject}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Pane: Active Conversation Thread & Composer */}
          <div
            className={cn(
              "lg:col-span-8 bg-surface-container-lowest rounded-card-lg shadow-ambient flex flex-col overflow-hidden",
              !mobileShowChat && "hidden lg:flex"
            )}
          >
            {activeConversation ? (
              <>
                {/* Thread Header */}
                <div className="px-6 py-4 bg-surface-container-low/70 flex items-center justify-between gap-4 border-b border-outline-variant/15">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileShowChat(false)}
                      aria-label="Back to conversations"
                      className="lg:hidden w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface shrink-0"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>

                    <div className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center text-xs font-extrabold shrink-0">
                      {activeConversation.staffInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-extrabold text-on-surface truncate">
                          {activeConversation.staffName}
                        </h2>
                        <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed">
                          {activeConversation.staffRole}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant truncate mt-0.5">
                        {activeConversation.subject}
                      </p>
                    </div>
                  </div>

                  <a
                    href={`mailto:${activeConversation.staffEmail}`}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-lowest hover:bg-primary-fixed/50 text-xs font-bold text-primary transition-colors shrink-0"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email</span>
                  </a>
                </div>

                {/* Message History */}
                <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[460px]">
                  <AnimatePresence initial={false}>
                    {activeConversation.messages.map((msg) => {
                      const isParent = msg.sender === "parent";
                      return (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={FAST_TRANSITION}
                          className={cn(
                            "flex flex-col max-w-[82%]",
                            isParent ? "ml-auto items-end" : "items-start"
                          )}
                        >
                          <div
                            className={cn(
                              "px-4 py-3 rounded-2xl text-sm leading-relaxed",
                              isParent
                                ? "bg-primary text-on-primary rounded-br-sm"
                                : "bg-surface-container-low text-on-surface rounded-bl-sm"
                            )}
                          >
                            <p>{msg.body}</p>
                            {msg.attachmentName && (
                              <div
                                className={cn(
                                  "mt-2.5 px-3 py-2 rounded-xl flex items-center gap-2 text-xs font-bold",
                                  isParent
                                    ? "bg-white/15 text-on-primary"
                                    : "bg-surface-container-lowest text-primary"
                                )}
                              >
                                <FileText className="w-4 h-4 shrink-0" />
                                <span className="truncate">
                                  {msg.attachmentName}
                                </span>
                              </div>
                            )}
                          </div>
                          <span className="text-[10px] font-medium text-outline mt-1.5 flex items-center gap-1 px-1">
                            {msg.timestamp}
                            {isParent && (
                              <CheckCheck className="w-3 h-3 text-primary" />
                            )}
                          </span>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>

                {/* Composer */}
                <form
                  onSubmit={handleSend}
                  className="p-4 sm:p-5 bg-surface-container-low/50 border-t border-outline-variant/15 space-y-2.5"
                >
                  {attachedFile && (
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-fixed text-on-primary-fixed text-xs font-bold">
                      <FileText className="w-3.5 h-3.5" />
                      <span>{attachedFile}</span>
                      <button
                        type="button"
                        onClick={() => setAttachedFile(undefined)}
                        className="ml-1 text-primary hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setAttachedFile(
                          attachedFile
                            ? undefined
                            : `${activeWard?.firstName ?? "Student"}_Permission_Form.pdf`
                        )
                      }
                      aria-label="Attach document"
                      className="w-10 h-10 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors shrink-0"
                    >
                      <Paperclip className="w-4 h-4" />
                    </button>

                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={`Reply to ${activeConversation.staffName}...`}
                      className="flex-1 px-4 py-3 rounded-full bg-surface-container text-sm text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 transition-all"
                    />

                    <button
                      type="submit"
                      disabled={sending || !draft.trim()}
                      className="px-5 py-3 rounded-full bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold flex items-center gap-2 disabled:opacity-50 active:scale-95 transition-all shrink-0"
                    >
                      <Send className="w-4 h-4" />
                      <span className="hidden sm:inline">Send</span>
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-10 text-center">
                <div className="space-y-2">
                  <p className="text-base font-bold text-on-surface">
                    Select a conversation
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Choose a teacher or campus office from the left panel to
                    view messages.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* New Message SlideOver */}
      <SlideOver
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="New Message"
        description="Start a direct thread with faculty or school administration"
      >
        <form onSubmit={handleCreateThread} className="space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2">
              Recipient
            </label>
            <select
              value={composeTeacherId}
              onChange={(e) => setComposeTeacherId(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-surface-container text-sm font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25 focus:bg-surface-container-lowest"
            >
              {(activeWard?.assignedTeachers ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName} — {t.subject}
                </option>
              ))}
              <option value="admin_office">Campus Admin Office</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2">
              Subject
            </label>
            <input
              type="text"
              required
              value={composeSubject}
              onChange={(e) => setComposeSubject(e.target.value)}
              placeholder="e.g., Upcoming science lab question"
              className="w-full px-4 py-3 rounded-xl bg-surface-container text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/25 focus:bg-surface-container-lowest"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2">
              Message
            </label>
            <textarea
              rows={5}
              required
              value={composeBody}
              onChange={(e) => setComposeBody(e.target.value)}
              placeholder="Write your note here..."
              className="w-full p-3.5 rounded-xl bg-surface-container text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/25 focus:bg-surface-container-lowest resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={creatingThread}
            className="w-full py-3.5 rounded-full bg-primary text-on-primary font-bold text-sm hover:bg-primary-hover disabled:opacity-50 transition-colors"
          >
            {creatingThread ? "Sending..." : "Send Message"}
          </button>
        </form>
      </SlideOver>
    </PageTransition>
  );
}
