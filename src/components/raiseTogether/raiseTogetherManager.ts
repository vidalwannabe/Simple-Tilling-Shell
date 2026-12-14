import { Meta } from '../../gi/ext';
import SignalHandling from '../../utils/signalHandling';
import Settings from '../../settings/settings';
import { getWindows } from '../../utils/ui';
import ExtendedWindow from '../tilingsystem/extendedWindow';

export class RaiseTogetherManager {
    private readonly _signals = new SignalHandling();
    private readonly _windows = new SignalHandling();
    private _raising = false;

    public enable(): void {
        this._signals.connect(Settings, Settings.KEY_RAISE_TOGETHER, () => this._sync());
        this._sync();
    }

    public destroy(): void {
        this._windows.disconnect();
        this._signals.disconnect();
    }

    private _sync(): void {
        this._windows.disconnect();
        if (!Settings.RAISE_TOGETHER) return;

        for (const window of getWindows()) this._watch(window);
        this._windows.connect(global.display, 'window-created',
            (_display: Meta.Display, window: Meta.Window) => this._watch(window));
    }

    private _watch(window: Meta.Window): void {
        this._windows.connect(window, 'unmanaged', () => this._windows.disconnect(window));
        this._windows.connect(window, 'raised', () => {
            if (this._raising || !(window as ExtendedWindow).assignedTile) return;
            this._raising = true;
            try {
                const local = Settings.RAISE_TOGETHER_CURRENT_MONITOR_ONLY;
                const monitor = window.get_monitor();
                for (const other of getWindows(window.get_workspace())) {
                    if (other === window || !(other as ExtendedWindow).assignedTile) continue;
                    if (!local || other.get_monitor() === monitor) other.raise();
                }
                window.raise();
            } finally {
                this._raising = false;
            }
        });
    }
}
