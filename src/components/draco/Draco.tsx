import { forwardRef, lazy, Suspense } from "react";
import type { ElementType, HTMLAttributes, ReactNode, ButtonHTMLAttributes } from "react";

// Draco UI (web-lite). Only the designs the Dragon theme uses are vendored; the
// stylesheet pulls in their WebP art, which the browser fetches only when an
// element using that design is actually rendered.
import "@/vendor/draco/draco.css";

import { cn } from "@/lib/utils";

export type FrameVariant = "red-wing-crest" | "claw-corners-wide";
export type LabelVariant = "red-chevron-fang" | "crimson-arc-wings";
export type ButtonVariant = "red-fang-plate" | "crimson-iron";
export type DracoSize = "xs" | "sm" | "md" | "lg" | "xl";

type FrameProps = HTMLAttributes<HTMLElement> & {
  variant?: FrameVariant;
  size?: DracoSize;
  as?: ElementType;
};

/** A stretchable dragon frame around any content. */
export const DracoFrame = forwardRef<HTMLElement, FrameProps>(function DracoFrame(
  { variant = "red-wing-crest", size, as: As = "div", className, children, ...rest },
  ref,
) {
  return (
    <As
      ref={ref}
      className={cn("dxf", `dxf-${variant}`, size && `dxf-${size}`, className)}
      {...rest}
    >
      {children}
    </As>
  );
});

type LabelProps = HTMLAttributes<HTMLElement> & {
  variant?: LabelVariant;
  size?: DracoSize;
  as?: ElementType;
};

/** An ornamental title plate. */
export const DracoLabel = forwardRef<HTMLElement, LabelProps>(function DracoLabel(
  { variant = "red-chevron-fang", size = "md", as: As = "span", className, children, ...rest },
  ref,
) {
  return (
    <As ref={ref} className={cn("dxl", `dxl-${variant}`, `dxl-${size}`, className)} {...rest}>
      {children}
    </As>
  );
});

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: DracoSize;
  href?: string;
  target?: string;
  rel?: string;
};

/** A dragon button; renders an <a> when given an href. */
export const DracoButton = forwardRef<HTMLElement, ButtonProps>(function DracoButton(
  { variant = "red-fang-plate", size = "md", href, className, children, type = "button", ...rest },
  ref,
) {
  const cls = cn("dxb", `dxb-${variant}`, `dxb-${size}`, className);
  if (href) {
    const { target, rel } = rest;
    return (
      <a ref={ref as never} className={cls} href={href} target={target} rel={rel}>
        {children}
      </a>
    );
  }
  return (
    <button ref={ref as never} className={cls} type={type} {...rest}>
      {children}
    </button>
  );
});

// The 3D close button ships its artwork inline (~250 KB), so it is only downloaded
// the first time a dialog opens while the Dragon theme is active.
const DracoCloseLazy = lazy(() => import("./DracoClose"));

export function DracoClose({
  onClose,
  size = "xs",
  fallback,
}: {
  onClose?: (() => void) | undefined;
  size?: DracoSize | string;
  fallback?: ReactNode;
}) {
  return (
    <Suspense fallback={fallback ?? null}>
      <DracoCloseLazy onClose={onClose} size={size} />
    </Suspense>
  );
}
