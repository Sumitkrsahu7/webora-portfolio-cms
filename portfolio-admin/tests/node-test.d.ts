declare module 'node:test' {
  export function test(name: string, fn: () => void | Promise<void>): void
  export default test
}

declare module 'node:assert/strict' {
  const assert: {
    equal<T>(actual: unknown, expected: T, message?: string | Error): asserts actual is T
    deepEqual(actual: unknown, expected: unknown, message?: string | Error): void
    ok(value: unknown, message?: string | Error): asserts value
    match(value: string, regexp: RegExp, message?: string | Error): void
  }
  export default assert
}

declare module 'node:fs' {
  const fs: {
    readFileSync(path: string | URL, encoding: BufferEncoding): string
  }
  export default fs
}
