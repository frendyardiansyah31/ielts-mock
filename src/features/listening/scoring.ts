// IELTS Listening raw-score to band conversion (Academic and General Training share it).
// Like Reading, a band is only given for a complete 40-question test.
export function calculateListeningBandScore(
  correctAnswers: number,
  totalQuestions: number,
): number | null {
  if (totalQuestions !== 40) {
    return null;
  }

  if (correctAnswers >= 39) return 9.0;
  if (correctAnswers >= 37) return 8.5;
  if (correctAnswers >= 35) return 8.0;
  if (correctAnswers >= 32) return 7.5;
  if (correctAnswers >= 30) return 7.0;
  if (correctAnswers >= 26) return 6.5;
  if (correctAnswers >= 23) return 6.0;
  if (correctAnswers >= 18) return 5.5;
  if (correctAnswers >= 16) return 5.0;
  if (correctAnswers >= 13) return 4.5;
  if (correctAnswers >= 10) return 4.0;
  if (correctAnswers >= 8) return 3.5;
  if (correctAnswers >= 6) return 3.0;
  if (correctAnswers >= 4) return 2.5;
  if (correctAnswers >= 2) return 2.0;

  return 1.0;
}
