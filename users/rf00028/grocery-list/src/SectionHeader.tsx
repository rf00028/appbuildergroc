import type { ReactNode } from 'react';

// Numbered heading shared by every step of the flow.
export function SectionHeader({
    step,
    title,
    subtitle,
    children,
}: {
    step: number;
    title: string;
    subtitle?: string;
    children?: ReactNode;
}) {
    return (
        <div className="section-header">
            <span className="section-step">{step}</span>
            <div className="section-heading">
                <h2>{title}</h2>
                {subtitle && <p>{subtitle}</p>}
            </div>
            {children && <div className="section-actions">{children}</div>}
        </div>
    );
}
