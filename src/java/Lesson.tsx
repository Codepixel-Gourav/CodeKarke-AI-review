import { useHindi } from '../language'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, Clipboard, RotateCcw, TriangleAlert, X } from 'lucide-react'
import type { GuidedLesson } from '../courses/guided'
import { javaProgram, type Topic } from './types'

function highlightJava(code: string) {
  const tokens = /(\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:public|static|void|class|int|double|char|boolean|false|true)\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*(?=\())/g
  return code.split(tokens).map((token, index) => {
    if (index % 2 === 0) return token
    const style = token.startsWith('//') ? 'comment' : /^["']/.test(token) ? 'string' : /^\d/.test(token) ? 'number'
      : /^(public|static|void|class|int|double|char|boolean|false|true)$/.test(token) ? 'keyword' : 'method'
    return <span key={index} className={`code-${style}`}>{token}</span>
  })
}

function CodeBlock({ code, label = 'Java code', language = 'java' }: { code: string; label?: string; language?: string }) {
  const [feedback, setFeedback] = useState('')

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setFeedback('Copied.')
    } catch {
      setFeedback('Copy failed. You can select and copy the code by hand.')
    }
  }

  return (
    <div className="lesson-code">
      <div className="lesson-code-header">
        <span>{label}</span>
        <button type="button" onClick={copy} aria-label={`Copy Code: ${label}`}><Clipboard size={15} aria-hidden="true" /> Copy Code</button>
      </div>
      <pre tabIndex={0} aria-label={label}><code>{language === 'java' && !/^(java|javac)\s/.test(code) ? highlightJava(code) : code}</code></pre>
      <div role="status">{feedback}</div>
    </div>
  )
}

function LessonSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="lesson-section"><h2>{title}</h2>{children}</section>
}

function Quiz({ questions, savedScore, onScore }: { questions: Topic['quiz']; savedScore?: number; onScore: (score: number) => void }) {
  const hi=useHindi()
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [submitted, setSubmitted] = useState(false)
  const [step, setStep] = useState(0)
  const title = useRef<HTMLHeadingElement>(null)
  const focusRequested = useRef(false)
  const allAnswered = questions.every((_, index) => answers[index] !== undefined)
  const lastStep = step === questions.length - 1
  const [question, options] = questions[step]
  const result = questions.filter(([, , correct], index) => answers[index] === correct).length

  useEffect(() => {
    if (!focusRequested.current) return
    focusRequested.current = false
    title.current?.focus()
  }, [step, submitted])

  function goTo(next: number) {
    focusRequested.current = true
    setStep(next)
  }

  if (submitted) {
    return (
      <div className="quiz-results">
        <div className="quiz-result-summary">
          <h3 ref={title} tabIndex={-1}>{hi?'क्विज़ का नतीजा':'Quiz results'}</h3>
          <p role="status">{hi?'क्विज़ के अंक':'Quiz score:'} <strong>{result}/{questions.length}</strong></p>
          <p>{result} {hi?'सही':'correct'} <span aria-hidden="true">·</span> {questions.length - result} {hi?'गलत':'incorrect'}</p>
        </div>
        <ol className="quiz-review">
          {questions.map(([prompt, choices, correct, explanation], index) => {
            const isCorrect = answers[index] === correct
            return (
              <li key={prompt} data-result={isCorrect ? 'correct' : 'incorrect'}>
                <strong className="quiz-outcome">
                  {isCorrect ? <Check size={17} aria-hidden="true" /> : <X size={17} aria-hidden="true" />}
                  {isCorrect ? (hi?'सही':'Correct') : (hi?'गलत':'Incorrect')}
                </strong>
                <h4>{prompt}</h4>
                <p>{hi?'आपका उत्तर':'Your answer:'} {choices[answers[index]]}</p>
                {!isCorrect && <p>{hi?'सही उत्तर':'Correct answer:'} {choices[correct]}</p>}
                <p className="quiz-explanation">{explanation}</p>
              </li>
            )
          })}
        </ol>
        <button type="button" className="course-button" onClick={() => {
          focusRequested.current = true
          setAnswers({})
          setStep(0)
          setSubmitted(false)
        }}><RotateCcw size={16} aria-hidden="true" /> {hi?'दोबारा कोशिश करें':'Retry Quiz'}</button>
      </div>
    )
  }

  return (
    <form className="topic-quiz" onSubmit={(event) => {
      event.preventDefault()
      if (!lastStep || !allAnswered) return
      onScore(result)
      focusRequested.current = true
      setSubmitted(true)
    }}>
      <div className="quiz-step">
        <h3 ref={title} tabIndex={-1}>{hi?`प्रश्न ${step+1} / ${questions.length}`:`Question ${step+1} of ${questions.length}`}</h3>
        {savedScore !== undefined && <p>{hi?'सहेजे गए अंक':'Saved score:'} {savedScore}/{questions.length}</p>}
      </div>
      <progress aria-label="Quiz progress" value={step + 1} max={questions.length} />
      <fieldset key={question} className="lesson-question">
        <legend>{question}</legend>
        {options.map((choice, choiceIndex) => (
          <label key={choice} className="choice">
            <input type="radio" name={`quiz-${step}`} checked={answers[step] === choiceIndex}
              onChange={() => setAnswers((current) => ({ ...current, [step]: choiceIndex }))} />
            {choice}
          </label>
        ))}
      </fieldset>
      <div className="quiz-actions">
        <button type="button" className="course-button outline" disabled={step === 0} onClick={() => goTo(step - 1)}>
          <ArrowLeft size={16} aria-hidden="true" /> {hi?"पिछला":"Previous"}
        </button>
        {lastStep
          ? <button type="submit" className="course-button" disabled={!allAnswered}>{hi?'क्विज़ जमा करें':'Submit Quiz'}</button>
          : <button type="button" className="course-button" disabled={answers[step] === undefined} onClick={() => goTo(step + 1)}>
            {hi?"आगे":"Next"} <ArrowRight size={16} aria-hidden="true" />
          </button>}
      </div>
    </form>
  )
}

export function Lesson({ topic, score, onScore }: { topic: Topic; score?: number; onScore: (score: number) => void }) {
  const hi=useHindi()
  const { example } = topic
  return (
    <>
      <LessonSection title={hi?'सीखने के लक्ष्य':'Learning objectives'}>
        <ul>{topic.objectives.map((item) => <li key={item}>{item}</li>)}</ul>
      </LessonSection>
      <LessonSection title={hi?'क्या, क्यों और कैसे':'What, Why and How'}>
        <dl className="lesson-concepts">
          <dt>{hi?'क्या':'What'}</dt><dd>{topic.what}</dd>
          <dt>{hi?'क्यों':'Why'}</dt><dd>{topic.why}</dd>
          <dt>{hi?'कैसे':'How'}</dt><dd>{topic.how}</dd>
          <dt>{hi?'रोज़मर्रा का उदाहरण':'Real-life example'}</dt><dd>{topic.analogy}</dd>
        </dl>
      </LessonSection>
      <LessonSection title={hi?'लिखने का ढंग':'Syntax'}>
        <CodeBlock code={topic.syntax} label="Syntax" />
      </LessonSection>
      <LessonSection title={hi?'जावा का उदाहरण':'Working Java example'}>
        {hi?<p>कोड Main.java में रखें। Java 17 में javac Main.java से संकलित करें और java Main से चलाएँ।</p>:<p>Save the code as <code>Main.java</code>. With Java 17, run <code>javac Main.java</code> to compile it, then <code>java Main</code> to run it.</p>}
        <CodeBlock code={javaProgram(example.lines.map(([line]) => line).join('\n'))} label="Main.java" />
        <h3>{hi?'हर पंक्ति का अर्थ':'Line-by-line explanation'}</h3>
        <ol>
          <li><code>public class Main {'{'}</code> {hi?'प्रोग्राम की क्लास शुरू करता है।':'starts the class that holds the program.'}</li>
          <li><code>public static void main(String[] args) {'{'}</code> {hi?'प्रोग्राम का प्रवेश बिंदु है।':'marks where Java starts running the program.'}</li>
          {example.lines.map(([line, explanation]) => <li key={line}><code>{line}</code> {explanation}</li>)}
          <li>{hi?'पहला बंद कोष्ठक main को समाप्त करता है।':'The first closing brace ends the main method.'}</li>
          <li>{hi?'दूसरा बंद कोष्ठक क्लास को समाप्त करता है।':'The second closing brace ends the class.'}</li>
        </ol>
        <h3>{hi?'अपेक्षित आउटपुट':'Expected output'}</h3>
        <pre className="lesson-output">{example.output}</pre>
      </LessonSection>
      <LessonSection title={hi?'आम गलतियाँ':'Common mistakes'}>
        <div className="lesson-note"><TriangleAlert size={19} aria-hidden="true" /><ul>{topic.mistakes.map((item) => <li key={item}>{item}</li>)}</ul></div>
      </LessonSection>
      <LessonSection title={hi?'आउटपुट का अनुमान':'Predict the Output'}>
        {hi?<p>कोड को main के अंदर मानें। पहले आउटपुट लिखें और फिर उत्तर देखें।</p>:<p>Read each snippet as if it were inside <code>main</code>. Write down your predicted output, then check the answer.</p>}
        {topic.predictions.map(({ code, output, explanation }, index) => (
          <details className="lesson-details" key={code}>
            <summary>{hi?'अनुमान ':'Prediction '}{index + 1}</summary>
            <CodeBlock code={code} label={`prediction ${index + 1} code`} />
            <details className="lesson-details"><summary>{hi?'उत्तर देखें':'Show answer'}</summary><pre className="lesson-output">{output}</pre><p>{explanation}</p></details>
          </details>
        ))}
      </LessonSection>
      <LessonSection title={hi?'कोड की गलती सुधारें':'Debug the Code'}>
        {hi?<p>कोड को main के अंदर मानें। समाधान से पहले खुद गलती सुधारें।</p>:<p>Imagine each snippet inside <code>main</code>. Find the problem and try a fix before opening the solution.</p>}
        {topic.debugging.map(({ code, fix, output, explanation }, index) => (
          <details className="lesson-details" key={code}>
            <summary>{hi?'सुधार अभ्यास ':'Debug exercise '}{index + 1}</summary>
            <CodeBlock code={code} label={`debug exercise ${index + 1} code`} />
            <details className="lesson-details">
              <summary>{hi?'सुधार देखें':'Show fix'}</summary>
              <CodeBlock code={fix} label={`debug exercise ${index + 1} fix`} />
              <pre className="lesson-output">{output}</pre><p>{explanation}</p>
            </details>
          </details>
        ))}
      </LessonSection>
      <LessonSection title={hi?'इंटरव्यू के सवाल':'Interview questions'}>
        {topic.interview.map(([question, answer]) => <details className="lesson-details" key={question}><summary>{question}</summary><p>{answer}</p></details>)}
      </LessonSection>
      <LessonSection title={hi?'पाठ की क्विज़':'Topic quiz'}><Quiz questions={topic.quiz} savedScore={score} onScore={onScore} /></LessonSection>
      <LessonSection title={hi?'अभ्यास कार्य':'Practical assignment'}><p>{topic.assignment}</p></LessonSection>
    </>
  )
}

export function GuidedTopic({ topic, language, score, onScore }: {
  topic: GuidedLesson; language: string; score?: number; onScore: (score: number) => void
}) {
  const hi=useHindi()
  return (
    <>
      <LessonSection title={hi?'अवधारणा':'Concept'}><p>{topic.explanation}</p></LessonSection>
      <LessonSection title={hi?'उदाहरण और नतीजा':'Worked example'}>
        <CodeBlock code={topic.example} language={language} label="Worked example code" />
        <p>{topic.walkthrough}</p>
      </LessonSection>
      <LessonSection title={hi?'अभ्यास कार्य':'Practical assignment'}><p>{topic.assignment}</p></LessonSection>
      <LessonSection title={hi?'पाठ की क्विज़':'Topic quiz'}><Quiz questions={topic.quiz} savedScore={score} onScore={onScore} /></LessonSection>
    </>
  )
}
