export const starters = {
  JavaScript: 'function solve(values) {\n  return 0\n}',
  Java: 'static int solve(int[] values) {\n    return 0;\n}',
  Python: 'def solve(values):\n    return 0',
  SQL: 'SELECT 0 AS answer',
}
export type Language = keyof typeof starters
export const languages = Object.keys(starters) as Language[]

function program(language:Language,code:string,inputs:number[][]) {
  const data=JSON.stringify(inputs)
  switch(language) {
    case 'Java': return 'public class Main {\n'+code+'\npublic static void main(String[] args) {\n'+
      'int[][] tests = '+data.replaceAll('[','{').replaceAll(']','}')+';\n'+
      'for (int[] values : tests) System.out.println(solve(values));\n}}'
    case 'Python': return code+'\nfor case in '+data+':\n    print(solve(case))'
    case 'JavaScript': return code+'\n;print(JSON.stringify('+data+'.map(v=>solve(v))))'
    case 'SQL': return code
  }
}

export function execute(language:Language,code:string,inputs:number[][], signal:AbortSignal):Promise<number[]> {
  return new Promise((resolve,reject)=>{
    signal.throwIfAborted()
    const java=language==='Java'
    const base=new URL(import.meta.env.BASE_URL+'java-runtime/',document.baseURI)
    const worker=java ? new Worker(new URL('worker-java.js',base)) :
      new Worker(new URL('../lab/runner.ts',import.meta.url),{type:'module'})
    const timer=setTimeout(()=>finish('Time limit reached.'),java?80000:language==='Python'?30000:10000)
    function stop() { finish('Run cancelled.') }
    function finish(output:string) {
      clearTimeout(timer)
      signal.removeEventListener('abort',stop)
      worker.terminate()
      try {
        const values=java || language==='Python'
          ? output.trim().split(/\r?\n/).map(line=>/^-?\d+$/.test(line.trim())?Number(line):NaN)
          : JSON.parse(output)
        if (!Array.isArray(values) || values.length!==inputs.length || !values.every(Number.isSafeInteger)) throw Error()
        resolve(values)
      } catch {
        reject(Error('Return one integer per case without extra output. '+output.slice(0,360)))
      }
    }
    signal.addEventListener('abort',stop,{once:true})
    const source=program(language,code,inputs)
    worker.onerror=()=>finish('Runner unavailable. Reload and try again.')
    worker.onmessage=({data})=>{
      if (!java) return finish(String(data))
      if (data.type==='initialized') worker.postMessage({cmd:'run',source,input:'',mainClass:'Main',platform:'posix'})
      if (data.type==='result'||data.type==='init-error') finish((data.stdout||'')+(data.stderr||data.error||''))
    }
    if (java) worker.postMessage({cmd:'init',baseUrl:new URL('teavm/',base).href,persistFiles:false})
    else worker.postMessage({language,source,inputs:language==='SQL'?inputs:undefined})
  })
}
