import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { CreatorWorkspaceLayout } from "@/components/layout/CreatorWorkspaceLayout";
import { Button } from "@/components/ui/Button";

export function CreatorModulePlaceholderPage({ title, description, phase }) {
  return (
    <CreatorWorkspaceLayout>
      <div className="rounded-[24px] border border-border-default/80 bg-bg-surface p-6 sm:p-8 shadow-bento space-y-4">
        <span className="inline-flex rounded-full bg-bg-bento-tint px-3 py-1 font-mono text-[12px] font-semibold text-brand-primary">
          {phase}
        </span>

        <div className="space-y-1.5">
          <h1 className="text-[22px] lg:text-[26px] font-bold tracking-[-0.02em] text-fg-primary">
            {title}
          </h1>
          <p className="max-w-xl text-[14px] text-fg-secondary leading-6">
            {description}
          </p>
        </div>

        <div className="pt-2">
          <Link to="/creator/dashboard">
            <Button variant="white" size="sm" leftIcon={ArrowLeft}>
              Kembali ke Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </CreatorWorkspaceLayout>
  );
}
