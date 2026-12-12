import { toast } from '@noix-dev/brix-core';

/**
 * The app's one toast API, drawn by the Brix `ToastHost` that `AppLayout` mounts.
 *
 * Brix knows two kinds: a success closes by itself, an error stays until closed. A warning
 * needs to be read, so it is raised as an error; an info is a plain success. The empty second
 * line keeps the host from adding its generic "Something went wrong" under our own words.
 */
export const notify = {
    success: (message: string): void => toast.success(message),
    info: (message: string): void => toast.success(message),
    warning: (message: string): void => toast.error(message, ''),
    error: (message: string): void => toast.error(message, ''),
};
