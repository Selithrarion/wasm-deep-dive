use wasm_bindgen::prelude::*;

#[wasm_bindgen]
extern "C" {
    fn host_log(ptr: u32, len: u32);
    fn host_malloc(size: u32) -> u32;
}

#[wasm_bindgen]
pub fn run_plugin() {
    let message = "plugin message";
    let ptr = host_malloc(message.len() as u32);
    unsafe {
        let memory_slice = std::slice::from_raw_parts_mut(ptr as *mut u8, message.len());
        memory_slice.copy_from_slice(message.as_bytes());
    }

    host_log(ptr, message.len() as u32);
}