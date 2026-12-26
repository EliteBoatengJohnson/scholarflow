"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  BookCheck,
  BookMarked,
  BookOpen,
  BookPlus,
  Check,
  CheckCircle2,
  Download,
  Loader2,
  Mail,
  RotateCcw,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { SearchInput } from "@/components/ui/SearchInput";
import { StudentAvatar } from "@/components/students/StudentAvatar";
import {
  FadeIn,
  PageTransition,
  SlideOver,
  StaggerItem,
  StaggerList,
} from "@/components/motion";
import { CURATOR_EASE, FAST_TRANSITION } from "@/components/motion/presets";
import {
  api,
  type LibraryBook,
  type LibraryOverdueAlert,
} from "@/lib/api";
import { cn } from "@/lib/utils";

export interface LibraryManagementViewProps {
  initialBooks: LibraryBook[];
  categories: string[];
  initialOverdue: LibraryOverdueAlert[];
  borrowerSuggestions: string[];
}

type LibraryStatusFilter = "ALL" | LibraryBook["status"] | "NEW_ARRIVALS";

const BOOK_STATUS_BADGE: Record<
  LibraryBook["status"],
  { label: string; cls: string }
> = {
  AVAILABLE: {
    label: "Available",
    cls: "bg-tertiary-fixed text-on-tertiary-fixed",
  },
  LOW_STOCK: {
    label: "Low Stock",
    cls: "bg-secondary-fixed text-on-secondary-fixed",
  },
  CHECKED_OUT: {
    label: "Issued",
    cls: "bg-surface-container-high text-on-surface-variant",
  },
};

export function LibraryManagementView({
  initialBooks,
  categories,
  initialOverdue,
  borrowerSuggestions,
}: LibraryManagementViewProps) {
  const { tenant } = useTenant();

  const [books, setBooks] = useState<LibraryBook[]>(initialBooks);
  const [overdueAlerts, setOverdueAlerts] =
    useState<LibraryOverdueAlert[]>(initialOverdue);
  const [isLoading, setIsLoading] = useState(false);

  // Filters
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<LibraryStatusFilter>("ALL");

  // Interactive Check-Out / Return state
  const [checkoutTarget, setCheckoutTarget] = useState<LibraryBook | null>(null);
  const [borrowerName, setBorrowerName] = useState(
    borrowerSuggestions[0] ?? "Julian Sterling"
  );
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [returningId, setReturningId] = useState<string | null>(null);
  const [remindingId, setRemindingId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Add Book SlideOver
  const [addBookOpen, setAddBookOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newAuthor, setNewAuthor] = useState("");
  const [newIsbn, setNewIsbn] = useState("");
  const [newCategory, setNewCategory] = useState(
    categories[0] ?? "Science & Tech"
  );
  const [newCopies, setNewCopies] = useState("6");
  const [newShelf, setNewShelf] = useState("GEN-B2");
  const [isAddingBook, setIsAddingBook] = useState(false);

  const isFirstMount = useRef(true);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const fetchBooks = useCallback(async () => {
    setIsLoading(true);
    try {
      const next = await api.library.listBooks(tenant.id, {
        search: debouncedSearch,
        category: categoryFilter,
        status: statusFilter,
      });
      setBooks(next);
    } finally {
      setIsLoading(false);
    }
  }, [tenant.id, debouncedSearch, categoryFilter, statusFilter]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void fetchBooks();
  }, [fetchBooks]);

  const stats = useMemo(() => {
    const totalCopies = books.reduce((s, b) => s + b.totalCopies, 0);
    const issuedCopies = books.reduce(
      (s, b) => s + (b.totalCopies - b.availableCopies),
      0
    );
    const newArrivals = books.filter((b) => b.isNewArrival).length;
    return {
      totalCopies,
      issuedCopies,
      overdueCount: overdueAlerts.length,
      newArrivals,
    };
  }, [books, overdueAlerts]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutTarget || !borrowerName.trim()) return;
    setIsCheckingOut(true);
    try {
      const updated = await api.library.checkoutBook(
        tenant.id,
        checkoutTarget.id,
        borrowerName.trim()
      );
      if (updated) {
        setBooks((prev) =>
          prev.map((b) => (b.id === updated.id ? updated : b))
        );
        showToast(
          `Issued "${updated.title}" to ${borrowerName.trim()} (14-day loan).`
        );
      }
      setCheckoutTarget(null);
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleReturn = async (book: LibraryBook) => {
    if (book.availableCopies >= book.totalCopies) return;
    setReturningId(book.id);
    try {
      const updated = await api.library.returnBook(tenant.id, book.id);
      if (updated) {
        setBooks((prev) =>
          prev.map((b) => (b.id === updated.id ? updated : b))
        );
        showToast(`Returned 1 copy of "${updated.title}" to shelf ${updated.shelfLocation}.`);
      }
    } finally {
      setReturningId(null);
    }
  };

  const handleRemind = async (alert: LibraryOverdueAlert) => {
    setRemindingId(alert.id);
    try {
      const updated = await api.library.sendOverdueReminder(
        tenant.id,
        alert.id
      );
      if (updated) {
        setOverdueAlerts((prev) =>
          prev.map((o) => (o.id === updated.id ? updated : o))
        );
      }
    } finally {
      setRemindingId(null);
    }
  };

  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newAuthor.trim()) return;
    setIsAddingBook(true);
    try {
      await api.library.addBook(tenant.id, {
        title: newTitle.trim(),
        author: newAuthor.trim(),
        isbn:
          newIsbn.trim() ||
          `978-0-${Math.floor(10000 + Math.random() * 89999)}-0`,
        category: newCategory,
        totalCopies: Math.max(1, Number(newCopies) || 4),
        shelfLocation: newShelf.trim() || "GEN-A1",
      });
      setNewTitle("");
      setNewAuthor("");
      setNewIsbn("");
      setAddBookOpen(false);
      showToast("New title added to library catalog.");
      await fetchBooks();
    } finally {
      setIsAddingBook(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Title",
      "Author",
      "Category",
      "ISBN",
      "Shelf",
      "Available",
      "Total",
      "Status",
    ];
    const rows = books.map((b) => [
      b.title,
      b.author,
      b.category,
      b.isbn,
      b.shelfLocation,
      b.availableCopies,
      b.totalCopies,
      b.status,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${tenant.slug}-library-inventory.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PageTransition className="space-y-8 max-w-[1440px] mx-auto">
      {/* Header */}
      <FadeIn>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-primary tracking-tight">
              Library Management
            </h1>
            <p className="text-on-surface-variant font-medium mt-1">
              Manage catalog circulation, check-outs, returns, and overdue
              notices at {tenant.shortName}.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAddBookOpen(true)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-lg shadow-primary/20 active:scale-95 transition-all self-start md:self-auto"
          >
            <BookPlus className="w-4 h-4" />
            <span>Add Catalog Title</span>
          </button>
        </div>
      </FadeIn>

      {/* Action Feedback Toast */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={FAST_TRANSITION}
            className="px-5 py-3.5 rounded-2xl bg-success-container text-on-success-container flex items-center gap-2.5 text-sm font-bold shadow-ambient"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4-Column Bento Stats Overview (Matches Stitch #16) */}
      <StaggerList className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient group hover:bg-primary transition-colors duration-300 h-full flex flex-col justify-between">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-primary-fixed rounded-2xl group-hover:bg-white/20 transition-colors">
                <BookOpen className="w-5 h-5 text-primary group-hover:text-white transition-colors" />
              </div>
              <span className="text-xs font-bold text-primary group-hover:text-white/85">
                +12%
              </span>
            </div>
            <div>
              <p className="text-sm font-semibold text-on-surface-variant group-hover:text-white/75">
                Catalog Copies
              </p>
              <p className="text-3xl font-black text-on-surface group-hover:text-white mt-1">
                {stats.totalCopies.toLocaleString()}
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient group hover:bg-secondary-container transition-colors duration-300 h-full flex flex-col justify-between">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-secondary-fixed rounded-2xl group-hover:bg-white/25 transition-colors">
                <BookMarked className="w-5 h-5 text-secondary group-hover:text-on-secondary-container transition-colors" />
              </div>
              <span className="text-xs font-bold text-secondary group-hover:text-on-secondary-container">
                Active
              </span>
            </div>
            <div>
              <p className="text-sm font-semibold text-on-surface-variant group-hover:text-on-secondary-container/80">
                Issued Books
              </p>
              <p className="text-3xl font-black text-on-surface group-hover:text-on-secondary-container mt-1">
                {stats.issuedCopies.toLocaleString()}
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient h-full flex flex-col justify-between">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-error-container rounded-2xl text-error">
                <AlertCircle className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-error">Critical</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-on-surface-variant">
                Overdue Alerts
              </p>
              <p className="text-3xl font-black text-on-surface mt-1">
                {stats.overdueCount}
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-primary-gradient text-on-primary p-6 rounded-3xl shadow-floating h-full flex flex-col justify-between gap-4 relative overflow-hidden">
            <div className="relative z-10">
              <p className="text-xs font-bold text-primary-fixed uppercase tracking-wider">
                New Arrivals
              </p>
              <p className="text-3xl font-black mt-1">{stats.newArrivals}</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === "NEW_ARRIVALS" ? "ALL" : "NEW_ARRIVALS"
                )
              }
              className="relative z-10 w-full py-2.5 rounded-pill bg-white/15 hover:bg-white/25 text-xs font-bold text-white transition-colors"
            >
              {statusFilter === "NEW_ARRIVALS"
                ? "Show Full Catalog"
                : "View New Arrivals"}
            </button>
          </div>
        </StaggerItem>
      </StaggerList>

      {/* Main 12-Col Bento: Search + Inventory (8 cols) + Overdue & Capacity Rail (4 cols) */}
      <div className="grid grid-cols-12 gap-6 sm:gap-8 items-start">
        <div className="col-span-12 lg:col-span-8 space-y-6">
          {/* Search & Genre/Availability Filter Bar */}
          <div className="bg-surface-container-lowest rounded-3xl p-4 sm:p-5 shadow-ambient flex flex-col md:flex-row items-stretch md:items-center gap-3">
            <SearchInput
              value={searchInput}
              onChange={setSearchInput}
              onDebouncedChange={setDebouncedSearch}
              delay={300}
              isLoading={isLoading}
              variant="pill"
              placeholder="Title, Author, ISBN, or shelf..."
              className="flex-1"
            />

            <div className="flex items-center gap-2.5 shrink-0">
              <select
                aria-label="Filter by genre"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-4 py-2.5 rounded-pill bg-surface-container text-xs font-bold text-on-surface outline-none cursor-pointer"
              >
                <option value="ALL">All Genres</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by availability"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as LibraryStatusFilter)
                }
                className="px-4 py-2.5 rounded-pill bg-surface-container text-xs font-bold text-on-surface outline-none cursor-pointer"
              >
                <option value="ALL">All Statuses</option>
                <option value="AVAILABLE">Available</option>
                <option value="LOW_STOCK">Low Stock</option>
                <option value="CHECKED_OUT">Issued / Out</option>
                <option value="NEW_ARRIVALS">New Arrivals</option>
              </select>
            </div>
          </div>

          {/* Live Inventory Table */}
          <section className="bg-surface-container-lowest rounded-3xl shadow-ambient overflow-hidden">
            <div className="px-6 py-5 flex items-center justify-between gap-4">
              <h2 className="text-lg font-extrabold text-primary">
                Live Inventory
              </h2>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
              >
                <span>Export CSV</span>
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low">
                    <th className="py-3.5 px-6 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Book Title
                    </th>
                    <th className="py-3.5 px-4 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Author
                    </th>
                    <th className="py-3.5 px-4 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      ISBN & Shelf
                    </th>
                    <th className="py-3.5 px-4 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Status
                    </th>
                    <th className="py-3.5 px-6 text-right text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody
                  className={cn(
                    "divide-y divide-surface-container-low",
                    isLoading && "opacity-60"
                  )}
                >
                  {books.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-12 px-6 text-center text-sm text-on-surface-variant"
                      >
                        No books match your search or category filter.
                      </td>
                    </tr>
                  ) : (
                    books.map((book) => {
                      const badge = BOOK_STATUS_BADGE[book.status];
                      const hasCheckedOut =
                        book.availableCopies < book.totalCopies;
                      const canIssue = book.availableCopies > 0;

                      return (
                        <tr
                          key={book.id}
                          className="hover:bg-surface-container-low/50 transition-colors"
                        >
                          <td className="py-4 px-6">
                            <p className="text-sm font-extrabold text-primary">
                              {book.title}
                            </p>
                            <p className="text-xs text-on-surface-variant mt-0.5">
                              {book.category}
                              {book.borrowerName
                                ? ` • Last issued: ${book.borrowerName}`
                                : ""}
                            </p>
                          </td>

                          <td className="py-4 px-4 text-sm font-medium text-on-surface">
                            {book.author}
                          </td>

                          <td className="py-4 px-4">
                            <p className="text-xs font-mono text-on-surface-variant whitespace-nowrap">
                              {book.isbn}
                            </p>
                            <p className="text-[11px] font-bold text-outline mt-0.5">
                              Shelf {book.shelfLocation}
                            </p>
                          </td>

                          <td className="py-4 px-4">
                            <div className="space-y-1">
                              <span
                                className={cn(
                                  "inline-flex px-2.5 py-0.5 rounded-pill text-[10px] font-extrabold uppercase tracking-wider",
                                  badge.cls
                                )}
                              >
                                {badge.label}
                              </span>
                              <p className="text-[11px] font-semibold text-on-surface-variant">
                                {book.availableCopies}/{book.totalCopies} avail
                              </p>
                            </div>
                          </td>

                          <td className="py-4 px-6 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              {hasCheckedOut && (
                                <button
                                  type="button"
                                  disabled={returningId === book.id}
                                  onClick={() => void handleReturn(book)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-pill bg-surface-container-high hover:bg-success-container hover:text-on-success-container text-xs font-bold text-on-surface-variant transition-colors"
                                >
                                  {returningId === book.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  )}
                                  <span>Return</span>
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={!canIssue}
                                onClick={() => setCheckoutTarget(book)}
                                className={cn(
                                  "px-4 py-1.5 rounded-pill text-xs font-bold transition-all",
                                  canIssue
                                    ? "bg-primary hover:bg-primary-hover text-on-primary shadow-sm active:scale-95"
                                    : "bg-surface-container text-text-muted cursor-not-allowed"
                                )}
                              >
                                {canIssue ? "Issue" : "Out"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right Side Rail: Overdue Alerts + Capacity Pulse (4 cols) */}
        <aside className="col-span-12 lg:col-span-4 space-y-6">
          <div className="bg-surface-container-lowest rounded-3xl p-6 shadow-ambient space-y-5">
            <div>
              <h2 className="text-lg font-extrabold text-primary">
                Overdue Alerts
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Requiring immediate librarian action
              </p>
            </div>

            <div className="space-y-4">
              {overdueAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-start gap-3 pb-4 last:pb-0 border-b last:border-none border-surface-container-low"
                >
                  <StudentAvatar name={alert.studentName} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-on-surface truncate">
                      {alert.studentName}
                    </p>
                    <p className="text-xs text-on-surface-variant truncate">
                      {alert.bookTitle}
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <span className="px-2 py-0.5 rounded-pill bg-error-container text-on-error-container text-[10px] font-extrabold uppercase">
                        {alert.daysLate} days late
                      </span>
                      <button
                        type="button"
                        disabled={alert.reminded || remindingId === alert.id}
                        onClick={() => void handleRemind(alert)}
                        className={cn(
                          "inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider transition-colors",
                          alert.reminded
                            ? "text-on-success-container"
                            : "text-primary hover:underline"
                        )}
                      >
                        {remindingId === alert.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : alert.reminded ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Mail className="w-3 h-3" />
                        )}
                        <span>{alert.reminded ? "Sent" : "Remind"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Capacity Pulse Card (Matches Stitch #16) */}
          <div className="bg-primary-gradient text-on-primary rounded-3xl p-6 shadow-floating space-y-5">
            <h2 className="text-base font-extrabold tracking-tight">
              Capacity Pulse
            </h2>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-primary-fixed">
                  <span>Fiction & Literature</span>
                  <span>84%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: "84%" }}
                    transition={{ duration: 0.6, ease: CURATOR_EASE }}
                    className="h-full rounded-full bg-secondary-container"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-primary-fixed">
                  <span>Reference & STEM Labs</span>
                  <span>62%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: "62%" }}
                    transition={{
                      duration: 0.65,
                      delay: 0.08,
                      ease: CURATOR_EASE,
                    }}
                    className="h-full rounded-full bg-primary-fixed"
                  />
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Issue / Check-Out Book SlideOver */}
      <SlideOver
        open={Boolean(checkoutTarget)}
        onClose={() => setCheckoutTarget(null)}
        title={`Issue Book: ${checkoutTarget?.title ?? ""}`}
        description={
          checkoutTarget
            ? `${checkoutTarget.author} • ${checkoutTarget.availableCopies} copies available`
            : undefined
        }
      >
        <form onSubmit={handleCheckout} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Borrower (Student or Faculty) *
            </label>
            <input
              required
              list="library-borrower-list"
              value={borrowerName}
              onChange={(e) => setBorrowerName(e.target.value)}
              placeholder="Enter scholar name..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
            />
            <datalist id="library-borrower-list">
              {borrowerSuggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          <div className="p-4 rounded-2xl bg-surface-container-low text-xs text-on-surface-variant space-y-1">
            <p className="font-bold text-on-surface">Loan Policy</p>
            <p>Standard 14-day borrowing window with automated due-date reminders.</p>
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setCheckoutTarget(null)}
              className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCheckingOut}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold disabled:opacity-60"
            >
              {isCheckingOut ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <BookCheck className="w-4 h-4" />
              )}
              <span>Confirm Check-Out</span>
            </button>
          </div>
        </form>
      </SlideOver>

      {/* Add Catalog Title SlideOver */}
      <SlideOver
        open={addBookOpen}
        onClose={() => setAddBookOpen(false)}
        title="Add Catalog Title"
        description={`Register a new book in ${tenant.shortName}'s library`}
      >
        <form onSubmit={handleAddBook} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Book Title *
            </label>
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Linear Algebra Done Right"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Author *
            </label>
            <input
              required
              value={newAuthor}
              onChange={(e) => setNewAuthor(e.target.value)}
              placeholder="e.g., Sheldon Axler"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Genre / Category
              </label>
              <input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                ISBN
              </label>
              <input
                value={newIsbn}
                onChange={(e) => setNewIsbn(e.target.value)}
                placeholder="978-3-031-..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-mono text-on-surface outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Total Copies
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={newCopies}
                onChange={(e) => setNewCopies(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Shelf Location
              </label>
              <input
                value={newShelf}
                onChange={(e) => setNewShelf(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-mono text-on-surface outline-none"
              />
            </div>
          </div>
          <div className="pt-3 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setAddBookOpen(false)}
              className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isAddingBook}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold disabled:opacity-60"
            >
              {isAddingBook && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Add Book</span>
            </button>
          </div>
        </form>
      </SlideOver>
    </PageTransition>
  );
}
