export type DracoCloseSize = "xs" | "sm" | "md" | "lg" | "xl";
export interface DracoCloseOptions { size?: DracoCloseSize | string; label?: string; onClose?: (e: CustomEvent) => void }
export function install(): void;
export function inner(label?: string): string;
export function bind(box: HTMLElement): HTMLElement;
export function create(options?: DracoCloseOptions): HTMLElement;
export function upgrade(scope?: ParentNode): void;
export const defs: string; export const sizes: Record<DracoCloseSize, string>;
declare const _default: { install: typeof install; inner: typeof inner; bind: typeof bind; create: typeof create; upgrade: typeof upgrade; defs: string; sizes: Record<DracoCloseSize, string> };
export default _default;
