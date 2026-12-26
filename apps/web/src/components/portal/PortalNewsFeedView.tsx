"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Calendar,
  Clock,
  FlaskConical,
  Megaphone,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { usePortalWard } from "@/contexts/PortalWardProvider";
import { SearchInput } from "@/components/ui/SearchInput";
import {
  FadeIn,
  PageTransition,
  SlideOver,
  StaggerItem,
  StaggerList,
} from "@/components/motion";
import type { PortalNewsArticle, PortalNewsCategory } from "@/lib/api";
import { cn } from "@/lib/utils";

const CATEGORIES: ("All" | PortalNewsCategory)[] = [
  "All",
  "Academics",
  "Sports",
  "Announcements",
  "Library",
  "Community",
];

export function PortalNewsFeedView() {
  const { tenant } = useTenant();
  const { news, loading, toggleNewsBookmark } = usePortalWard();

  const [category, setCategory] = useState<"All" | PortalNewsCategory>("All");
  const [savedOnly, setSavedOnly] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeArticle, setActiveArticle] = useState<PortalNewsArticle | null>(
    null
  );

  const featuredArticle = useMemo(
    () => news.find((n) => n.featured) ?? news[0] ?? null,
    [news]
  );

  const filteredNews = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return news.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (savedOnly && !item.bookmarked) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.excerpt.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q)
      );
    });
  }, [news, category, savedOnly, debouncedSearch]);

  const getCategoryIcon = (cat: PortalNewsCategory) => {
    switch (cat) {
      case "Sports":
        return Trophy;
      case "Library":
        return BookOpen;
      case "Academics":
        return FlaskConical;
      case "Announcements":
        return Calendar;
      default:
        return Megaphone;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-64 rounded-card-lg bg-surface-container" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-64 rounded-card-lg bg-surface-container" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="space-y-8">
        {/* Header */}
        <FadeIn>
          <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                Academic Curator • {tenant.shortName}
              </p>
              <h1 className="text-3xl lg:text-4xl font-extrabold text-primary tracking-tight mt-1">
                School News Feed
              </h1>
              <p className="text-on-surface-variant text-sm mt-1.5">
                Campus highlights, library arrivals, holiday schedules, and
                academic showcases.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSavedOnly((prev) => !prev)}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold transition-colors self-start lg:self-auto",
                savedOnly
                  ? "bg-primary text-on-primary shadow-sm"
                  : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
              )}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{savedOnly ? "Showing Saved Articles" : "Saved Articles"}</span>
            </button>
          </header>
        </FadeIn>

        {/* Featured Editorial Hero Banner (#27 expanded for desktop) */}
        {featuredArticle && category === "All" && !debouncedSearch && !savedOnly && (
          <FadeIn delay={0.04}>
            <section className="relative overflow-hidden rounded-card-lg bg-primary-gradient text-on-primary p-7 sm:p-10 shadow-floating">
              <div className="pointer-events-none absolute -right-12 -top-12 w-64 h-64 bg-secondary-container/30 rounded-full blur-3xl" />
              <div className="pointer-events-none absolute -left-12 -bottom-16 w-56 h-56 bg-white/10 rounded-full blur-3xl" />

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8 space-y-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="bg-secondary-container text-on-secondary px-3 py-1 rounded-full text-[10px] font-extrabold tracking-widest uppercase">
                      Featured
                    </span>
                    <span className="text-xs font-medium text-on-primary/80">
                      {featuredArticle.dateLabel} • {featuredArticle.readTime}
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                    {featuredArticle.title}
                  </h2>

                  <p className="text-sm sm:text-base text-on-primary/85 max-w-2xl leading-relaxed">
                    {featuredArticle.excerpt}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveArticle(featuredArticle)}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-surface-container-lowest text-primary font-bold text-sm hover:bg-primary-fixed active:scale-95 transition-all"
                    >
                      <span>Read Full Story</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleNewsBookmark(featuredArticle.id)}
                      className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-on-primary text-xs font-bold transition-colors"
                    >
                      <Bookmark
                        className={cn(
                          "w-4 h-4",
                          featuredArticle.bookmarked && "fill-current"
                        )}
                      />
                      <span>
                        {featuredArticle.bookmarked ? "Saved" : "Bookmark"}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-4 hidden lg:flex flex-col justify-between p-6 rounded-3xl bg-white/10 backdrop-blur-md border border-white/15 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-secondary-container text-on-secondary flex items-center justify-center shadow-md">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-on-primary/75">
                      Published By
                    </p>
                    <p className="text-sm font-extrabold mt-0.5">
                      {featuredArticle.author}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-on-primary/80">
                    <Sparkles className="w-4 h-4 text-secondary-fixed" />
                    <span>Campus-wide family edition</span>
                  </div>
                </div>
              </div>
            </section>
          </FadeIn>
        )}

        {/* Filter Bar: Categories + Debounced Search */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  "px-4 py-2 rounded-full text-xs font-bold transition-all active:scale-95",
                  category === cat
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container shadow-ambient"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            onDebouncedChange={setDebouncedSearch}
            placeholder="Search news & announcements..."
            variant="pill"
            className="w-full lg:w-72 h-10"
          />
        </section>

        {/* Responsive Multi-Column News Grid */}
        {filteredNews.length === 0 ? (
          <div className="bg-surface-container-lowest p-12 rounded-card-lg text-center shadow-ambient">
            <p className="text-base font-bold text-on-surface">
              No school updates match your filter
            </p>
            <p className="text-xs text-on-surface-variant mt-1">
              Try switching categories or clearing your search query.
            </p>
          </div>
        ) : (
          <StaggerList className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredNews.map((article) => {
              const Icon = getCategoryIcon(article.category);
              const bannerBg =
                article.accentTone === "secondary"
                  ? "from-secondary-fixed/80 to-tertiary-fixed/50 text-secondary"
                  : article.accentTone === "tertiary"
                  ? "from-tertiary-fixed/80 to-surface-container text-tertiary"
                  : "from-primary-fixed/80 to-surface-container text-primary";

              return (
                <StaggerItem key={article.id}>
                  <article
                    className={cn(
                      "h-full bg-surface-container-lowest rounded-card-lg shadow-ambient overflow-hidden flex flex-col justify-between transition-transform duration-fast hover:-translate-y-0.5",
                      article.important &&
                        "border-l-4 border-secondary-container bg-surface-container-low/60"
                    )}
                  >
                    <div>
                      {/* Visual Editorial Header Strip (non-announcement cards) */}
                      {!article.important ? (
                        <div
                          className={cn(
                            "h-36 bg-gradient-to-br p-5 flex flex-col justify-between",
                            bannerBg
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span className="px-3 py-1 rounded-full bg-surface-container-lowest/90 text-[10px] font-extrabold uppercase tracking-wider text-on-surface">
                              {article.category}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleNewsBookmark(article.id)}
                              aria-label="Toggle bookmark"
                              className="w-8 h-8 rounded-full bg-surface-container-lowest/90 flex items-center justify-center text-primary hover:scale-105 transition-transform"
                            >
                              <Bookmark
                                className={cn(
                                  "w-4 h-4",
                                  article.bookmarked && "fill-current"
                                )}
                              />
                            </button>
                          </div>
                          <div className="w-11 h-11 rounded-2xl bg-surface-container-lowest/85 flex items-center justify-center shadow-sm">
                            <Icon className="w-5 h-5" />
                          </div>
                        </div>
                      ) : (
                        <div className="px-6 pt-6 flex items-center justify-between gap-2">
                          <div className="w-10 h-10 rounded-2xl bg-secondary-fixed text-secondary flex items-center justify-center">
                            <Calendar className="w-5 h-5" />
                          </div>
                          <span className="text-[11px] font-extrabold text-secondary uppercase tracking-wider">
                            Important Announcement
                          </span>
                        </div>
                      )}

                      <div className="p-6 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-outline">
                          <span>{article.dateLabel}</span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {article.readTime}
                          </span>
                        </div>

                        <h3 className="text-lg font-extrabold text-on-surface leading-snug">
                          {article.title}
                        </h3>

                        <p className="text-sm text-on-surface-variant leading-relaxed line-clamp-3">
                          {article.excerpt}
                        </p>
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-2 flex items-center justify-between gap-3">
                      <span className="text-[11px] font-semibold text-on-surface-variant truncate">
                        {article.author}
                      </span>

                      <button
                        type="button"
                        onClick={() => setActiveArticle(article)}
                        className={cn(
                          "inline-flex items-center gap-1.5 text-xs font-bold shrink-0 transition-colors",
                          article.important
                            ? "px-4 py-2 rounded-full bg-surface-container-lowest text-primary shadow-sm hover:bg-primary-fixed/50"
                            : "text-primary hover:underline"
                        )}
                      >
                        <span>{article.important ? "Details" : "Read More"}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                </StaggerItem>
              );
            })}
          </StaggerList>
        )}
      </div>

      {/* Article Reader SlideOver */}
      <SlideOver
        open={activeArticle !== null}
        onClose={() => setActiveArticle(null)}
        title={activeArticle?.title ?? ""}
        description={
          activeArticle
            ? `${activeArticle.category} • ${activeArticle.dateLabel} • ${activeArticle.author}`
            : ""
        }
        widthClassName="max-w-xl"
      >
        {activeArticle && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <span className="px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed text-xs font-extrabold uppercase tracking-wider">
                {activeArticle.category}
              </span>
              <button
                type="button"
                onClick={() => {
                  void toggleNewsBookmark(activeArticle.id);
                  setActiveArticle((prev) =>
                    prev ? { ...prev, bookmarked: !prev.bookmarked } : null
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface-container hover:bg-surface-container-high text-xs font-bold text-primary transition-colors"
              >
                <Bookmark
                  className={cn(
                    "w-3.5 h-3.5",
                    activeArticle.bookmarked && "fill-current"
                  )}
                />
                <span>{activeArticle.bookmarked ? "Saved" : "Save"}</span>
              </button>
            </div>

            <div className="space-y-4">
              {activeArticle.body.map((paragraph, i) => (
                <p
                  key={i}
                  className="text-sm text-on-surface leading-relaxed"
                >
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low text-xs text-on-surface-variant">
              Published by <strong className="text-on-surface">{activeArticle.author}</strong>{" "}
              for {tenant.name} families.
            </div>
          </div>
        )}
      </SlideOver>
    </PageTransition>
  );
}
