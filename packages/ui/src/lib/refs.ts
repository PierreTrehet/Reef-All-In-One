import * as React from "react";

export function composeRefs<T>(...refs: Array<React.Ref<T> | undefined>) {
  return (node: T) => {
    refs.forEach((ref) => {
      if (!ref) return;
      if (typeof ref === "function") {
        ref(node);
      } else {
        try {
          (ref as React.MutableRefObject<T>).current = node;
        } catch (error) {
          throw new Error(`Cannot assign value '${node}' to ref '${ref}'`);
        }
      }
    });
  };
}
