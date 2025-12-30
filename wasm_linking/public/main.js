import hostInit from './host/host.js';
import pluginInit, { run_plugin } from './plugin/plugin.js';

async function run() {
    await hostInit({
        memory: new WebAssembly.Memory({ initial: 1 })
    });
    console.log("host module initialized");

    await pluginInit();
    console.log("plugin module initialized and linked");

    run_plugin();
}

run().catch(console.error);