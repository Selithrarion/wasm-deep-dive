use wasm_bindgen::prelude::*;
use js_sys::WebAssembly;
use wasm_bindgen_futures::JsFuture;

#[wasm_bindgen]
pub fn host_malloc(size: u32) -> *mut u8 {
    let mut buf = Vec::with_capacity(size as usize);
    let ptr = buf.as_mut_ptr();
    std::mem::forget(buf);
    ptr
}

#[wasm_bindgen]
pub fn host_log(ptr: u32, len: u32) {
    let slice = unsafe { std::slice::from_raw_parts(ptr as *const u8, len as usize) };
    let string = std::str::from_utf8(slice).unwrap();
    web_sys::console::log_1(&string.into());
}

#[wasm_bindgen]
pub struct Host {
    memory: WebAssembly::Memory,
}

#[wasm_bindgen]
impl Host {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        let memory = wasm_bindgen::memory()
            .dyn_into::<WebAssembly::Memory>()
            .expect("Failed to get memory");
        Self { memory }
    }

    pub async fn run_plugin(&self, plugin_module: &JsValue) -> Result<(), JsValue> {
        let module = plugin_module.dyn_ref::<WebAssembly::Module>()
            .ok_or_else(|| JsValue::from_str("plugin_module must be a WebAssembly.Module"))?;

        let import_object = js_sys::Object::new();
        let env = js_sys::Object::new();

        let log_closure = Closure::wrap(Box::new(host_log) as Box<dyn Fn(u32, u32)>);
        let malloc_closure = Closure::wrap(Box::new(|size| host_malloc(size) as u32) as Box<dyn Fn(u32) -> u32>);
        js_sys::Reflect::set(&env, &"host_log".into(), log_closure.as_ref().unchecked_ref())?;
        js_sys::Reflect::set(&env, &"host_malloc".into(), malloc_closure.as_ref().unchecked_ref())?;
        js_sys::Reflect::set(&import_object, &"env".into(), &env)?;

        let instance_val = JsFuture::from(WebAssembly::instantiate_module(&module, &import_object)).await?;
        let instance = instance_val.dyn_ref::<WebAssembly::Instance>().unwrap();

        let exports = instance.exports();
        let func_val = js_sys::Reflect::get(&exports, &"run_plugin".into())?;
        let run_plugin_fn: &js_sys::Function = func_val.dyn_ref().unwrap();
        run_plugin_fn.call0(&JsValue::undefined())?;

        log_closure.forget();
        malloc_closure.forget();

        Ok(())
    }
}