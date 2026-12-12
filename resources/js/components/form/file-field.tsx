import { FileUpload, FormField, type StoredFile } from '@noix-dev/brix-react';

interface Props {
    id: string;
    label: string;
    /** The newly picked file, or null when nothing is staged. */
    value: File | null;
    onChange: (file: File | null) => void;
    error?: string;
    /** `accept` attribute, e.g. "image/png,image/jpeg". */
    accept?: string;
    /** Shown in the dropzone; pair it with the server-side rule. */
    hint?: string;
    /** URL of the file already stored on the record, if any. */
    currentUrl?: string | null;
    /** Called when the user clears the stored file. Omit to forbid removal. */
    onRemoveCurrent?: () => void;
    /** Set once the stored file is marked for removal. */
    currentRemoved?: boolean;
}

/**
 * A single-file picker. The staged File lives in the form's state; the dropzone only hands files
 * over. A staged file, or a stored one that may be removed, is drawn as the dropzone's file row
 * (preview, name, remove). A stored file that may not be removed is just previewed above it.
 */
export function FileField({
    id, label, value, onChange, error, accept, hint, currentUrl, onRemoveCurrent, currentRemoved,
}: Props) {
    const stored = !currentRemoved && currentUrl ? currentUrl : null;
    const removableStored = stored !== null && onRemoveCurrent !== undefined;

    let row: StoredFile | null = null;
    if (value) {
        row = { name: value.name, size: value.size, type: value.type };
    } else if (stored && removableStored) {
        row = { name: label, url: stored, previewUrl: stored };
    }

    const onRemove = () => {
        if (value) onChange(null);
        else onRemoveCurrent?.();
    };

    return (
        <FormField id={id} label={label} error={error}>
            {(field) => (
                <>
                    {stored && !removableStored && !value && (
                        <img src={stored} alt={label} className="mb-2 h-16 w-16 rounded-md border object-contain" />
                    )}
                    <FileUpload
                        {...field.attrs}
                        accept={accept}
                        hint={hint}
                        file={row}
                        onSelect={(file) => onChange(file)}
                        onRemove={onRemove}
                    />
                </>
            )}
        </FormField>
    );
}
