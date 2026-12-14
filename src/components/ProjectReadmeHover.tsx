import { lazy, Suspense, type ReactElement } from "react";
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
  if (!q.data) {
    return (
      <p className="text-sm text-muted-foreground">
        This repository doesn&apos;t have a README yet (or GitHub couldn&apos;t be reached).
      </p>
    );
  }
  return (
    <Suspense fallback={<Skeleton className="h-24 w-full" />}>
      <ReadmeMarkdown source={q.data} owner={repo.owner} repo={repo.repo} />
    </Suspense>
  );
}

/** Hovering the wrapped project card opens a rendered preview of its GitHub README. */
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
  if (!repo) return children;
  return (
    <HoverCard openDelay={350} closeDelay={150}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent
        side="bottom"
        align="center"
        sideOffset={8}
        collisionPadding={16}
        className="w-[min(36rem,calc(100vw-2rem))] p-0"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
          <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
            <BookOpen className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate">README · {title}</span>
          </p>
          <a
            href={repoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1 text-xs text-primary hover:underline"
          >
            Open on GitHub <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
        <div className="max-h-[22rem] overflow-y-auto px-4 py-3">
          <ReadmeBody repo={repo} />
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}

/** Tap/click version for touch screens (where hovering is not possible). */
export function ReadmeButton({ repoUrl, title }: { repoUrl: string; title: string }) {
  const repo = parseRepo(repoUrl);
  if (!repo) return null;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1 text-primary hover:underline"
        >
          README <BookOpen className="h-3.5 w-3.5" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>README from GitHub</DialogDescription>
        </DialogHeader>
        <ReadmeBody repo={repo} />
      </DialogContent>
    </Dialog>
  );
}
