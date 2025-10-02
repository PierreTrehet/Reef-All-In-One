import * as React from "react";
import { cn } from "../lib/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
}

const BaseInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, leadingIcon, trailingIcon, type = "text", ...props }, ref) => {
    const inputClassName = cn(
      "flex h-11 w-full rounded-lg border border-input bg-surface/90 px-4 py-2 text-sm text-foreground",
      "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      leadingIcon && "pl-10",
      trailingIcon && "pr-10",
      className,
    );

    if (!leadingIcon && !trailingIcon) {
      return <input ref={ref} type={type} className={inputClassName} {...props} />;
    }

    return (
      <div className="relative flex items-center">
        {leadingIcon && (
          <span className="pointer-events-none absolute left-3 flex h-4 w-4 items-center justify-center text-muted-foreground" aria-hidden>
            {leadingIcon}
          </span>
        )}
        <input ref={ref} type={type} className={inputClassName} {...props} />
        {trailingIcon && (
          <span className="pointer-events-none absolute right-3 flex h-4 w-4 items-center justify-center text-muted-foreground" aria-hidden>
            {trailingIcon}
          </span>
        )}
      </div>
    );
  },
);

BaseInput.displayName = "BaseInput";

export const Input = BaseInput;
