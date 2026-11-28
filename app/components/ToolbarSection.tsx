import type { ReactNode } from "react";

interface ToolbarSectionProps {
    label: string;
    children: ReactNode;
}

/** A labelled group of related tools in the editor toolbar. */
export default function ToolbarSection({ label, children }: ToolbarSectionProps) {
    return (
        <div className="toolbar-section" role="group" aria-label={label}>
            <span className="toolbar-section-label">{label}</span>
            <div className="toolbar-section-tools">{children}</div>
        </div>
    );
}
