import type { CourseDefinition } from './catalog'

const challenges: Record<CourseDefinition['id'], [string, string, string, string]> = {
  'core-java': [
    'Prevent rounding drift',
    'Add category totals to the expense tracker. Enter 0.10 and 0.20 under travel and 1.05 under food. Reject amounts with more than two decimal places.',
    'Read each amount from its original string with BigDecimal. Set scale to 2 with RoundingMode.UNNECESSARY, then use totals.merge(category, amount, BigDecimal::add).',
    'Assert travel is 0.30 and the grand total is 1.35. A rejected 1.005 entry must leave both totals unchanged.',
  ],
  sql: [
    'Find the newest ticket per customer',
    'Use SQLite with tickets(id, customer, opened_at). Insert tickets 1 and 2 for A at the same time and ticket 3 for B. Return exactly one ticket per customer, breaking ties by the larger ID.',
    'WITH ranked AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY customer ORDER BY opened_at DESC, id DESC) AS rn FROM tickets) SELECT customer, id FROM ranked WHERE rn = 1 ORDER BY customer;',
    'Expect A → 2 and B → 3. Insert ticket 4 for A with an earlier timestamp. The result should stay the same.',
  ],
  'spring-boot': [
    'Handle retried requests',
    'Simulate a client that loses the response after creating a task. Implement an Idempotency-Key header so repeating the same request cannot create a duplicate.',
    'Store a request fingerprint and task ID under a unique (owner, key) constraint. Commit the key and task together. On a uniqueness conflict, read the committed result in a fresh transaction.',
    'Send two concurrent identical requests with the same key. Both must return the same ID. Reusing that key with a changed title should return 409.',
  ],
  'ai-assisted-development': [
    'Catch a plausible regression',
    'Ask for a Java title normalizer that strips surrounding whitespace while preserving internal spaces. Evaluate a proposed change that replaces all whitespace runs with one space.',
    'Write an executable example using the input "  Fix  API  ". A test that checks only one internal space will miss the regression. Compare the actual output to "Fix  API".',
    'Show one failing check before the fix. After switching to strip(), run checks for tabs, repeated spaces, empty text and null against your original requirements.',
  ],
  git: [
    'Resolve competing edits',
    'In a temporary repository, branch twice from the same commit. Change the same heading on both branches, adding a date on one and an owner on the other. Merge the first branch into the second.',
    'Read git status and inspect both versions with git show :2:notes.txt and git show :3:notes.txt. Combine the intended changes, stage the file and inspect git diff --cached before committing.',
    'Confirm the date and owner both remain. Use git log --graph --oneline --all to identify the two parent commits.',
  ],
  linux: [
    'Detect partial pipeline failures',
    'A report prints zero lines when its input file is missing. Explain how a successful wc command can hide an earlier failure.',
    'In Bash run (set -o pipefail; cat missing-report.txt | wc -l; echo "$?") in an empty practice directory. Compare it with the same pipeline using set +o pipefail.',
    'The count alone looks identical. With pipefail the missing file produces a nonzero pipeline status. Repeat with a valid empty file and confirm success.',
  ],
  networking: [
    'Separate a slow service from a slow transfer',
    'Record ten requests to your local health check and homepage. Capture status, time_starttransfer and time_total for each. Group failures separately.',
    'For each successful response subtract time_starttransfer from time_total. Sort these differences. With ten observations, average entries five and six for the median.',
    'For a first byte at 0.120 s and a total of 0.151 s, report 31 ms after the first byte. Explain why this alone cannot identify database latency.',
  ],
  web: [
    'Preserve focus after validation',
    'Create a workshop registration form with two required fields. After a failed submission, let keyboard users jump from an error summary to either field.',
    'Give the summary tabindex="-1" and call focus() after rendering errors. Link messages to input IDs and use aria-describedby for field-specific guidance.',
    'Submit with both fields blank. Navigate both links by keyboard, correct one field and submit again. Only the remaining error should appear. Preserve the first answer.',
  ],
  javascript: [
    'Ignore stale responses',
    'Two task searches finish in reverse order. Ensure that an earlier result cannot overwrite a newer result. Simulate requests with deferred promises.',
    'Increment a request counter before each search. Capture the current counter in a local variable. After await, update the view only if the captured value still matches the counter. Apply that check to errors too.',
    'Start A, start B, resolve B, then reject A. The view should still show the B result without an error from A.',
  ],
  python: [
    'Process large study logs',
    'Read a CSV of subject and minutes without loading the entire file. Sum minutes by subject and report invalid line numbers separately.',
    'Open with newline="" and encoding="utf-8". Iterate csv.DictReader, parse minutes with int and reject negative values. Use collections.Counter for totals and reader.line_num for diagnostics.',
    'Try math,15 then math,20 and science,-1 under a header. Expect 35 math minutes and an error on line 4. Repeat with a quoted subject containing a comma.',
  ],
}

const hindiChallenges:typeof challenges={
  'core-java':['पैसे की सटीक गणना','यात्रा में 0.10 और 0.20 तथा भोजन में 1.05 जोड़ें। दो से अधिक दशमलव अंक रोकें।','मूल पाठ से BigDecimal बनाएँ। scale जाँचकर setScale(2, RoundingMode.UNNECESSARY) लगाएँ और merge से जोड़ें।','यात्रा 0.30 और कुल 1.35 हो। 1.005 अस्वीकार करने पर दोनों योग वही रहें।'],
  'spring-boot':['दोहराए अनुरोध सँभालें','काम बनाते समय जवाब खोने की स्थिति बनाएँ। Idempotency-Key के साथ अनुरोध दोहराने पर दूसरा काम न बने।','मालिक और कुंजी का जोड़ा अनूठा रखें। अनुरोध की पहचान और काम एक ट्रांज़ैक्शन में रखें। टकराव पर नए ट्रांज़ैक्शन में सहेजा उत्तर पढ़ें।','एक कुंजी के दो समान अनुरोध साथ भेजें। आईडी समान हो। बदला शीर्षक भेजने पर 409 मिले।'],
  'ai-assisted-development':['पुराना व्यवहार बिगड़ने से बचाएँ','ऐसे सुझाव को जाँचें जो किनारों के साथ बीच की दो जगह भी बदल देता है।','इनपुट "  Fix  API  " से "Fix  API" मिलना चाहिए। दोनों शब्दों के बीच दो जगह बचाएँ।','पहले विफल टेस्ट दिखाएँ। strip() के बाद टैब, दो जगह, खाली पाठ और null जाँचें।'],
  networking:['जवाब और डाउनलोड का समय अलग करें','स्थानीय स्वास्थ्य पथ और होमपेज पर दस बार स्थिति, time_starttransfer और time_total लिखें। विफलताएँ अलग रखें।','कुल समय से पहले बाइट का समय घटाएँ। दस सफल अंतर क्रम से रखकर पाँचवें और छठे का औसत लें।','0.120 और 0.151 सेकंड का अंतर 31 मिलीसेकंड है। समझाएँ कि इससे अकेले डेटाबेस का समय क्यों नहीं पता चलता।'],
  git:['एक ही पंक्ति के दो बदलाव मिलाएँ','अभ्यास रिपॉज़िटरी में एक कमिट से दो शाखाएँ बनाएँ। notes.txt के एक ही शीर्षक में पहली पर तारीख और दूसरी पर मालिक जोड़ें। दोनों पर कमिट करके पहली शाखा दूसरी में मिलाएँ।','git status देखें। git show :2:notes.txt और git show :3:notes.txt से दोनों रूप पढ़ें। दोनों बदलाव मिलाकर फ़ाइल स्टेज करें और कमिट से पहले git diff --cached देखें।','तारीख और मालिक दोनों जाँचें। git log --graph --oneline --all से मर्ज के दोनों मूल कमिट पहचानें।'],
  linux:['पाइपलाइन की असफलता पहचानें','फ़ाइल गायब होने पर भी wc शून्य पंक्तियाँ दिखा सकता है। जाँचें कि आखिरी कमांड की सफलता पहले की गलती कैसे छिपाती है।','खाली अभ्यास फ़ोल्डर में Bash से (set -o pipefail; cat missing-report.txt | wc -l; echo "$?") चलाएँ। फिर set +o pipefail से तुलना करें।','गिनती दोनों बार समान होगी। pipefail चालू होने पर गायब फ़ाइल का स्टेटस शून्य नहीं होगा। खाली फ़ाइल बनाकर सफलता जाँचें।'],
  web:['गलत फ़ील्ड तक कीबोर्ड से पहुँचना','दो अनिवार्य फ़ील्ड का पंजीकरण फ़ॉर्म बनाएँ। गलतियाँ होने पर उनकी सूची दिखाएँ और हर संदेश से संबंधित फ़ील्ड का लिंक दें।','सूची पर tabindex="-1" लगाकर focus() बुलाएँ। लिंक में इनपुट की id दें और aria-describedby से निर्देश जोड़ें।','दोनों फ़ील्ड खाली छोड़ें। कीबोर्ड से दोनों लिंक जाँचें। एक उत्तर भरकर फिर भेजें। पहला उत्तर बना रहे और केवल दूसरी गलती दिखे।'],
  javascript:['पुराने जवाब को रोकना','दो खोजों के जवाब उलटे क्रम में लौटाएँ। पुराने जवाब को नई खोज का परिणाम बदलने से रोकें। इसके लिए ऐसे Promise बनाएँ जिन्हें आप बाद में पूरा कर सकें।','हर खोज से पहले गिनती बढ़ाएँ और उसका मान स्थानीय वेरिएबल में रखें। await के बाद गिनती अब भी समान हो तभी परिणाम या त्रुटि दिखाएँ।','पहले A फिर B शुरू करें। B का जवाब दें और फिर A को असफल करें। केवल B का परिणाम दिखना चाहिए।'],
  sql:['हर ग्राहक का सबसे नया टिकट खोजें','SQLite में tickets(id, customer, opened_at) बनाएँ। A के लिए एक ही समय पर टिकट 1 और 2, और B के लिए टिकट 3 जोड़ें। हर ग्राहक का एक टिकट दिखाएँ। समय बराबर हो तो बड़ी id चुनें।',challenges.sql[2],'A के लिए 2 और B के लिए 3 मिलना चाहिए। A के लिए पहले के समय का टिकट 4 जोड़ें। नतीजा वही रहना चाहिए।'],
  python:['पूरी फ़ाइल लोड किए बिना रिपोर्ट बनाएँ','CSV से subject और minutes पढ़ें। हर विषय के मिनट जोड़ें और गलत पंक्तियों के नंबर अलग दिखाएँ।','फ़ाइल खोलते समय newline="" और encoding="utf-8" रखें। csv.DictReader से पढ़ें, int से मिनट निकालें और ऋणात्मक मान अस्वीकार करें। योग के लिए collections.Counter और पंक्ति के लिए reader.line_num उपयोग करें।','हेडर के बाद math,15 और math,20 फिर science,-1 डालें। math के लिए 35 मिनट और चौथी पंक्ति पर त्रुटि मिलनी चाहिए। उद्धरण चिह्नों में कॉमा वाला विषय भी जाँचें।']
}
export function Challenge({ course, translated:hi }: { course: CourseDefinition, translated:boolean }) {
  if (!Object.hasOwn(challenges, course.id)) return null
  const [title, task, hint, check] = (hi?hindiChallenges[course.id]:null)??challenges[course.id]
  return <section className="lesson-section">
    <h2>{hi?'उन्नत चुनौती':'Advanced challenge'}</h2>
    <h3>{title}</h3>
    <p>{task}</p>
    <details><summary>{hi?'संकेत देखें':'Show a hint'}</summary><p>{hint}</p></details>
    <details><summary>{hi?'नतीजा जाँचें':'Check your result'}</summary><p>{check}</p></details>
    {(course.id === 'sql' || course.id === 'javascript') && <a className="learning-back" href="#/lab">{hi?'कोड प्लेग्राउंड खोलें':'Open code playground'}</a>}
  </section>
}
