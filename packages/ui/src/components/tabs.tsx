'use client';

import * as React from "react";
import { cn } from "../lib/cn";
import { composeRefs } from "../lib/refs";

type TabsOrientation = "horizontal" | "vertical";

type TabsContextValue = {
  value: string;
  setValue: (next: string) => void;
  orientation: TabsOrientation;
  registerTrigger: (id: string, el: HTMLButtonElement | null) => void;
};

const TabsContext = React.createContext<TabsContextValue | null>(null);

export interface TabsProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: TabsOrientation;
}

export const Tabs = ({
  value,
  defaultValue,
  onValueChange,
  className,
  children,
  orientation = "horizontal",
  ...props
}: TabsProps) => {
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = React.useState(defaultValue ?? "");
  const triggersRef = React.useRef<Map<string, HTMLButtonElement | null>>(new Map());

  const currentValue = isControlled ? value! : internalValue;

  const setValue = React.useCallback(
    (next: string) => {
      if (!isControlled) {
        setInternalValue(next);
      }
      onValueChange?.(next);
    },
    [isControlled, onValueChange],
  );

  const registerTrigger = React.useCallback((id: string, el: HTMLButtonElement | null) => {
    triggersRef.current.set(id, el);
  }, []);

  const focusNextTrigger = (direction: 1 | -1, currentId: string) => {
    const entries = Array.from(triggersRef.current.entries()).filter(([, el]) => Boolean(el));
    if (!entries.length) return;
    const index = entries.findIndex(([id]) => id === currentId);
    const nextIndex = index === -1 ? 0 : (index + direction + entries.length) % entries.length;
    const next = entries[nextIndex][1];
    next?.focus();
  };

  const contextValue = React.useMemo(
    () => ({ value: currentValue, setValue, orientation, registerTrigger }),
    [currentValue, orientation, registerTrigger, setValue],
  );

  return (
    <TabsContext.Provider value={contextValue}>
      <div
        className={cn("flex flex-col gap-4", orientation === "vertical" && "md:flex-row", className)}
        {...props}
        onKeyDown={(event) => {
          const target = event.target as HTMLButtonElement;
          if (target?.dataset?.tabsTrigger !== "true") return;
          if (orientation === "horizontal") {
            if (event.key === "ArrowRight") {
              event.preventDefault();
              focusNextTrigger(1, target.value);
            } else if (event.key === "ArrowLeft") {
              event.preventDefault();
              focusNextTrigger(-1, target.value);
            }
          } else {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              focusNextTrigger(1, target.value);
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              focusNextTrigger(-1, target.value);
            }
          }
        }}
      >
        {children}
      </div>
    </TabsContext.Provider>
  );
};

export const TabsList = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      role="tablist"
      className={cn(
        "inline-flex flex-wrap items-center gap-2 rounded-full border border-border/70 bg-surface/60 p-1 backdrop-blur",
        className,
      )}
      {...props}
    />
  ),
);

TabsList.displayName = "TabsList";

export interface TabsTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
}

export const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ className, value, children, ...props }, ref) => {
    const context = React.useContext(TabsContext);
    if (!context) {
      throw new Error("TabsTrigger must be used within Tabs");
    }
    const { setValue, value: active, registerTrigger } = context;
    const isActive = active === value;
    const localRef = React.useRef<HTMLButtonElement | null>(null);

    React.useEffect(() => {
      registerTrigger(value, localRef.current);
      return () => registerTrigger(value, null);
    }, [registerTrigger, value]);

    return (
      <button
        ref={composeRefs(ref, (node) => {
          localRef.current = node;
          registerTrigger(value, node);
        })}
        type="button"
        role="tab"
        value={value}
        data-tabs-trigger="true"
        aria-selected={isActive}
        aria-controls={`tabs-content-${value}`}
        onClick={(event) => {
          props.onClick?.(event);
          setValue(value);
        }}
        className={cn(
          "relative inline-flex min-w-[96px] items-center justify-center rounded-full px-4 py-2 text-sm font-medium transition",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isActive
            ? "bg-primary text-primary-foreground shadow-glow"
            : "text-muted-foreground hover:bg-muted/40",
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  },
);

TabsTrigger.displayName = "TabsTrigger";

export interface TabsContentProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
}

export const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(
  ({ className, value, children, ...props }, ref) => {
    const context = React.useContext(TabsContext);
    if (!context) {
      throw new Error("TabsContent must be used within Tabs");
    }
    const { value: active } = context;
    const hidden = active !== value;

    return (
      <div
        ref={ref}
        role="tabpanel"
        id={`tabs-content-${value}`}
        aria-hidden={hidden}
        hidden={hidden}
        className={cn(
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          className,
        )}
        {...props}
      >
        {!hidden && <div className="animate-fade-in">{children}</div>}
      </div>
    );
  },
);

TabsContent.displayName = "TabsContent";
