export type PassageBlock = {
  id: string;
  label: string;
  content: string;
};

export type MatchingHeading = {
  id: string;
  label: string;
  text: string;
};

export type MatchingHeadingsQuestionData = {
  passageBlockId: string;
  correctAnswer: string;
};
