async function runWasm() {
    const memory = new WebAssembly.Memory({ initial: 1 });
    const textEncoder = new TextEncoder();

    const importObject = {
        env: {
            memory: memory,
            log(ptr, len) {
                const bytes = new Uint8Array(memory.buffer, ptr, len);
                const text = new TextDecoder().decode(bytes);
                console.log("Wasm string:", text);
            },
            log_js_object(idx) {
                console.log(`wasm wants to log js object at index ${idx}`);
                console.log("js object:", js_heap[idx]);
            },
            log_i32(num) {
                console.log("i32:", num);
            },
            get_string_property(obj_idx, prop_name_ptr, prop_name_len) {
                const prop_name_bytes = new Uint8Array(memory.buffer, prop_name_ptr, prop_name_len);
                const prop_name = new TextDecoder().decode(prop_name_bytes);

                const obj = js_heap[obj_idx];
                const prop_value = obj[prop_name];

                if (typeof prop_value !== 'string') {
                    return 0n;
                }

                const value_bytes = textEncoder.encode(prop_value);
                const ptr = instance.exports.malloc(value_bytes.length);
                if (ptr === 0) return 0n;

                const memoryView = new Uint8Array(memory.buffer);
                memoryView.set(value_bytes, ptr);

                return (BigInt(ptr) << 32n) | BigInt(value_bytes.length);
            }
        }
    };

    const js_heap = [null];
    function add_to_js_heap(obj) {
        js_heap.push(obj);
        return js_heap.length - 1;
    }

    const { instance } = await WebAssembly.instantiateStreaming(fetch('test.wasm'), importObject);

    function greet(name) {
        console.log(name);

        const nameBytes = textEncoder.encode(name);
        const ptr = instance.exports.malloc(nameBytes.length);

        const isOverflow = ptr === 0
        if (isOverflow) {
            console.error("wasm malloc failed: out of memory!");
            return;
        }

        console.log(`allocated ${nameBytes.length} bytes at address ${ptr}`);

        const memoryView = new Uint8Array(memory.buffer);
        memoryView.set(nameBytes, ptr);

        instance.exports.process_string(ptr, nameBytes.length);

    }

    greet("Wasm");

    const packedResult = instance.exports.get_greeting();
    console.log(`packed i64 ${packedResult}`);

    const ptr = Number(packedResult >> 32n);
    const len = Number(packedResult & 0xFFFFFFFFn);
    console.log(`ptr=${ptr}, len=${len}`);

    const bytes = new Uint8Array(memory.buffer, ptr, len);
    const text = new TextDecoder().decode(bytes);

    console.log(`decoded "${text}"`);

    const customObj = { message: "obj", value: 123 };
    const object_idx = add_to_js_heap(customObj);
    console.log(`object in heap at index ${object_idx}`);
    instance.exports.inspect_js_object(object_idx);

    const packed_prop = instance.exports.read_string_property(object_idx);

    if (packed_prop === 0n) {
        console.error("failed to read property");
    } else {
        const prop_ptr = Number(packed_prop >> 32n);
        const prop_len = Number(packed_prop & 0xFFFFFFFFn);
        const prop_bytes = new Uint8Array(memory.buffer, prop_ptr, prop_len);
        const prop_text = new TextDecoder().decode(prop_bytes);
        console.log(`message: "${prop_text}"`);
    }

    function allocate_string(text) {
        const bytes = textEncoder.encode(text);
        const ptr = instance.exports.malloc(bytes.length);
        if (ptr === 0) throw new Error("out of memory");
        const mem_view = new Uint8Array(memory.buffer);
        mem_view.set(bytes, ptr);
        return { ptr, len: bytes.length };
    }

    const str1 = allocate_string("first part, ");
    const str2 = allocate_string("second part");

    const packed_concat = instance.exports.concatenate(str1.ptr, str1.len, str2.ptr, str2.len);

    if (packed_concat === 0n) {
        console.error("concatenate failed");
    } else {
        const concat_ptr = Number(packed_concat >> 32n);
        const concat_len = Number(packed_concat & 0xFFFFFFFFn);
        const concat_bytes = new Uint8Array(memory.buffer, concat_ptr, concat_len);
        const concat_text = new TextDecoder().decode(concat_bytes);
        console.log(`result: "${concat_text}"`);
    }
}

runWasm().catch(console.error);