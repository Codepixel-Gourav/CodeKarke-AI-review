import { lesson } from './guided'

export const ai = [
  lesson('requirements', 'Turn Requirements into a Prompt',
    'Describe the goal, relevant code, constraints and observable behavior. Ask for assumptions and verification steps. Keep credentials and personal data out of shared context.',
    `Implement normalizeTitle(String title) in Java 17.
Trim leading and trailing whitespace.
Reject null and blank values with IllegalArgumentException.
Preserve internal spaces and case.
Show a small example and tests for null, blank and valid values.`,
    'The prompt specifies what to change and offers concrete checks. The model has enough information to discuss alternatives without guessing how blank values are handled.',
    'Write a prompt for a method that converts minutes to whole hours and remaining minutes. Specify how negative values should be handled and give three examples.',
    ['Which detail makes the result easiest to verify?', ['Observable inputs and outputs', 'Asking for many lines', 'A general request to improve the code'], 0, 'Concrete cases give you something to compare program behavior against.']),
  lesson('review', 'Review an AI Suggestion',
    'Read an AI-generated change against the requirements. Trace common and edge inputs and verify the methods it uses against the project’s language version.',
    `static String normalizeTitle(String title) {
  if (title.isBlank()) {
    throw new IllegalArgumentException("Title required");
  }
  return title.strip();
}`,
    'This handles blank titles but throws NullPointerException for null. Check null first with title == null || title.isBlank() to meet the requirement from the previous lesson.',
    'Review a suggestion that calls title.toLowerCase() before strip(). Explain the requirement it would violate and give an input that reveals the problem.',
    ['What is the result of passing null to the shown code?', ['A blank string', 'IllegalArgumentException', 'NullPointerException'], 2, 'The call to isBlank dereferences null before reaching the explicit throw.']),
  lesson('verification', 'Verify with Executable Checks',
    'Turn expected behavior into executable checks. Run them after applying an AI-suggested change and confirm they fail when the intended behavior is broken.',
    `// Place these checks in main alongside your normalizeTitle method.
if (!"Hello  World".equals(normalizeTitle("  Hello  World  "))) {
  throw new AssertionError("Internal spaces and case must be preserved");
}
try {
  normalizeTitle(null);
  throw new AssertionError("Null should be rejected");
} catch (IllegalArgumentException expected) {
  System.out.println("Null rejection verified");
}`,
    'The first check verifies trimming, case and internal spacing. The second accepts the specified exception and fails if the method returns normally or throws a different exception.',
    'Add a check for whitespace-only input. Replace strip() with a direct return temporarily and confirm the valid-input check catches the change.',
    ['Why run the checks against a deliberately broken version?', ['To confirm they catch the behavior change', 'To avoid testing null', 'To make the program compile faster'], 0, 'A failing check shows the test detects the regression it is supposed to catch.']),
  lesson('delivery', 'Deliver a Small AI-Assisted Change',
    'Work in small commits. Record the requirement, review the diff, run the actual project checks and summarize what you verified before sharing the change.',
    `Requirement: normalize task titles before storing them.
Review: verify null handling and preserve internal spaces.
Checks: reject null and blank input; trim surrounding spaces.
Summary: describe changed behavior and list the checks that ran.`,
    'A teammate can use the requirement and checks to reproduce the result. If a check could not run, state the specific missing dependency or environment.',
    'Apply this workflow to a tiny task-list project. Produce one reviewed change, a reproducible verification command and a short change summary.',
    ['What belongs in the change summary?', ['Only the prompt', 'The behavior change and verification results', 'A claim that every input works'], 1, 'The summary should help someone understand and verify the delivered change.']),
]
