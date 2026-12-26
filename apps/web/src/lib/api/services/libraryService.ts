import { simulateLatency } from "../client";
import type { LibraryBook, LibraryOverdueAlert } from "../types";

const INITIAL_BOOKS: LibraryBook[] = [
  {
    id: "lib_01",
    tenantId: "ten_oakridge_01",
    isbn: "978-3-16-148410-0",
    title: "Quantum Narratives",
    author: "Dr. Elena Kostic",
    category: "Science & Tech",
    totalCopies: 12,
    availableCopies: 8,
    shelfLocation: "SCI-A2",
    status: "AVAILABLE",
    isNewArrival: true,
  },
  {
    id: "lib_02",
    tenantId: "ten_oakridge_01",
    isbn: "978-0-59-323829-5",
    title: "The Silent Archive",
    author: "Julian Vane",
    category: "Fiction",
    totalCopies: 4,
    availableCopies: 0,
    shelfLocation: "FIC-C4",
    status: "CHECKED_OUT",
    borrowerName: "Julian Sterling",
    dueDate: "2027-01-08",
  },
  {
    id: "lib_03",
    tenantId: "ten_oakridge_01",
    isbn: "978-1-40-289462-6",
    title: "Byzantine Structures",
    author: "Marcus Aurel",
    category: "History",
    totalCopies: 6,
    availableCopies: 5,
    shelfLocation: "HIS-B1",
    status: "AVAILABLE",
    isNewArrival: true,
  },
  {
    id: "lib_04",
    tenantId: "ten_oakridge_01",
    isbn: "978-0-262-04630-5",
    title: "Introduction to Algorithms (4th Ed.)",
    author: "Cormen, Leiserson, Rivest, Stein",
    category: "Science & Tech",
    totalCopies: 14,
    availableCopies: 9,
    shelfLocation: "CS-A4",
    status: "AVAILABLE",
  },
  {
    id: "lib_05",
    tenantId: "ten_oakridge_01",
    isbn: "978-0-141-43951-8",
    title: "The Feynman Lectures on Physics",
    author: "Richard P. Feynman",
    category: "Science & Tech",
    totalCopies: 8,
    availableCopies: 2,
    shelfLocation: "PHY-B2",
    status: "LOW_STOCK",
    borrowerName: "Maya K. Chen",
    dueDate: "2027-01-04",
  },
  {
    id: "lib_06",
    tenantId: "ten_oakridge_01",
    isbn: "978-0-19-884021-3",
    title: "Modern Economic Systems",
    author: "Prof. Amartya Reid",
    category: "Economics",
    totalCopies: 10,
    availableCopies: 7,
    shelfLocation: "ECO-D1",
    status: "AVAILABLE",
    isNewArrival: true,
  },
  {
    id: "lib_07",
    tenantId: "ten_oakridge_01",
    isbn: "978-0-521-70941-5",
    title: "Shakespeare Revisited",
    author: "Dr. Clara Lennox",
    category: "Literature",
    totalCopies: 5,
    availableCopies: 1,
    shelfLocation: "LIT-A3",
    status: "LOW_STOCK",
    borrowerName: "Sophia Thorne",
    dueDate: "2027-01-02",
  },
];

const INITIAL_OVERDUE: LibraryOverdueAlert[] = [
  {
    id: "ov_1",
    tenantId: "ten_oakridge_01",
    studentName: "Ethan Brooks",
    bookTitle: "Modern Economic Systems",
    daysLate: 5,
    reminded: false,
  },
  {
    id: "ov_2",
    tenantId: "ten_oakridge_01",
    studentName: "Maya K. Chen",
    bookTitle: "Vector Calculus III",
    daysLate: 12,
    reminded: false,
  },
  {
    id: "ov_3",
    tenantId: "ten_oakridge_01",
    studentName: "Noah Alvarez",
    bookTitle: "Shakespeare Revisited",
    daysLate: 2,
    reminded: false,
  },
];

const bookStore: LibraryBook[] = [...INITIAL_BOOKS];
const overdueStore: LibraryOverdueAlert[] = [...INITIAL_OVERDUE];

function computeBookStatus(
  available: number,
  total: number
): LibraryBook["status"] {
  if (available <= 0) return "CHECKED_OUT";
  if (available <= Math.max(2, Math.floor(total * 0.25))) return "LOW_STOCK";
  return "AVAILABLE";
}

function ensureTenantBooks(tenantId: string): LibraryBook[] {
  const existing = bookStore.filter((b) => b.tenantId === tenantId);
  if (existing.length > 0) return existing;
  return INITIAL_BOOKS.map((b) => ({ ...b, tenantId }));
}

function ensureTenantOverdue(tenantId: string): LibraryOverdueAlert[] {
  const existing = overdueStore.filter((o) => o.tenantId === tenantId);
  if (existing.length > 0) return existing;
  return INITIAL_OVERDUE.map((o) => ({ ...o, tenantId }));
}

export const libraryService = {
  async listBooks(
    tenantId: string,
    params: {
      search?: string;
      category?: string;
      status?: "ALL" | LibraryBook["status"] | "NEW_ARRIVALS";
    } = {}
  ): Promise<LibraryBook[]> {
    await simulateLatency(180);
    const { search = "", category = "ALL", status = "ALL" } = params;
    const query = search.trim().toLowerCase();

    return ensureTenantBooks(tenantId).filter((book) => {
      if (
        category !== "ALL" &&
        book.category.toLowerCase() !== category.toLowerCase()
      ) {
        return false;
      }
      if (status === "NEW_ARRIVALS") {
        if (!book.isNewArrival) return false;
      } else if (status !== "ALL" && book.status !== status) {
        return false;
      }
      if (!query) return true;

      return (
        book.title.toLowerCase().includes(query) ||
        book.author.toLowerCase().includes(query) ||
        book.isbn.toLowerCase().includes(query) ||
        book.category.toLowerCase().includes(query) ||
        book.shelfLocation.toLowerCase().includes(query)
      );
    });
  },

  async listCategories(tenantId: string): Promise<string[]> {
    await simulateLatency(60);
    const set = new Set<string>();
    ensureTenantBooks(tenantId).forEach((b) => set.add(b.category));
    return Array.from(set).sort();
  },

  async checkoutBook(
    tenantId: string,
    bookId: string,
    borrowerName: string
  ): Promise<LibraryBook | null> {
    await simulateLatency(200);
    let idx = bookStore.findIndex(
      (b) => b.tenantId === tenantId && b.id === bookId
    );
    if (idx === -1) {
      const seed = INITIAL_BOOKS.find((b) => b.id === bookId);
      if (!seed) return null;
      bookStore.push({ ...seed, tenantId });
      idx = bookStore.length - 1;
    }

    const current = bookStore[idx];
    if (current.availableCopies <= 0) return current;

    const nextAvailable = current.availableCopies - 1;
    const due = new Date();
    due.setDate(due.getDate() + 14);

    bookStore[idx] = {
      ...current,
      availableCopies: nextAvailable,
      status: computeBookStatus(nextAvailable, current.totalCopies),
      borrowerName: borrowerName.trim() || "Registered Scholar",
      dueDate: due.toISOString().slice(0, 10),
    };
    return bookStore[idx];
  },

  async returnBook(
    tenantId: string,
    bookId: string
  ): Promise<LibraryBook | null> {
    await simulateLatency(180);
    let idx = bookStore.findIndex(
      (b) => b.tenantId === tenantId && b.id === bookId
    );
    if (idx === -1) {
      const seed = INITIAL_BOOKS.find((b) => b.id === bookId);
      if (!seed) return null;
      bookStore.push({ ...seed, tenantId });
      idx = bookStore.length - 1;
    }

    const current = bookStore[idx];
    const nextAvailable = Math.min(
      current.totalCopies,
      current.availableCopies + 1
    );

    bookStore[idx] = {
      ...current,
      availableCopies: nextAvailable,
      status: computeBookStatus(nextAvailable, current.totalCopies),
      borrowerName:
        nextAvailable === current.totalCopies ? undefined : current.borrowerName,
      dueDate:
        nextAvailable === current.totalCopies ? undefined : current.dueDate,
    };
    return bookStore[idx];
  },

  async addBook(
    tenantId: string,
    input: {
      title: string;
      author: string;
      isbn: string;
      category: string;
      totalCopies: number;
      shelfLocation: string;
    }
  ): Promise<LibraryBook> {
    await simulateLatency(220);
    const copies = Math.max(1, input.totalCopies);
    const created: LibraryBook = {
      id: `lib_${Date.now()}`,
      tenantId,
      title: input.title,
      author: input.author,
      isbn: input.isbn,
      category: input.category,
      totalCopies: copies,
      availableCopies: copies,
      shelfLocation: input.shelfLocation || "GEN-A1",
      status: computeBookStatus(copies, copies),
      isNewArrival: true,
    };
    bookStore.unshift(created);
    return created;
  },

  async listOverdueAlerts(tenantId: string): Promise<LibraryOverdueAlert[]> {
    await simulateLatency(100);
    return ensureTenantOverdue(tenantId);
  },

  async sendOverdueReminder(
    tenantId: string,
    alertId: string
  ): Promise<LibraryOverdueAlert | null> {
    await simulateLatency(160);
    let idx = overdueStore.findIndex(
      (o) => o.tenantId === tenantId && o.id === alertId
    );
    if (idx === -1) {
      const seed = INITIAL_OVERDUE.find((o) => o.id === alertId);
      if (!seed) return null;
      overdueStore.push({ ...seed, tenantId });
      idx = overdueStore.length - 1;
    }
    overdueStore[idx] = { ...overdueStore[idx], reminded: true };
    return overdueStore[idx];
  },
};
