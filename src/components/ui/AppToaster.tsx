"use client";

import { Toaster } from "sonner";

export function AppToaster() {
  return (
    <Toaster
      theme="dark"
      position="bottom-right"
      richColors
      closeButton
      expand
      visibleToasts={3}
      toastOptions={{
        classNames: {
          toast: "border border-void-700 bg-void-900 text-void-100",
          actionButton:
            "bg-white text-void-950 font-medium hover:bg-void-100",
        },
      }}
    />
  );
}
