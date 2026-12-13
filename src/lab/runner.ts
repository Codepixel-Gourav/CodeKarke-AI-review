import { WASI } from '@runno/wasi'
import python from '@antonz/python-wasi/dist/python.wasm?url'
import { newQuickJSWASMModuleFromVariant, newVariant, RELEASE_SYNC } from 'quickjs-emscripten'
import wasmLocation from '@jitl/quickjs-wasmfile-release-sync/wasm?url'
import initSqlJs from 'sql.js'
import sqlite from 'sql.js/dist/sql-wasm.wasm?url'

async function runJS(source: string) {
  const engine = await newQuickJSWASMModuleFromVariant(newVariant(RELEASE_SYNC, { wasmLocation }))
  const vm = engine.newContext()
  vm.runtime.setMemoryLimit(16 * 1024 * 1024)
  const deadline = Date.now() + 1500
  vm.runtime.setInterruptHandler(() => Date.now() > deadline)
  let output = ''
  const log = vm.newFunction('print', (...args) => {
    if (output.length < 16000) output += args.map(arg => vm.getString(arg)).join(' ') + '\n'
  })
  vm.setProp(vm.global, 'print', log)
  log.dispose()
  const result = vm.evalCode(`const console = {
    log: print, warn: print, error: print,
    assert(condition, ...message) {
      if (!condition) print("Assertion failed", ...message)
    }
  };
` + source)
  if (result.error) return vm.getString(result.error)
  return output || (vm.typeof(result.value) === 'undefined' ? 'Finished without output.' : vm.getString(result.value))
}

self.onmessage = async ({ data: { language, source, inputs } }) => {
  try {
    if (language === 'Python') {
      let text = ''
      const write = (chunk: string) => { if (text.length < 16000) text += chunk }
      const result = await WASI.start(fetch(python), {
        args: ['python', '-c', source], stdout: write, stderr: write, stdin: () => null,
      })
      postMessage(text.slice(0, 16000) || 'Exit code ' + result.exitCode)
    } else if (language === 'JavaScript') {
      postMessage((await runJS(source)).slice(0, 16000))
    } else {
      const SQL = await initSqlJs({ locateFile: () => sqlite })
      if (inputs) {
        const answers = (inputs as number[][]).map(values=>{
          const db = new SQL.Database()
          try {
            db.run('CREATE TABLE numbers (idx INTEGER PRIMARY KEY, value INTEGER NOT NULL)')
            values.forEach((n,i)=>db.run('INSERT INTO numbers VALUES (?,?)',[i,n]))
            const rows=db.exec(source)
            if (rows.length!==1 || rows[0].values.length!==1 || rows[0].columns.length!==1 ||
                !Number.isSafeInteger(rows[0].values[0][0])) throw Error('Expected one row containing one integer.')
            return rows[0].values[0][0]
          } finally { db.close() }
        })
        return postMessage(JSON.stringify(answers))
      }
      const db = new SQL.Database()
      let output = ''
      for (const statement of db.iterateStatements(source)) {
        if (statement.getColumnNames().length) output += statement.getColumnNames().join(' | ') + '\n'
        while (statement.step()) {
          output += statement.get().map(v => v ?? 'NULL').join(' | ') + '\n'
          if (output.length > 16000) return postMessage(output.slice(0, 16000) + '\n…')
        }
      }
      postMessage(output || 'Statement executed.')
    }
  } catch (error) { postMessage(String(error).slice(0, 1000)) }
}
