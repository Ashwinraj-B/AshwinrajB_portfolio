import { forwardRef, useEffect, useRef, useState } from "react";
import type { HTMLAttributes, ReactNode } from "react";

import { DracoButton, DracoFrame, DracoLabel } from "@/components/draco/Draco";
import { Button } from "@/components/ui/button";
import { useDragon } from "@/hooks/useDragon";
import { cn } from "@/lib/utils";

/**
 * Building blocks for the floating layout. Each one renders glass panels in the
 * Light (gold) and Dark (violet) themes, and Draco UI dragon frames, plates and
 * buttons in the Dragon theme.
 */

/** A full-width section that floats above the fixed background. */
export function FloatingSection({
  id,
  index,
  title,
  children,
  className,
}: {
  id?: string;
  index?: string;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const dragon = useDragon();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [revealReady, setRevealReady] = useState(false);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }
    setRevealReady(true);
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Reveal on entry and fade away again after the section leaves view.
        if (entry) setRevealed(entry.isIntersecting);
      },
      // Threshold zero is important for tall sections: any visible portion counts.
      { threshold: 0, rootMargin: "-2% 0px -4% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const heading = title ? <SectionHeading index={index} title={title} /> : null;
  return (
    <section
      ref={sectionRef}
      id={id}
      data-reveal
      className={cn(
        "floating-flow-section scroll-mt-28",
        revealReady && "reveal-section",
        revealed && "is-revealed",
      )}
    >
      {dragon ? (
        <DracoFrame
          variant="red-wing-crest"
          className={cn("draco-section portfolio-section-surface", className)}
        >
          {heading}
          {children}
        </DracoFrame>
      ) : (
        <div
          className={cn("float-panel portfolio-section-surface rounded-3xl p-6 sm:p-10", className)}
        >
          {heading}
          {children}
        </div>
      )}
    </section>
  );
}

export function SectionHeading({ index, title }: { index?: string | undefined; title: string }) {
  const dragon = useDragon();
  if (dragon) {
    return (
      <div className="mb-8 flex justify-center">
        <DracoLabel as="h2" variant="red-chevron-fang" size="lg">
          {index ? <span className="mr-2 opacity-70">{index}</span> : null}
          {title}
        </DracoLabel>
      </div>
    );
  }
  return (
    <div className="mb-8 flex items-baseline gap-4">
      {index ? <span className="font-mono text-sm text-accent">{index}</span> : null}
      <h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2>
      <span className="rule-line hidden h-px flex-1 sm:block" />
    </div>
  );
}

type CardProps = HTMLAttributes<HTMLElement> & { as?: "article" | "div" | "li" };

/** A card nested inside a floating section. Forwards its ref so it can be a hover trigger. */
export const FloatingCard = forwardRef<HTMLElement, CardProps>(function FloatingCard(
  { as: As = "article", className, children, ...rest },
  ref,
) {
  const dragon = useDragon();
  if (dragon) {
    return (
      <DracoFrame
        as={As}
        ref={ref}
        variant="claw-corners-wide"
        className={cn("draco-card", className)}
        {...rest}
      >
        {children}
      </DracoFrame>
    );
  }
  const Tag = As as "article";
  return (
    <Tag ref={ref as never} className={cn("card-surface rounded-2xl", className)} {...rest}>
      {children}
    </Tag>
  );
});

/** Wraps popup content (README / certificate / photo) in a dragon frame in the Dragon theme. */
export function PopupSurface({ children }: { children: ReactNode }) {
  const dragon = useDragon();
  if (!dragon) return <>{children}</>;
  return (
    <DracoFrame variant="claw-corners-wide" className="draco-card">
      {children}
    </DracoFrame>
  );
}

/** Call-to-action link: a Draco button in the Dragon theme, a normal button otherwise. */
export function CtaLink({
  href,
  variant = "primary",
  external,
  children,
}: {
  href: string;
  variant?: "primary" | "secondary" | "ghost";
  external?: boolean;
  children: ReactNode;
}) {
  const dragon = useDragon();
  const ext = external ? { target: "_blank", rel: "noreferrer" } : {};
  if (dragon) {
    return (
      <DracoButton
        href={href}
        variant={variant === "primary" ? "red-fang-plate" : "crimson-iron"}
        size="md"
        {...ext}
      >
        {children}
      </DracoButton>
    );
  }
  return (
    <Button asChild variant={variant === "primary" ? "default" : variant}>
      <a href={href} {...ext}>
        {children}
      </a>
    </Button>
  );
}
