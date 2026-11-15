"use client";

import { useEffect, useRef, useState } from "react";
import { submitListeningAttempt } from "../attempt-actions";
import type { ListeningExam } from "../queries";
import { MONO } from "./carbon";
import ListeningFormExamGroup from "./ListeningFormExamGroup";
import ListeningMatchingExamGroup from "./ListeningMatchingExamGroup";
import ListeningMsExamGroup from "./ListeningMsExamGroup";
import ListeningNoteExamGroup from "./ListeningNoteExamGroup";

type ListeningExamClientProps = {
  exam: ListeningExam;
};

const FONT_SCALES = [0.875, 1, 1.125, 1.25, 1.5];
const DEFAULT_SCALE_INDEX = 1;

function formatClock(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function remainingSecondsUntil(expiresAt: string) {
  return Math.max(
    0,
    Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000),
  );
}

// Countdown clock in the Carbon top bar.
function CountdownClock({
  expiresAt,
  onExpire,
}: {
  expiresAt: string;
  onExpire: () => void;
}) {
  const [remaining, setRemaining] = useState(() =>
    remainingSecondsUntil(expiresAt),
  );
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    const interval = setInterval(() => {
      const next = remainingSecondsUntil(expiresAt);

      setRemaining(next);

      if (next === 0) {
        clearInterval(interval);
        onExpireRef.current();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  const minutes = String(Math.floor(remaining / 60)).padStart(2, "0");
  const seconds = String(remaining % 60).padStart(2, "0");

  return (
    <div className="flex items-center space-x-2 border border-[#393939] bg-[#262626] px-3 py-1">
      <svg className="h-4 w-4 fill-current text-[#f1c21b]" viewBox="0 0 16 16">
        <path d="M8 1a7 7 0 1 0 7 7A7 7 0 0 0 8 1zm0 12.6A5.6 5.6 0 1 1 13.6 8 5.61 5.61 0 0 1 8 13.6zm.5-8.6h-1v4.25l3.22 1.9.5-.86-2.72-1.61z" />
      </svg>
      <span
        className={`${MONO} text-sm font-semibold tracking-wider text-white`}
      >
        {minutes}:{seconds}
      </span>
      <span
        className={`${MONO} text-[10px] uppercase tracking-widest text-gray-400`}
      >
        REMAINING
      </span>
    </div>
  );
}

type AudioBarProps = {
  src: string;
  track: number;
};

// Custom Carbon player over a hidden <audio>. Remounted per section via key.
function AudioBar({ src, track }: AudioBarProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);

  function togglePlay() {
    const audio = audioRef.current;

    if (!audio) return;

    if (audio.paused) {
      audio.play().catch(() => setFailed(true));
    } else {
      audio.pause();
    }
  }

  function seek(event: React.MouseEvent<HTMLDivElement>) {
    const audio = audioRef.current;

    if (!audio || !duration) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(
      1,
      Math.max(0, (event.clientX - rect.left) / rect.width),
    );

    audio.currentTime = ratio * duration;
  }

  function changeVolume(event: React.MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(
      1,
      Math.max(0, (event.clientX - rect.left) / rect.width),
    );

    setVolume(ratio);
    setMuted(false);

    if (audioRef.current) {
      audioRef.current.volume = ratio;
      audioRef.current.muted = false;
    }
  }

  function toggleMute() {
    const next = !muted;

    setMuted(next);

    if (audioRef.current) {
      audioRef.current.muted = next;
    }
  }

  const progress = duration ? Math.min(100, (time / duration) * 100) : 0;

  return (
    <section className="flex shrink-0 items-center justify-between border-b border-[#e0e0e0] bg-[#f4f4f4] px-4 py-2">
      <div className="mx-auto flex w-full max-w-5xl items-center space-x-4">
        <div className="flex items-center space-x-2">
          <span
            className={`inline-block h-2.5 w-2.5 bg-[#0f62fe] ${playing ? "animate-pulse" : ""}`}
          />
          <span
            className={`${MONO} text-xs font-semibold uppercase tracking-wider text-[#161616]`}
          >
            Audio Track {track}
          </span>
          <span
            className={`border border-[#e0e0e0] bg-white px-1.5 py-0.5 ${MONO} text-[10px] text-[#6f6f6f]`}
          >
            Plays once
          </span>
        </div>

        {failed ? (
          <p role="alert" className="text-xs font-medium text-[#da1e28]">
            The audio could not be loaded. Check your connection and reload the
            page, or contact your administrator.
          </p>
        ) : (
          <>
            <audio
              ref={audioRef}
              src={src}
              preload="metadata"
              onError={() => setFailed(true)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => setPlaying(false)}
              onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
              onLoadedMetadata={(event) =>
                setDuration(event.currentTarget.duration)
              }
              className="hidden"
            />

            <button
              type="button"
              aria-label={playing ? "Pause Audio" : "Play Audio"}
              onClick={togglePlay}
              className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#8d8d8d] bg-white text-[#161616] transition-colors hover:bg-[#e0e0e0]"
            >
              {playing ? (
                <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 16 16">
                  <path d="M5 3h2v10H5zm4 0h2v10H9z" />
                </svg>
              ) : (
                <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 16 16">
                  <path d="M4 2.5v11l9-5.5z" />
                </svg>
              )}
            </button>

            <div className="flex flex-grow items-center space-x-3">
              <span className={`${MONO} text-xs font-medium text-[#161616]`}>
                {formatClock(time)}
              </span>
              <div
                onClick={seek}
                className="relative flex h-2 w-full cursor-pointer items-center bg-[#e0e0e0]"
              >
                <div
                  className="h-full bg-[#0f62fe]"
                  style={{ width: `${progress}%` }}
                />
                <div className="-ml-1 h-3 w-3 border-2 border-white bg-[#0f62fe]" />
              </div>
              <span className={`${MONO} text-xs text-[#525252]`}>
                {formatClock(duration)}
              </span>
            </div>

            <div className="hidden shrink-0 items-center space-x-2 sm:flex">
              <button
                type="button"
                aria-label={muted ? "Unmute Audio" : "Mute Audio"}
                onClick={toggleMute}
                className="flex h-7 w-7 items-center justify-center text-[#525252] hover:text-[#161616]"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 16 16">
                  <path d="M8 2.5L4.5 5.5H1v5h3.5L8 13.5v-11zm1.5 2.5v1.2c1 .5 1.5 1.4 1.5 2.3s-.5 1.8-1.5 2.3V12c1.7-.6 2.5-2 2.5-3.5s-.8-2.9-2.5-3.5z" />
                </svg>
              </button>
              <div
                onClick={changeVolume}
                className="flex h-1.5 w-16 cursor-pointer items-center bg-[#e0e0e0]"
              >
                <div
                  className="h-full bg-[#161616]"
                  style={{ width: `${muted ? 0 : volume * 100}%` }}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

const TILE_BASE =
  "relative flex h-8 min-w-8 shrink-0 items-center justify-center px-1 text-xs transition-all";

export default function ListeningExamClient({
  exam,
}: ListeningExamClientProps) {
  const [sectionIndex, setSectionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [activeId, setActiveId] = useState<number | null>(null);
  const [scaleIndex, setScaleIndex] = useState(DEFAULT_SCALE_INDEX);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const questionRefs = useRef<Record<number, HTMLElement | null>>({});
  const viewportRef = useRef<HTMLElement>(null);
  // Question to focus once a section change has rendered.
  const pendingRef = useRef<number | null>(null);

  const section = exam.sections[sectionIndex];
  const sectionQuestions = section
    ? section.groups.flatMap((group) => group.questions)
    : [];
  const current =
    sectionQuestions.find((question) => question.id === activeId) ??
    sectionQuestions[0];
  const flatQuestions = exam.sections.flatMap((item, index) =>
    item.groups.flatMap((group) =>
      group.questions.map((question) => ({ id: question.id, sectionIndex: index })),
    ),
  );
  const currentFlatIndex = flatQuestions.findIndex(
    (item) => item.id === current?.id,
  );

  function selectAnswer(questionId: number, label: string) {
    setAnswers((currentAnswers) => ({
      ...currentAnswers,
      [questionId]: label,
    }));
  }

  // A blank field is unanswered, so it is dropped instead of stored as spaces.
  function typeAnswer(questionId: number, value: string) {
    if (value.trim() === "") {
      setAnswers((currentAnswers) => {
        const next = { ...currentAnswers };
        delete next[questionId];
        return next;
      });
      return;
    }

    selectAnswer(questionId, value);
  }

  function registerRow(questionId: number, node: HTMLElement | null) {
    questionRefs.current[questionId] = node;
  }

  function goToQuestion(questionId: number) {
    const node = questionRefs.current[questionId];

    setActiveId(questionId);
    node?.scrollIntoView({ behavior: "smooth", block: "center" });
    node
      ?.querySelector<HTMLElement>("input, select, textarea")
      ?.focus({ preventScroll: true });
  }

  // Jump to a question by position across all parts, switching part if needed.
  function goToFlat(index: number) {
    const target = flatQuestions[index];

    if (!target) return;

    if (target.sectionIndex === sectionIndex) {
      goToQuestion(target.id);
      return;
    }

    pendingRef.current = target.id;
    setSectionIndex(target.sectionIndex);
    setActiveId(target.id);
    viewportRef.current?.scrollTo({ top: 0 });
  }

  function goToPart(index: number) {
    if (index === sectionIndex) return;

    const firstIndex = flatQuestions.findIndex(
      (item) => item.sectionIndex === index,
    );

    goToFlat(firstIndex);
  }

  function trackFocus(event: React.FocusEvent<HTMLElement>) {
    const row = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-qid]",
    );
    const id = row ? Number(row.dataset.qid) : NaN;

    if (!Number.isNaN(id)) {
      setActiveId(id);
    }
  }

  function toggleFlag() {
    if (!current) return;

    setFlagged((currentFlags) => ({
      ...currentFlags,
      [current.id]: !currentFlags[current.id],
    }));
  }

  async function handleSubmit() {
    if (isSubmitting) return;

    setIsSubmitting(true);
    setSubmitMessage("");

    try {
      const payload = Object.entries(answers).map(([questionId, answer]) => ({
        questionId: Number(questionId),
        answer,
      }));

      const formData = new FormData();
      formData.set("answers", JSON.stringify(payload));

      await submitListeningAttempt(exam.attemptId, formData);
    } catch (error) {
      console.error("Failed to submit attempt:", error);

      setSubmitMessage(
        error instanceof Error ? error.message : "Failed to submit test.",
      );
      setIsSubmitting(false);
    }
  }

  useEffect(() => {
    const id = pendingRef.current;

    if (id === null) return;

    pendingRef.current = null;
    goToQuestion(id);
  }, [sectionIndex]);

  if (!section) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="text-sm text-[#525252]">
          This test has no sections yet. Please contact your administrator.
        </p>
      </main>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex select-none flex-col overflow-hidden bg-white text-[#161616] antialiased [&_*]:rounded-none [&_*]:shadow-none"
      style={{ fontFamily: "var(--font-plex-sans), sans-serif" }}
    >
      {/* Top exam bar */}
      <header className="z-20 flex h-12 shrink-0 items-center justify-between border-b border-[#393939] bg-[#161616] px-4 text-white">
        <div className="flex items-center space-x-4">
          {/* <div className="flex items-center space-x-2">
            <span className="bg-[#0f62fe] px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-white">
              IELTS
            </span>
            <span className="text-xs font-medium tracking-wide text-gray-300">
              Computer-Delivered Listening
            </span>
          </div> */}
          {/* <span className="text-sm text-gray-600">|</span>
          <div className="text-xs text-gray-300">
            <span className="text-gray-400">Section:</span>{" "}
            <strong className="font-medium text-white">
              {sectionIndex + 1} of {exam.sections.length}
            </strong>
          </div>
          <span className="hidden text-sm text-gray-600 md:inline">|</span>
          <div className="hidden items-center space-x-1 text-xs text-gray-400 md:flex">
            <span>Candidate:</span>
            <span className={`${MONO} text-gray-200`}>
              {exam.candidateId} / {exam.candidateName.toUpperCase()}
            </span>
          </div> */}
        </div>

        {/* <CountdownClock expiresAt={exam.expiresAt} onExpire={handleSubmit} /> */}

        <div className="flex items-center space-x-2">
          <div className="flex border border-[#393939] bg-[#262626] text-xs">
            <button
              type="button"
              title="Decrease font size"
              disabled={scaleIndex === 0}
              onClick={() => setScaleIndex((index) => Math.max(0, index - 1))}
              className={`border-r border-[#393939] px-2 py-1 ${MONO} text-[11px] text-gray-300 hover:bg-[#393939] disabled:opacity-40`}
            >
              A−
            </button>
            <button
              type="button"
              title="Increase font size"
              disabled={scaleIndex === FONT_SCALES.length - 1}
              onClick={() =>
                setScaleIndex((index) =>
                  Math.min(FONT_SCALES.length - 1, index + 1),
                )
              }
              className={`px-2 py-1 ${MONO} text-[11px] text-gray-300 hover:bg-[#393939] disabled:opacity-40`}
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex h-8 items-center space-x-1.5 bg-[#0f62fe] px-4 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[#0353e9] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>{isSubmitting ? "Submitting..." : "Finish test"}</span>
            <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 16 16">
              <path d="M9.3 3.3L8.6 4l3.6 3.6H1v1h11.2L8.6 12.2l.7.7L14 8z" />
            </svg>
          </button>
        </div>
      </header>

      <AudioBar
        key={section.id}
        src={section.audioUrl}
        track={sectionIndex + 1}
      />

      {/* Exam viewport */}
      <main
        ref={viewportRef}
        onFocusCapture={trackFocus}
        className="flex-1 overflow-y-auto bg-white p-4 md:p-6"
      >
        <div
          className="mx-auto max-w-4xl space-y-6 pb-12"
          style={{ zoom: FONT_SCALES[scaleIndex] }}
        >
          {sectionQuestions.length === 0 && (
            <p className="text-sm text-[#525252]">
              No questions in this section.
            </p>
          )}

          {section.groups.map((group) => {
            const first = group.questions[0]?.number;
            const last = group.questions[group.questions.length - 1]?.numberEnd;

            return (
              <div key={group.id} className="space-y-6">
                <div className="border border-[#e0e0e0] border-l-4 border-l-[#0043ce] bg-[#f4f4f4] p-4">
                  <div className="flex items-start">
                    <div className="mr-3 mt-0.5 shrink-0">
                      <svg
                        className="h-5 w-5 fill-current text-[#0043ce]"
                        viewBox="0 0 16 16"
                      >
                        <path d="M8 1a7 7 0 1 0 7 7A7 7 0 0 0 8 1zm0 12.6A5.6 5.6 0 1 1 13.6 8 5.6 5.6 0 0 1 8 13.6zM7.3 4.2h1.4v1.4H7.3zm0 2.8h1.4v4.8H7.3z" />
                      </svg>
                    </div>
                    <div className="space-y-1">
                      {first !== undefined && (
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-[#161616]">
                          Questions {first}
                          {last !== first ? ` – ${last}` : ""}
                        </h2>
                      )}
                      <p className="whitespace-pre-line text-sm font-normal text-[#161616]">
                        {group.instructions}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border border-[#e0e0e0] bg-white p-6 md:p-8">
                  {group.form ? (
                    <ListeningFormExamGroup
                      group={group}
                      answers={answers}
                      onChange={typeAnswer}
                      registerRow={registerRow}
                    />
                  ) : group.matching ? (
                    <ListeningMatchingExamGroup
                      group={group}
                      answers={answers}
                      onChange={selectAnswer}
                      registerRow={registerRow}
                    />
                  ) : group.multiple ? (
                    <ListeningMsExamGroup
                      group={group}
                      answers={answers}
                      onChange={typeAnswer}
                      registerRow={registerRow}
                    />
                  ) : group.note ? (
                    <ListeningNoteExamGroup
                      group={group}
                      answers={answers}
                      onChange={typeAnswer}
                      registerRow={registerRow}
                    />
                  ) : (
                    <div className="space-y-8">
                      {group.questions.map((question) => (
                        <div
                          key={question.id}
                          data-qid={question.id}
                          ref={(node) => registerRow(question.id, node)}
                        >
                          <p className="flex items-start gap-2 text-sm font-medium text-[#161616]">
                            <span
                              className={`border border-[#8d8d8d] bg-[#f4f4f4] px-2 py-1 ${MONO} text-xs font-semibold`}
                            >
                              {question.number}
                            </span>
                            <span className="pt-1">{question.text}</span>
                          </p>

                          <div
                            role="radiogroup"
                            aria-label={`Question ${question.number}`}
                            className="mt-3 space-y-2"
                          >
                            {question.options.map((option) => {
                              const selected =
                                answers[question.id] === option.label;

                              return (
                                <label
                                  key={option.label}
                                  className={`flex cursor-pointer items-start gap-3 border px-4 py-2.5 text-sm ${
                                    selected
                                      ? "border-[#0f62fe] bg-[#f4f4f4]"
                                      : "border-[#e0e0e0] bg-white hover:border-[#8d8d8d]"
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    name={`question-${question.id}`}
                                    checked={selected}
                                    onChange={() =>
                                      selectAnswer(question.id, option.label)
                                    }
                                    className="mt-0.5 h-4 w-4 accent-[#0f62fe]"
                                  />
                                  <span>
                                    <span className={`${MONO} font-semibold`}>
                                      {option.label}
                                    </span>{" "}
                                    {option.text}
                                  </span>
                                </label>
                              );
                            })}
                          </div>

                          {answers[question.id] && (
                            <button
                              type="button"
                              onClick={() =>
                                setAnswers((currentAnswers) => {
                                  const next = { ...currentAnswers };
                                  delete next[question.id];
                                  return next;
                                })
                              }
                              className="mt-2 text-xs text-[#525252] underline hover:text-[#161616]"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {submitMessage && (
            <p
              role="alert"
              className="border border-[#da1e28] bg-[#fff1f1] px-4 py-3 text-sm text-[#da1e28]"
            >
              {submitMessage}
            </p>
          )}
        </div>
      </main>

      {/* Bottom navigation palette */}
      <footer className="z-20 flex h-14 shrink-0 items-center justify-between border-t border-[#e0e0e0] bg-white px-4">
        <div className="flex shrink-0 items-center space-x-4">
          <label className="group flex cursor-pointer items-center space-x-2">
            <input
              type="checkbox"
              checked={current ? Boolean(flagged[current.id]) : false}
              onChange={toggleFlag}
              className="h-4 w-4 accent-[#0f62fe]"
            />
            <span className="flex select-none items-center gap-1 text-xs text-[#525252] group-hover:text-[#161616]">
              <svg
                className="h-3.5 w-3.5 fill-current text-[#6f6f6f] group-hover:text-[#f1c21b]"
                viewBox="0 0 16 16"
              >
                <path d="M2 2h1.5v12H2zm2 1v6h9l-2-3 2-3H4z" />
              </svg>
              <span className="hidden sm:inline">Review</span>
            </span>
          </label>
          <div className="hidden h-4 w-px bg-[#e0e0e0] sm:block" />
        </div>

        <div className="mx-2 flex items-center space-x-3 overflow-x-auto py-1 md:space-x-5">
          {exam.sections.map((item, index) => {
            const questions = item.groups.flatMap((group) => group.questions);
            const answered = questions.filter(
              (question) => answers[question.id],
            ).length;
            const isActivePart = index === sectionIndex;

            return (
              <div key={item.id} className="flex shrink-0 items-center space-x-5">
                {index > 0 && <div className="h-4 w-px shrink-0 bg-[#e0e0e0]" />}
                <div className="flex shrink-0 items-center space-x-2">
                  <button
                    type="button"
                    aria-expanded={isActivePart}
                    onClick={() => goToPart(index)}
                    className={`flex items-center space-x-1.5 text-xs transition-colors focus:outline-none ${
                      isActivePart
                        ? "font-bold text-[#161616] hover:text-[#0f62fe]"
                        : "font-medium text-[#525252] hover:text-[#161616]"
                    }`}
                  >
                    <span>Part {index + 1}</span>
                    <span className={`${MONO} text-[11px] font-normal text-[#6f6f6f]`}>
                      {answered} of {questions.length}
                    </span>
                  </button>

                  {isActivePart && (
                    <div className="flex items-center space-x-1">
                      {questions.map((question) => {
                        const isCurrent = current?.id === question.id;
                        const isAnswered = Boolean(answers[question.id]);
                        const label =
                          question.numberEnd > question.number
                            ? `${question.number}–${question.numberEnd}`
                            : String(question.number);

                        return (
                          <button
                            key={question.id}
                            type="button"
                            onClick={() => goToQuestion(question.id)}
                            className={`${TILE_BASE} ${MONO} ${
                              isCurrent
                                ? "bg-[#f4f4f4] font-semibold text-[#0f62fe] outline-2 -outline-offset-2 outline-[#0f62fe]"
                                : isAnswered
                                  ? "border border-[#161616] bg-[#161616] font-medium text-white"
                                  : "border border-[#e0e0e0] bg-[#f4f4f4] font-medium text-[#161616] hover:border-[#8d8d8d]"
                            }`}
                          >
                            <span>{label}</span>
                            {flagged[question.id] && (
                              <span className="absolute right-0 top-0 h-2 w-2 bg-[#f1c21b]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center space-x-2">
          <button
            type="button"
            disabled={currentFlatIndex <= 0}
            onClick={() => goToFlat(currentFlatIndex - 1)}
            className="flex h-9 items-center space-x-1.5 bg-[#393939] px-3 text-xs font-medium tracking-wide text-white transition-colors hover:bg-[#262626] disabled:opacity-50 sm:px-4"
          >
            <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 16 16">
              <path d="M6.7 12.7l.7-.7L3.8 8.4H15v-1H3.8l3.6-3.6-.7-.7L2 8z" />
            </svg>
            <span className="hidden sm:inline">Previous</span>
          </button>
          <button
            type="button"
            disabled={currentFlatIndex >= flatQuestions.length - 1}
            onClick={() => goToFlat(currentFlatIndex + 1)}
            className="flex h-9 items-center space-x-1.5 bg-[#0f62fe] px-4 text-xs font-medium tracking-wide text-white transition-colors hover:bg-[#0353e9] disabled:opacity-50 sm:px-5"
          >
            <span className="hidden sm:inline">Next</span>
            <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 16 16">
              <path d="M9.3 3.3L8.6 4l3.6 3.6H1v1h11.2L8.6 12.2l.7.7L14 8z" />
            </svg>
          </button>
        </div>
      </footer>
    </div>
  );
}
