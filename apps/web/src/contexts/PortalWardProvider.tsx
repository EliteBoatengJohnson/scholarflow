"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useTenant } from "@/contexts/TenantProvider";
import {
  api,
  type PortalConversation,
  type PortalNewsArticle,
  type PortalParentAccount,
  type PortalPaymentReceipt,
  type PortalWard,
  type ReportAbsenceInput,
} from "@/lib/api";

export interface PortalWardContextValue {
  parent: PortalParentAccount | null;
  wards: PortalWard[];
  activeWard: PortalWard | null;
  setActiveWardId: (wardId: string) => void;
  conversations: PortalConversation[];
  news: PortalNewsArticle[];
  unreadMessagesCount: number;
  lastPaymentReceipt: PortalPaymentReceipt | null;
  setLastPaymentReceipt: (receipt: PortalPaymentReceipt | null) => void;
  loading: boolean;
  reportAbsence: (input: ReportAbsenceInput) => Promise<void>;
  payWardFees: (
    amount: number,
    paymentMethod?: string,
    transactionIdToSettle?: string
  ) => Promise<PortalPaymentReceipt | null>;
  sendQuickReply: (teacherName: string, message: string) => Promise<void>;
  sendConversationMessage: (
    conversationId: string,
    body: string,
    attachmentName?: string
  ) => Promise<void>;
  startConversation: (input: {
    staffName: string;
    staffRole: string;
    staffInitials: string;
    staffEmail: string;
    subject: string;
    body: string;
  }) => Promise<PortalConversation>;
  markConversationRead: (conversationId: string) => void;
  toggleNewsBookmark: (articleId: string) => Promise<void>;
  markNextDueReviewed: () => Promise<void>;
}

const PortalWardContext = createContext<PortalWardContextValue | null>(null);

export function PortalWardProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { tenant } = useTenant();
  const [parent, setParent] = useState<PortalParentAccount | null>(null);
  const [wards, setWards] = useState<PortalWard[]>([]);
  const [conversations, setConversations] = useState<PortalConversation[]>([]);
  const [news, setNews] = useState<PortalNewsArticle[]>([]);
  const [activeWardId, setActiveWardId] = useState<string>("");
  const [lastPaymentReceipt, setLastPaymentReceipt] =
    useState<PortalPaymentReceipt | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.portal
      .getPortalContext(tenant.id)
      .then((res) => {
        if (!active) return;
        setParent(res.parent);
        setWards(res.wards);
        setConversations(res.conversations);
        setNews(res.news);
        setActiveWardId((prev) =>
          res.wards.some((w) => w.id === prev) ? prev : res.wards[0]?.id ?? ""
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tenant.id]);

  const activeWard = useMemo(() => {
    if (wards.length === 0) return null;
    return wards.find((w) => w.id === activeWardId) ?? wards[0];
  }, [wards, activeWardId]);

  const unreadMessagesCount = useMemo(
    () => conversations.reduce((sum, c) => sum + c.unreadCount, 0),
    [conversations]
  );

  const replaceWard = useCallback((updated: PortalWard | null) => {
    if (!updated) return;
    setWards((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
  }, []);

  const reportAbsence = useCallback(
    async (input: ReportAbsenceInput) => {
      if (!activeWard) return;
      const updated = await api.portal.reportAbsence(
        tenant.id,
        activeWard.id,
        input
      );
      replaceWard(updated);
    },
    [tenant.id, activeWard, replaceWard]
  );

  const payWardFees = useCallback(
    async (
      amount: number,
      paymentMethod = "Visa ending in 4242",
      transactionIdToSettle?: string
    ): Promise<PortalPaymentReceipt | null> => {
      if (!activeWard) return null;
      const result = await api.portal.payWardFees(tenant.id, activeWard.id, {
        amount,
        paymentMethod,
        transactionIdToSettle,
      });
      if (!result) return null;
      replaceWard(result.ward);
      setLastPaymentReceipt(result.receipt);
      return result.receipt;
    },
    [tenant.id, activeWard, replaceWard]
  );

  const sendQuickReply = useCallback(
    async (teacherName: string, message: string) => {
      if (!activeWard) return;
      const updated = await api.portal.sendQuickReply(
        tenant.id,
        activeWard.id,
        teacherName,
        message
      );
      replaceWard(updated);
    },
    [tenant.id, activeWard, replaceWard]
  );

  const sendConversationMessage = useCallback(
    async (conversationId: string, body: string, attachmentName?: string) => {
      const updated = await api.portal.sendConversationMessage(
        tenant.id,
        conversationId,
        body,
        attachmentName
      );
      if (!updated) return;
      setConversations((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
    },
    [tenant.id]
  );

  const startConversation = useCallback(
    async (input: {
      staffName: string;
      staffRole: string;
      staffInitials: string;
      staffEmail: string;
      subject: string;
      body: string;
    }) => {
      const created = await api.portal.startConversation(tenant.id, input);
      setConversations((prev) => [created, ...prev]);
      return created;
    },
    [tenant.id]
  );

  const markConversationRead = useCallback((conversationId: string) => {
    void api.portal.markConversationRead(conversationId);
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
    );
  }, []);

  const toggleNewsBookmark = useCallback(async (articleId: string) => {
    const updated = await api.portal.toggleNewsBookmark(articleId);
    if (!updated) return;
    setNews((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
  }, []);

  const markNextDueReviewed = useCallback(async () => {
    if (!activeWard) return;
    const updated = await api.portal.markNextDueReviewed(
      tenant.id,
      activeWard.id
    );
    replaceWard(updated);
  }, [tenant.id, activeWard, replaceWard]);

  const value = useMemo<PortalWardContextValue>(
    () => ({
      parent,
      wards,
      activeWard,
      setActiveWardId,
      conversations,
      news,
      unreadMessagesCount,
      lastPaymentReceipt,
      setLastPaymentReceipt,
      loading,
      reportAbsence,
      payWardFees,
      sendQuickReply,
      sendConversationMessage,
      startConversation,
      markConversationRead,
      toggleNewsBookmark,
      markNextDueReviewed,
    }),
    [
      parent,
      wards,
      activeWard,
      conversations,
      news,
      unreadMessagesCount,
      lastPaymentReceipt,
      loading,
      reportAbsence,
      payWardFees,
      sendQuickReply,
      sendConversationMessage,
      startConversation,
      markConversationRead,
      toggleNewsBookmark,
      markNextDueReviewed,
    ]
  );

  return (
    <PortalWardContext.Provider value={value}>
      {children}
    </PortalWardContext.Provider>
  );
}

export function usePortalWard(): PortalWardContextValue {
  const ctx = useContext(PortalWardContext);
  if (!ctx) {
    throw new Error("usePortalWard must be used inside a PortalWardProvider.");
  }
  return ctx;
}
