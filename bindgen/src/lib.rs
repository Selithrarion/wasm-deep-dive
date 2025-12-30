#[cfg(target_arch = "wasm32")]
use core::arch::wasm32::*;
use wasm_bindgen::prelude::*;
use my_macros::MyMarshall;

#[wasm_bindgen]
pub fn add(a: i32, b: i32) -> i32 {
    a + b
}

#[wasm_bindgen]
pub fn subtract(a: i32, b: i32) -> i32 {
    a - b
}

#[wasm_bindgen]
pub fn reverse_string_in_place(payload: &mut [u8]) {
    payload.reverse();
}

#[wasm_bindgen]
pub fn sum_scalar(numbers: &[i32]) -> i32 {
    numbers.iter().sum()
}

#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub fn sum_simd(numbers: &[i32]) -> i32 {
    unsafe {
        let mut sum = i32x4_splat(0);
        let chunks = numbers.chunks_exact(4);
        let remainder = chunks.remainder();

        for chunk in chunks {
            let data = v128_load(chunk.as_ptr() as *const v128);
            sum = i32x4_add(sum, data);
        }

        let mut total = i32x4_extract_lane::<0>(sum)
            + i32x4_extract_lane::<1>(sum)
            + i32x4_extract_lane::<2>(sum)
            + i32x4_extract_lane::<3>(sum);

        total += remainder.iter().sum::<i32>();

        total
    }
}

#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub fn process_array(numbers: &[i32]) -> i32 {
    let scalar_result = sum_scalar(numbers);
    let simd_result = sum_simd(numbers);
    assert_eq!(scalar_result, simd_result);
    scalar_result
}

#[wasm_bindgen]
#[derive(MyMarshall)]
pub struct User {
    #[wasm_bindgen(getter_with_clone)]
    pub name: String,
    pub age: u32,
}
#[wasm_bindgen]
pub fn get_user_as_js_object() -> js_sys::Object {
    let user = User { name: "Username".to_string(), age: 999 };
    user.to_js_object()
}
