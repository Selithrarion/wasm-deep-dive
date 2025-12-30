wasm study.  
manual wasm (wat) with malloc, ffi, JsValue. bindgen test with shared buffer, atomics, mutex, test macros. simd. host-plugin linking  

TODO: study custom runtimes and WASI

```
cd ./bindgen
wasm-pack build --target web --out-dir ./public/pkg
npx serve .

wat2wasm manual/public/test.wat -o manual/public/test.wasm
npx serve public

wasm-pack build --target web --out-dir ../public/plugin
wasm-pack build --target web --out-dir ../public/host
npx serve .
```