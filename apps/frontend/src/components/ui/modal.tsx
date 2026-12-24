import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { cn } from "@/utils/cn";

type ModalProps = {
  /** Announced to screen readers; the visible heading lives in the content. */
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
};

/** Modal layer with focus trap, scroll lock and Escape to close. */
export function Modal({ title, onClose, children, className }: ModalProps) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay fixed inset-0 z-50 bg-overlay/75 print:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn("modal-content fixed inset-0 z-50 grid place-items-center overflow-y-auto p-3 outline-none sm:p-4 print:hidden", className)}
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
