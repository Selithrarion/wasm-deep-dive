(module
  (import "env" "memory" (memory 1))
  (import "env" "log" (func $log (param i32 i32)))
  (import "env" "log_js_object" (func $log_js (param i32)))
  (import "env" "log_i32" (func $log_i32 (param i32)))
  (import "env" "get_string_property" (func $get_prop (param i32 i32 i32) (result i64)))

  (data (i32.const 200) "hello from wasm")
  (data (i32.const 220) "message")

  (global $heap_top (mut i32) (i32.const 1024))

  (func $malloc (export "malloc") (param $size i32) (result i32)
    (local $ptr i32)
    (local $new_heap_top i32)

    global.get $heap_top
    local.get $size
    i32.add
    local.set $new_heap_top

    local.get $new_heap_top
    memory.size
    i32.const 65536
    i32.mul
    i32.gt_u ;; new_heap_top > total_bytes? 1 if overflow

    (if (result i32)
      (then
        i32.const 0
      )
      (else
        global.get $heap_top
        local.set $ptr
        local.get $new_heap_top
        global.set $heap_top
        local.get $ptr
      )
    )
  )

  (func (export "free") (param $ptr i32))

  (func (export "process_string") (param $ptr i32) (param $len i32)
    local.get $ptr
    local.get $len
    call $log
  )

   (func (export "get_greeting") (result i64)
     (local $ptr i32)
     (local $len i32)

     (local.set $ptr (i32.const 200))
     (local.set $len (i32.const 15))

     (i64.or
       (i64.shl (i64.extend_i32_u (local.get $ptr)) (i64.const 32))
       (i64.extend_i32_u (local.get $len))
     )
  )

  (func (export "inspect_js_object") (param $idx i32)
    local.get $idx
    call $log_js
  )

  (func (export "read_string_property") (param $obj_idx i32) (result i64)
    (call $get_prop
      (local.get $obj_idx)
      (i32.const 220)
      (i32.const 7)
    )
  )

  (func (export "concatenate") (param $ptr1 i32) (param $len1 i32) (param $ptr2 i32) (param $len2 i32) (result i64)
    (local $total_len i32)
    (local $new_ptr i32)
    (local $i i32)

    (local.set $total_len (i32.add (local.get $len1) (local.get $len2)))
    (local.set $new_ptr (call $malloc (local.get $total_len)))

    (if (i32.eqz (local.get $new_ptr))
      (then
        (return (i64.const 0))
      )
    )

    (local.set $i (local.get $len1))
    (loop $copy_loop1
      (if (i32.const 1)
        (then (call $log_i32 (local.get $i)))
      )
      (local.set $i (i32.sub (local.get $i) (i32.const 1)))

      (i32.store8
        (i32.add (local.get $new_ptr) (local.get $i))
        (i32.load8_u (i32.add (local.get $ptr1) (local.get $i)))
      )

      (br_if $copy_loop1 (local.get $i))
    )

    (local.set $i (local.get $len2))
    (loop $copy_loop2
      (local.set $i (i32.sub (local.get $i) (i32.const 1)))
      (i32.store8
        (i32.add (i32.add (local.get $new_ptr) (local.get $len1)) (local.get $i))
        (i32.load8_u (i32.add (local.get $ptr2) (local.get $i)))
      )
      (br_if $copy_loop2 (local.get $i))
    )

    (i64.or
      (i64.shl (i64.extend_i32_u (local.get $new_ptr)) (i64.const 32))
      (i64.extend_i32_u (local.get $total_len))
    )
  )
 )
