'use client';

import * as React from "react";
import { Button } from "@ra1o/ui";

export interface ApproveButtonProps {
  needsApproval: boolean;
  onApprove: () => void;
  isPending?: boolean;
}

export const ApproveButton: React.FC<ApproveButtonProps> = ({ needsApproval, onApprove, isPending }) => {
  if (!needsApproval) return null;

  return (
    <Button variant="secondary" size="md" onClick={onApprove} disabled={isPending} loading={isPending} className="w-full">
      {isPending ? "Approving..." : "Approve token"}
    </Button>
  );
};
