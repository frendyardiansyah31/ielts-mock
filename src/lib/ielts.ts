export function calculateReadingBandScore(
  correctAnswers: number,
  totalQuestions: number,
): number | null {
  if (totalQuestions !== 40) {
    return null;
  }

  if (correctAnswers >= 39) return 9.0;
  if (correctAnswers >= 37) return 8.5;
  if (correctAnswers >= 35) return 8.0;
  if (correctAnswers >= 33) return 7.5;
  if (correctAnswers >= 30) return 7.0;
  if (correctAnswers >= 27) return 6.5;
  if (correctAnswers >= 23) return 6.0;
  if (correctAnswers >= 19) return 5.5;
  if (correctAnswers >= 15) return 5.0;
  if (correctAnswers >= 13) return 4.5;
  if (correctAnswers >= 10) return 4.0;
  if (correctAnswers >= 8) return 3.5;
  if (correctAnswers >= 6) return 3.0;
  if (correctAnswers >= 4) return 2.5;
  if (correctAnswers >= 2) return 2.0;

  return 1.0;
}
