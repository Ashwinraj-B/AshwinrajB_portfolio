import { useEffect, useRef } from "react";

import "@/vendor/draco/draco-close.css";
import { bind, inner, install, sizes } from "@/vendor/draco/draco-close.mjs";

/** The Draco 3D dragon close button, wrapped for React. Fires `onClose` on click. */
export default function DracoClose({
  onClose,
  size,
}: {
  onClose?: (() => void) | undefined;
  size?: string | undefined;
}) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    install();
    if (box.current) bind(box.current);
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el || !onClose) return;
    const handler = () => onClose();
    el.addEventListener("dragon-close", handler);
    return () => el.removeEventListener("dragon-close", handler);
  }, [onClose]);

  const width = size ? ((sizes as Record<string, string>)[size] ?? size) : undefined;
  return (
    <div
      ref={box}
      className="dragon-close"
      style={width ? ({ "--w": width } as React.CSSProperties) : undefined}
      dangerouslySetInnerHTML={{ __html: inner("Close") }}
    />
  );
}
