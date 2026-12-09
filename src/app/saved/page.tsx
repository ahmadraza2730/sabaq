import type { Metadata } from "next";
import { InstallButton, SavedPapersList } from "@/components/OfflinePapers";

export const metadata: Metadata = { title: "Saved papers" };

export default function SavedPage() {
  return (
    <div className="pt-10">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
        Saved <span className="ink-gradient">papers</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        Past papers you saved on this device. They open without internet, and installing Sabaq puts them one tap
        from your home screen.
      </p>
      <div className="mt-5">
        <InstallButton className="btn btn-quiet" />
      </div>
      <div className="mt-8">
        <SavedPapersList />
      </div>
    </div>
  );
}
