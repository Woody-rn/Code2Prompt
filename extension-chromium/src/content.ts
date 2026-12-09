import { AdapterFactory } from './adapters/AdapterFactory';
import { BackendClient } from './services/BackendClient';
import { SettingsStore } from './services/SettingsStore';
import { FloatingPanel } from './ui/FloatingPanel';

const adapter = AdapterFactory.detect();
const api = new BackendClient('https://localhost:9090');
const store = new SettingsStore();
const panel = new FloatingPanel(adapter, api, store);

void panel.mount();