import { St, Clutter, Meta } from '../gi/ext';

// Compatibility for GNOME 48+ where 'vertical' was deprecated in favor of 'orientation'
export function widgetOrientation(vertical: boolean) {
    // if orientation is supported
    if (St.BoxLayout.prototype.get_orientation !== undefined) {
        return {
            orientation: vertical
                ? Clutter.Orientation.VERTICAL
                : Clutter.Orientation.HORIZONTAL,
        };
    }

    return { vertical };
}

export function getEventCoords(event: any): number[] {
    return event.get_coords ? event.get_coords() : [event.x, event.y]; // GNOME 40-44
}

export function maximizeWindow(window: Meta.Window): void {
    window.get_maximized
        ? window.maximize(Meta.MaximizeFlags.BOTH)
        : window.maximize();
}

export function unmaximizeWindow(window: Meta.Window): void {
    window.get_maximized
        ? window.unmaximize(Meta.MaximizeFlags.BOTH)
        : window.unmaximize();
}

// GNOME 51 removed Clutter.get_default_backend(). The backend is now
// reached through the stage context (available since GNOME 47).
export function getDefaultSeat(): Clutter.Seat {
    const clutter = Clutter as any;
    const backend: Clutter.Backend = clutter.get_default_backend
        ? clutter.get_default_backend()
        : (global.stage as Clutter.Stage).get_context().get_backend();
    return backend.get_default_seat();
}
