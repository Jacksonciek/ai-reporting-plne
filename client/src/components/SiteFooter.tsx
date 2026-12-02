"use client";

import { usePathname } from "next/navigation";

export const COPYRIGHT =
  "© 2026 Jackson Lawrence. All rights reserved. Licensed for viewing only. No use without written permission.";

// Chat pages fill the viewport, so they show the notice inside their own layout instead.
export default function SiteFooter() {
  const pathname = usePathname() || "";
  if (pathname.startsWith("/chatbot") || pathname.startsWith("/admin/chatbot")) return null;

  return (
    <footer className="bg-slate-950 border-t border-white/10 px-6 pb-16 pt-5 text-center text-xs text-slate-400 sm:pb-5 sm:pl-44">
      {COPYRIGHT}
    </footer>
  );
}
