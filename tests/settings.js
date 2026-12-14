import { Gio } from '../dist/gi/shared.js';
import Settings from '../dist/settings/settings.js';
import SettingsExport from '../dist/settings/settingsExport.js';
import SignalHandling from '../dist/utils/signalHandling.js';

// Exercise serialization without loading anything into the user's dconf database.
const prefs = new Gio.Settings({ schema_id: 'org.gnome.shell.extensions.simple-tilling-shell' });
Settings.initialize(prefs);
const backups = new SettingsExport(prefs);
const filtered = backups._excludeKeys(
    '[/]\ninner-gaps=uint32 9\nunknown-option=true\nlayouts-json="test"\n[other]\ntest=1\n',
);
if (filtered.trim() !== '[/]\ninner-gaps=uint32 9') throw Error(filtered);

const signals = new SignalHandling();
const other = new Gio.Settings({ schema_id: prefs.schema_id });
let count = 0;
for (const obj of [prefs, other]) {
    signals.connect(obj, 'changed::inner-gaps', () => count++);
    signals.connect(obj, 'changed::outer-gaps', () => count++);
}
signals.disconnect(prefs);
prefs.emit('changed::inner-gaps', 'inner-gaps');
prefs.emit('changed::outer-gaps', 'outer-gaps');
other.emit('changed::outer-gaps', 'outer-gaps');
signals.disconnect();
other.emit('changed::outer-gaps', 'outer-gaps');
if (count !== 1) throw Error('Signal cleanup failed');
print('Settings and signal tests passed');
