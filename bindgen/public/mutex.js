const UNLOCKED = 0;
const LOCKED = 1;

export function lock(i32Array, lockIndex) {
    while (Atomics.compareExchange(i32Array, lockIndex, UNLOCKED, LOCKED) !== UNLOCKED) {
        Atomics.wait(i32Array, lockIndex, LOCKED);
    }
}

export function unlock(i32Array, lockIndex) {
    Atomics.store(i32Array, lockIndex, UNLOCKED);
    Atomics.notify(i32Array, lockIndex, 1);
}