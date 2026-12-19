import { lazy, Suspense, useState, type ReactElement } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, ArrowUpRight } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { fetchReadme, parseRepo, type RepoRef } from "@/lib/readme";
import { DracoClose } from "@/components/draco/Draco";
import { PopupSurface } from "@/components/Floating";
import { usePopupClass } from "@/hooks/usePopupClass";
import { useDragon } from "@/hooks/useDragon";
import { useEscapeClose } from "@/hooks/useEscapeClose";
import { cn } from "@/lib/utils";
import { HOVER_POPUP_CLOSE_DELAY_MS, HOVER_POPUP_DELAY_MS } from "@/lib/ui";

// The markdown renderer is only downloaded the first time a README is opened.
const ReadmeMarkdown = lazy(() => import("@/components/ReadmeMarkdown"));

function ReadmeBody({ repo }: { repo: RepoRef }) {
  const q = useQuery({
    queryKey: ["readme", repo.owner, repo.repo],
    queryFn: () => fetchReadme(repo),
    staleTime: 60 * 60 * 1000,
    retry: false,
  });

  if (q.isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    );
  }
  if (q.isError) {
    return (
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>GitHub couldn&apos;t be reached, so the README could not be loaded.</p>
        <button
          type="button"
          onClick={() => void q.refetch()}
          className="text-link hover:underline"
        >
          Try again
        </button>
      </div>
    );
  }
  if (!q.data?.trim()) {
    return (
      <p className="text-sm text-muted-foreground">
        This repository doesn&apos;t have a README yet.
      </p>
    );
  }
  return (
    <Suspense fallback={<Skeleton className="h-24 w-full" />}>
      <ReadmeMarkdown source={q.data} owner={repo.owner} repo={repo.repo} />
    </Suspense>
  );
}

/** Resting the pointer on the wrapped project card for 1 second opens its GitHub README. */
export function ProjectReadmeHover({
  repoUrl,
  title,
  children,
}: {
  repoUrl: string;
  title: string;
  children: ReactElement;
}) {
  const repo = parseRepo(repoUrl);
  const popupClass = usePopupClass();
  if (!repo) return children;
  return (
    <HoverCard openDelay={HOVER_POPUP_DELAY_MS} closeDelay={HOVER_POPUP_CLOSE_DELAY_MS}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent
        side="bottom"
        align="center"
        sideOffset={8}
        collisionPadding={16}
        className={cn("w-[min(36rem,calc(100vw-2rem))] p-0", popupClass)}
      >
        <PopupSurface>
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <BookOpen className="h-4 w-4 shrink-0 text-link" />
              <span className="truncate">README · {title}</span>
            </p>
            <a
              href={repoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1 text-xs text-link hover:underline"
            >
              Open on GitHub <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
          <div className="max-h-[min(28rem,65vh)] overflow-y-auto overscroll-contain px-4 py-3">
            <ReadmeBody repo={repo} />
          </div>
        </PopupSurface>
      </HoverCardContent>
    </HoverCard>
  );
}

/** Tap/click version for touch screens (where hovering is not possible). */
export function ReadmeButton({ repoUrl, title }: { repoUrl: string; title: string }) {
  const repo = parseRepo(repoUrl);
  const dragon = useDragon();
  const [open, setOpen] = useState(false);
  useEscapeClose(open, () => setOpen(false));
  if (!repo) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="inline-flex items-center gap-1 text-link hover:underline">
          README <BookOpen className="h-3.5 w-3.5" />
        </button>
      </DialogTrigger>
      <DialogContent hideClose={dragon} className="max-h-[85vh] max-w-2xl overflow-y-auto">
        {dragon ? (
          <div className="absolute right-2 top-2 z-10">
            <DracoClose size="xs" onClose={() => setOpen(false)} />
          </div>
        ) : null}
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>README from GitHub</DialogDescription>
        </DialogHeader>
        <ReadmeBody repo={repo} />
      </DialogContent>
    </Dialog>
  );
}
