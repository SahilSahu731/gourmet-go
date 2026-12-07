/**
 * Shared class names for the GourmetGo design system (dark; styled after sahillsahu.com and
 * fitsync.top). Tokens live in src/app/globals.css; this file only composes them so every
 * screen uses the same buttons, chips, fields and surfaces.
 */

const press =
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background-color,color,box-shadow,transform,opacity,filter] duration-200 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 [&_svg]:shrink-0";

/** Button sizes. `md` is 44px tall, a comfortable touch target. */
const sizes = {
  sm: "h-9 rounded-full px-4 type-subhead [&_svg]:size-4",
  md: "h-11 rounded-full px-5 type-subhead [&_svg]:size-[18px]",
  lg: "h-[52px] rounded-[14px] px-7 text-[15px] font-semibold [&_svg]:size-5",
  icon: "size-11 rounded-full [&_svg]:size-5",
  iconSm: "size-9 rounded-full [&_svg]:size-[18px]",
} as const;

const variants = {
  /** Saffron gradient: the one primary action on a screen. */
  primary:
    "shine bg-brand text-primary-foreground font-semibold shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_0_0_1px_rgb(255_166_43/0.45),0_10px_36px_-10px_rgb(255_122_26/0.7)] hover:brightness-110 hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_0_0_1px_rgb(255_166_43/0.6),0_14px_44px_-8px_rgb(255_122_26/0.85)]",
  /** Dark, hairline border. */
  secondary: "bg-elevated text-foreground ring-1 ring-inset ring-border hover:bg-[#1c1c1c]",
  /** Saffron label on a faint saffron fill. */
  tinted: "bg-tint/10 text-tint ring-1 ring-inset ring-tint/20 hover:bg-tint/15",
  /** Borderless. */
  plain: "text-tint hover:bg-tint/10",
  /** White pill, for nav-level calls to action. */
  inverse: "bg-foreground text-background font-semibold hover:bg-white",
  ghost: "text-muted-foreground hover:bg-fill hover:text-foreground",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

export function btn(variant: ButtonVariant = "primary", size: ButtonSize = "md") {
  return `${press} ${sizes[size]} ${variants[variant]}`;
}

/** sahillsahu.com-style pill: dark pill whose trailing icon sits in a white circle. */
export const arrowPill =
  "group inline-flex h-12 shrink-0 items-center gap-3 rounded-full bg-[#0c0c0d] pl-6 pr-1.5 text-[15px] font-medium text-foreground ring-1 ring-inset ring-border transition-colors hover:bg-[#151516] [&>span:last-child]:flex [&>span:last-child]:size-9 [&>span:last-child]:items-center [&>span:last-child]:justify-center [&>span:last-child]:rounded-full [&>span:last-child]:bg-white [&>span:last-child]:text-black [&>span:last-child]:transition-transform hover:[&>span:last-child]:translate-x-0.5";

/** Filter pill. */
export function chip(active: boolean) {
  return `inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 type-subhead font-medium transition-colors duration-200 [&_svg]:size-4 ${
    active
      ? "bg-foreground text-background"
      : "bg-card text-muted-foreground ring-1 ring-inset ring-border hover:text-foreground hover:ring-white/20"
  }`;
}

/** Segmented control container + segment. */
export const segmented =
  "inline-flex w-full items-stretch gap-1 rounded-full bg-card p-1 ring-1 ring-inset ring-border sm:w-auto";
export function segment(active: boolean) {
  return `flex min-h-8 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 type-footnote font-medium transition-all duration-200 [&_svg]:size-4 sm:flex-none sm:px-4 sm:type-subhead ${
    active ? "bg-segment text-foreground" : "text-muted-foreground hover:text-foreground"
  }`;
}

/** Text input. */
export const field =
  "h-12 w-full rounded-[14px] bg-card px-4 type-body text-foreground ring-1 ring-inset ring-input transition-shadow placeholder:text-[#6f6f6f] focus:outline-none focus:ring-2 focus:ring-tint/70 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive";

/** Text input with a leading icon (position the icon at left-4). */
export const fieldIcon = field.replace("px-4", "pl-11 pr-4");

/** Search field. */
export const searchField = fieldIcon;

/** Content surfaces. */
export const card = "rounded-[24px] surface";
export const cardPad = "rounded-[24px] surface p-5 sm:p-6";
export const groupedList = "grouped overflow-hidden rounded-[24px] surface";

/** Section header above a grouped card. */
export const sectionLabel = "px-1 pb-2.5 type-eyebrow text-muted-foreground";

/** Small badge above a headline (fitsync.top). */
export const badge =
  "inline-flex items-center gap-2 rounded-full bg-card px-3.5 py-1.5 type-footnote text-muted-foreground ring-1 ring-inset ring-border";

/** Inline text link. */
export const link = "font-medium text-tint underline-offset-4 hover:underline";

/** Page container widths. */
export const page = {
  wide: "mx-auto w-full max-w-[1200px] px-5 sm:px-8",
  regular: "mx-auto w-full max-w-[1000px] px-5 sm:px-8",
  narrow: "mx-auto w-full max-w-[640px] px-5 sm:px-6",
} as const;
