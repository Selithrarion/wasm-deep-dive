const COMMAND_ADD = 1;
const COMMAND_SUB = 2;
const COMMAND_REVERSE_STRING = 3;
const COMMAND_SUM_ARRAY = 4;

const COMMAND_PTR = 0;
const ARG1_PTR = 1;
const ARG2_PTR = 2;
const RESULT_PTR = 3;
const COMMAND_ID_PTR = 4;
const STATUS_PTR = 5; // 0 = ready, 1 = command sent

const PAYLOAD_OFFSET = 256;

async function run() {
    if (typeof SharedArrayBuffer === 'undefined') {
        alert("SharedArrayBuffer not supported");
        return;
    }

    const arraySize = 10_000_000;
    const bufferSize = PAYLOAD_OFFSET + (arraySize * Int32Array.BYTES_PER_ELEMENT);
    const sharedBuffer = new SharedArrayBuffer(bufferSize);
    const view = new Int32Array(sharedBuffer);
    const textEncoder = new TextEncoder();
    console.log(`main: created shared buffer of ${bufferSize / 1024 / 1024}MB`);

    const worker = new Worker('./worker.js', { type: 'module' });

    let nextCommandID = 1;
    const pendingCommands = new Map();

    worker.onmessage = (event) => {
        const { commandID, result, ready } = event.data;

        if (ready && pendingCommands.has('worker-ready')) {
            pendingCommands.get('worker-ready').resolve();
            pendingCommands.delete('worker-ready');
        } else if (commandID && pendingCommands.has(commandID)) {
            pendingCommands.get(commandID).resolve(result);
            pendingCommands.delete(commandID);
        }
    };

    worker.postMessage(sharedBuffer);

    function runCommand(command, arg1, arg2, payload = null) {
        const commandID = nextCommandID++;
        console.log(`main: sending command ${commandID} (${command})`);

        if (command === COMMAND_REVERSE_STRING && typeof payload === 'string') {
            const payloadBytes = textEncoder.encode(payload);
            const payloadView = new Uint8Array(sharedBuffer, PAYLOAD_OFFSET);
            payloadView.set(payloadBytes);
            arg1 = PAYLOAD_OFFSET;
            arg2 = payloadBytes.length;
        }

        return new Promise(resolve => {
            pendingCommands.set(commandID, { resolve });

            Atomics.store(view, ARG1_PTR, arg1);
            Atomics.store(view, ARG2_PTR, arg2);
            Atomics.store(view, COMMAND_ID_PTR, commandID);
            Atomics.store(view, COMMAND_PTR, command);

            Atomics.store(view, STATUS_PTR, 1);
            Atomics.notify(view, STATUS_PTR);
        });
    }

    console.log("main: waiting for worker to be ready");
    await new Promise(resolve => {
        pendingCommands.set('worker-ready', { resolve });
    });
    console.log("main: worker is ready");

    const res1 = await runCommand(COMMAND_ADD, 100, 20);
    console.log(`main: got result ${res1}`);
    const res2 = await runCommand(COMMAND_SUB, 50, 8);
    console.log(`main: got result ${res2}`);

    const stringToReverse = "stringToReverse";
    await runCommand(COMMAND_REVERSE_STRING, 0, 0, stringToReverse);

    const sharedResultBytes = new Uint8Array(sharedBuffer, PAYLOAD_OFFSET, stringToReverse.length);
    const copiedResultBytes = new Uint8Array(sharedResultBytes);
    const reversedString = new TextDecoder().decode(copiedResultBytes);
    console.log(`main: reversed string is "${reversedString}"`);
    
    const numbersView = new Int32Array(sharedBuffer, PAYLOAD_OFFSET, arraySize);
    for (let i = 0; i < arraySize; i++) {
        numbersView[i] = i % 100;
    }

    const benchmarkResult = await runCommand(COMMAND_SUM_ARRAY, PAYLOAD_OFFSET, arraySize);
    console.log(`main: benchmark result:`, benchmarkResult);
}

run().catch(console.error);