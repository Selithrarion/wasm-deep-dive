use proc_macro::TokenStream;
use quote::quote;
use syn::{parse_macro_input, DeriveInput};

#[proc_macro_derive(MyMarshall)]
pub fn my_marshall_derive(input: TokenStream) -> TokenStream {
    let ast = parse_macro_input!(input as DeriveInput);
    let name = &ast.ident;

    let generated = quote! {
        impl #name {
            pub fn to_js_object(&self) -> js_sys::Object {
                let obj = js_sys::Object::new();
                js_sys::Reflect::set(&obj, &"name".into(), &self.name.clone().into()).unwrap();
                obj
            }
        }
    };

    generated.into()
}