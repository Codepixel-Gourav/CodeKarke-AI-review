// This process never evaluates a submission in Node. Each test gets a new
// QuickJS context without host callbacks, modules, console or network APIs.
import { getQuickJS } from 'quickjs-emscripten'
import { readFileSync } from 'node:fs'

const { source, inputs } = JSON.parse(readFileSync(0, 'utf8'))
const engine = await getQuickJS()
const deadline = performance.now() + 1800
const outputs = []
for (const values of inputs) {
  const vm = engine.newContext()
  try {
    vm.runtime.setMemoryLimit(16 * 1024 * 1024)
    vm.runtime.setMaxStackSize(256 * 1024)
    vm.runtime.setInterruptHandler(() => performance.now() > deadline)
    const result = vm.evalCode('"use strict";\n' + source + '\n;solve(' + JSON.stringify(values) + ')')
    if (result.error) {
      result.error.dispose()
      throw Error('Execution failed')
    }
    const value = result.value.consume(handle => vm.typeof(handle)==='number' ? vm.getNumber(handle) : NaN)
    if (!Number.isInteger(value) || Math.abs(value)>2147483647) throw Error('Return an integer')
    outputs.push(value)
  } catch {
    process.exitCode = 2
    break
  } finally {
    vm.dispose()
  }
}
if (!process.exitCode) process.stdout.write(JSON.stringify(outputs))
