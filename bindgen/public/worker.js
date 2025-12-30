import init, { add, subtract, reverse_string_in_place, sum_scalar, sum_simd } from './pkg/bindgen.js';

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

self.onmessage = async (event) => {
    const sharedBuffer = event.data;
    const view = new Int32Array(sharedBuffer);

    await init();
    console.log("worker: wasm loaded");

    self.postMessage({ ready: true });

    while (true) {
        Atomics.wait(view, STATUS_PTR, 0);

        const command = Atomics.load(view, COMMAND_PTR);
        const commandID = Atomics.load(view, COMMAND_ID_PTR);
        const arg1 = Atomics.load(view, ARG1_PTR);
        const arg2 = Atomics.load(view, ARG2_PTR);
        let result;

        console.log(`worker: received command ${commandID} (${command})`);

        if (command === COMMAND_ADD) {
            result = add(arg1, arg2);
        } else if (command === COMMAND_SUB) {
            result = subtract(arg1, arg2);
        } else if (command === COMMAND_REVERSE_STRING) {
            const ptr = arg1;
            const len = arg2;
            const payload = new Uint8Array(sharedBuffer, ptr, len);
            reverse_string_in_place(payload);
            result = len;
        } else if (command === COMMAND_SUM_ARRAY) {
            const ptr = arg1;
            const len = arg2;
            const numbers = new Int32Array(sharedBuffer, ptr, len);

            console.time("worker: scalar sum");
            const scalarResult = sum_scalar(numbers);
            console.timeEnd("worker: scalar sum");

            console.time("worker: simd sum");
            const simdResult = sum_simd(numbers);
            console.timeEnd("worker: simd sum");

            result = { scalarResult, simdResult };
        }

        Atomics.store(view, STATUS_PTR, 0);
        self.postMessage({ commandID, result });
    }
};