import * as React from "react";
import { cn } from "../lib/cn";

export interface HeroProps extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  cta?: React.ReactNode;
  media?: React.ReactNode;
}

export const Hero = React.forwardRef<HTMLDivElement, HeroProps>(
  ({ className, eyebrow, title, subtitle, cta, media, ...props }, ref) => (
    <section
      ref={ref}
      className={cn(
        "relative overflow-hidden rounded-3xl border border-border/70 bg-reef-radiance px-10 py-14 text-foreground shadow-card",
        "before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_top_left,_rgba(var(--reef-secondary-200),0.28),_transparent_55%)]",
        className,
      )}
      {...props}
    >
      <div className="relative z-10 flex flex-col gap-12 md:flex-row md:items-center">
        <div className="max-w-2xl space-y-5">
          {eyebrow && <span className="text-xs font-semibold uppercase tracking-widest text-secondary">{eyebrow}</span>}
          <h1 className="text-4xl font-semibold leading-tight text-gradient md:text-5xl">{title}</h1>
          {subtitle && <p className="max-w-xl text-base text-muted-foreground md:text-lg">{subtitle}</p>}
          {cta && <div className="flex flex-wrap items-center gap-3">{cta}</div>}
        </div>
        {media && <div className="ml-auto w-full max-w-md">{media}</div>}
      </div>
      <div className="pointer-events-none absolute inset-x-0 -bottom-40 h-80 rounded-full bg-primary/30 blur-3xl" aria-hidden />
    </section>
  ),
);

Hero.displayName = "Hero";
