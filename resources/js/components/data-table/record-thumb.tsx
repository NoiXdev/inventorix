import type { LucideIcon } from 'lucide-react';

/**
 * The small picture in front of a record's name in a list: its image, or else the area's icon.
 * The fallback is unframed on purpose: an empty framed square reads as a checkbox.
 */
export function RecordThumb({ src, icon: Icon }: { src: string | null; icon: LucideIcon }) {
    return src
        ? <img src={src} alt="" className="h-6 w-6 shrink-0 rounded border object-contain" />
        : (
            <span className="text-muted-foreground flex h-6 w-6 shrink-0 items-center justify-center">
                <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
        );
}
