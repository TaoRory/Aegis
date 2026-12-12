"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";

import type { ToolUi } from "@/content/main/tools/hub";
import type { TechCopy } from "@/content/main/tools/technology";
import { track } from "@/lib/analytics";
import { fill } from "@/lib/fill";
import { estimateHours, scoreTech, TECH_MAX_TASKS, TECH_QUESTION_IDS, TECH_VERSION, type TechAnswer, type TechAnswers, type TechQuestionId, type TechTask } from "@/lib/tools/technology";

import { BookingRequest, type BookingCopy } from "./BookingRequest";
import { printResult } from "./print";

/**
 * Công cụ "Kiểm tra công nghệ": bảng hỏi về vận hành, chấm NGAY TRÊN TRÌNH DUYỆT bằng hàm thuần (src/lib/tools/technology.ts).
 * Câu trả lời không rời máy khách cho tới khi khách tự gửi yêu cầu đặt lịch; bản nháp giữ trong sessionStorage của phiên.
 * Kết quả gồm: giờ có thể tiết kiệm (theo số khách khai, khách tự ước tính phần tự động), điểm sẵn sàng theo năm nhóm,
 * một việc khách tự làm được. Không có con số mặc định nào do Aegis đặt sẵn; không suy ra số người cần cắt giảm.
 */
type TaskDraft = { name: string; minutes: string; times: string; people: string; ratio: string };
type Draft = { industry: string; size: number | null; goal: number | null; tasks: TaskDraft[]; review: string; answers: TechAnswers; cost: string };

const STORAGE_KEY = "aegis-tool-tech-v1";
const emptyTask = (): TaskDraft => ({ name: "", minutes: "", times: "", people: "1", ratio: "" });
const emptyDraft = (): Draft => ({ industry: "", size: null, goal: null, tasks: [emptyTask()], review: "", answers: {}, cost: "" });

function toNumber(value: string) {
  const n = Number(value.trim().replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function toTasks(tasks: TaskDraft[]): TechTask[] {
  return tasks.map((task) => ({
    name: task.name.trim(),
    minutes: toNumber(task.minutes),
    times: toNumber(task.times),
    people: toNumber(task.people),
    ratio: task.ratio.trim() === "" ? null : Math.min(100, toNumber(task.ratio)),
  }));
}

function TextField({ id, label, value, onChange, hint, placeholder, numeric }: { id: string; label: string; value: string; onChange: (value: string) => void; hint?: string; placeholder?: string; numeric?: boolean }) {
  return (
    <div className="d3-tool-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        inputMode={numeric ? "decimal" : undefined}
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="d3-tool-input"
      />
      {hint && (
        <p id={`${id}-hint`} className="d3-tool-hint">
          {hint}
        </p>
      )}
    </div>
  );
}

function Choices({ name, legend, labels, selected, onPick }: { name: string; legend: string; labels: string[]; selected: number | null; onPick: (index: number) => void }) {
  return (
    <fieldset className="d3-tool-question">
      <legend>{legend}</legend>
      <div className="d3-tool-choices">
        {labels.map((label, index) => (
          <label key={label} className="d3-tool-choice">
            <input type="radio" name={name} checked={selected === index} onChange={() => onPick(index)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function TechCheck({ lang, copy, ui, booking, isConfigured }: { lang: "vi" | "en"; copy: TechCopy; ui: ToolUi; booking: BookingCopy; isConfigured: boolean }) {
  const uid = useId();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [view, setView] = useState<"form" | "result">("form");
  const [missing, setMissing] = useState(0);
  const [showBooking, setShowBooking] = useState(false);
  const [restored, setRestored] = useState(false);
  const didRestore = useRef(false);
  const started = useRef(false);
  const resultRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Khôi phục bản nháp của phiên (một lần). Trang được Next giữ lại khi đi chỗ khác rồi quay về thì không ghi đè state đang có.
  useEffect(() => {
    if (didRestore.current) return;
    didRestore.current = true;
    const restore = () => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null") as { draft?: Partial<Draft>; view?: string } | null;
        if (saved?.draft) {
          const base = emptyDraft();
          const tasks = Array.isArray(saved.draft.tasks) && saved.draft.tasks.length ? saved.draft.tasks.slice(0, TECH_MAX_TASKS).map((task) => ({ ...emptyTask(), ...task })) : base.tasks;
          setDraft({ ...base, ...saved.draft, tasks, answers: { ...saved.draft.answers } });
          if (saved.view === "result") setView("result");
        }
      } catch {}
      setRestored(true);
    };
    restore();
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ draft, view }));
    } catch {}
  }, [draft, view, restored]);

  const number = useMemo(() => new Intl.NumberFormat(lang === "vi" ? "vi-VN" : "en-US", { maximumFractionDigits: 1 }), [lang]);
  const tasks = useMemo(() => toTasks(draft.tasks), [draft.tasks]);
  const score = useMemo(() => scoreTech(draft.answers), [draft.answers]);
  const time = useMemo(() => estimateHours(tasks, toNumber(draft.review), draft.cost.trim() ? toNumber(draft.cost) : null), [tasks, draft.review, draft.cost]);

  const touch = () => {
    if (started.current) return;
    started.current = true;
    track("tool_started", "tech");
  };
  const update = (patch: Partial<Draft>) => {
    touch();
    setDraft((prev) => ({ ...prev, ...patch }));
  };
  const updateTask = (index: number, patch: Partial<TaskDraft>) => {
    touch();
    setDraft((prev) => ({ ...prev, tasks: prev.tasks.map((task, i) => (i === index ? { ...task, ...patch } : task)) }));
  };
  const answer = (id: TechQuestionId, value: TechAnswer) => {
    touch();
    setMissing(0);
    setDraft((prev) => ({ ...prev, answers: { ...prev.answers, [id]: value } }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const unanswered = TECH_QUESTION_IDS.filter((id) => draft.answers[id] === undefined);
    if (unanswered.length > 0) {
      setMissing(unanswered.length);
      formRef.current?.querySelector<HTMLInputElement>(`input[name="${uid}-${unanswered[0]}"]`)?.focus();
      return;
    }
    setMissing(0);
    setView("result");
    track("report_ready", "tech");
    requestAnimationFrame(() => resultRef.current?.focus());
  };

  const edit = () => {
    setView("form");
    setShowBooking(false);
  };

  const restart = () => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
    setDraft(emptyDraft());
    setMissing(0);
    setShowBooking(false);
    setView("form");
  };

  const partTitle = (no: string, title: string) => (
    <h2 className="d3-tool-part-title">
      <span aria-hidden>{no}</span>
      {title}
    </h2>
  );

  if (view === "result") {
    const weakest = score.weakest[0];
    const neverRestored = draft.answers.q14 === 0 || draft.answers.q14 === 1;
    const r = copy.result;
    return (
      <div className="d3-tool">
        <section ref={resultRef} tabIndex={-1} className="d3-tool-result outline-none" aria-labelledby={`${uid}-result`}>
          <header className="d3-tool-result-head">
            <h2 id={`${uid}-result`} className="d2-h3">
              {ui.resultTitle}
            </h2>
          </header>

          <div className="d3-tool-figures">
            <div className="d3-tool-figure">
              <p className="d3-tool-figure-label">{r.hoursTitle}</p>
              {time.saved !== null && time.saved > 0 && (
                <p className="d3-tool-score">
                  <strong>{number.format(time.saved)}</strong>
                  <span>{r.savedUnit}</span>
                </p>
              )}
              {time.current === 0 ? (
                <p className="d2-lead">{r.noTasks}</p>
              ) : (
                <>
                  <p className="d2-lead">{fill(r.current, { n: number.format(time.current) })}</p>
                  {time.saved === null && <p className="d2-lead">{r.noRatio}</p>}
                  {time.saved !== null && time.saved >= 0 && <p className="d2-lead">{fill(r.saved, { n: number.format(time.saved) })}</p>}
                  {time.saved !== null && time.saved < 0 && <p className="d2-lead">{fill(r.negative, { n: number.format(-time.saved) })}</p>}
                  {time.value !== null && time.value > 0 && (
                    <p className="d3-tool-hint">
                      {fill(r.value, { v: number.format(time.value) })} {r.valueNote}
                    </p>
                  )}
                </>
              )}
            </div>
            <div className="d3-tool-figure">
              <p className="d3-tool-figure-label">{r.scoreTitle}</p>
              {score.score !== null && score.band ? (
                <>
                  <p className="d3-tool-score">
                    <strong>{score.score}</strong>
                    <span>/100</span>
                  </p>
                  <p className="d2-lead">{copy.bands[score.band]}</p>
                </>
              ) : (
                <p className="d2-lead">{ui.noScore}</p>
              )}
              <p className="d3-tool-hint">{fill(ui.coverageNote, { n: Math.round(score.coverage * 100) })}</p>
            </div>
          </div>

          <div className="d3-tool-block">
            <h3 className="d3-tool-block-title">{r.groupsTitle}</h3>
            <dl className="d3-tool-groups">
              {score.groups.map((group) => (
                <div key={group.id}>
                  <dt>{copy.groups[group.id]}</dt>
                  <dd>
                    <span className="d3-tool-group-score">{group.score === null ? r.notMeasured : group.score}</span>
                    <span className="d3-tool-bar" style={{ "--v": group.score ?? 0 } as CSSProperties} aria-hidden />
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {weakest && (
            <div className="d3-tool-block">
              <h3 className="d3-tool-block-title">{r.tipTitle}</h3>
              <p className="d3-tool-tip-name">{copy.questions[weakest.id].short}</p>
              <p className="d2-lead">{copy.questions[weakest.id].tip}</p>
            </div>
          )}

          {neverRestored && <p className="d3-tool-notice">{r.restoreNote}</p>}

          <details className="d3-tool-more">
            <summary>{ui.criteria}</summary>
            <ul className="d3-tool-plain">
              {copy.criteria.map((line) => (
                <li key={line}>{line}</li>
              ))}
              <li>{fill(ui.version, { v: TECH_VERSION })}</li>
            </ul>
          </details>

          <div className="d3-tool-actions" data-tool-noprint="">
            <button type="button" className="d2-btn d3-btn d2-btn-primary" onClick={() => setShowBooking(true)} aria-expanded={showBooking}>
              {ui.actions.book}
            </button>
            <button type="button" className="d2-btn d3-btn d2-btn-line" onClick={() => printResult(resultRef.current)}>
              {ui.actions.print}
            </button>
            <button type="button" className="d2-btn d3-btn d2-btn-line" onClick={edit}>
              {r.edit}
            </button>
            <button type="button" className="d2-btn d3-btn d2-btn-line" onClick={restart}>
              {ui.actions.restart}
            </button>
          </div>

          {showBooking && (
            <div data-tool-noprint="">
              <BookingRequest
                lang={lang}
                tool="tech"
                copy={booking}
                isConfigured={isConfigured}
                payload={() => ({
                  tech: { industry: draft.industry, size: draft.size, goal: draft.goal, answers: draft.answers, tasks, reviewHours: toNumber(draft.review) },
                })}
              />
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="d3-tool">
      <form ref={formRef} className="d3-tool-form" onSubmit={submit} noValidate>
        <section className="d3-tool-part">
          {partTitle("01", copy.parts.context)}
          <div className="d3-tool-part-body">
            <TextField id={`${uid}-industry`} label={copy.context.industry} value={draft.industry} onChange={(industry) => update({ industry })} placeholder={copy.context.industryHint} />
            <Choices name={`${uid}-size`} legend={copy.context.size} labels={copy.context.sizes} selected={draft.size} onPick={(size) => update({ size })} />
            <Choices name={`${uid}-goal`} legend={copy.context.goal} labels={copy.context.goals} selected={draft.goal} onPick={(goal) => update({ goal })} />
          </div>
        </section>

        <section className="d3-tool-part">
          {partTitle("02", copy.parts.tasks)}
          <div className="d3-tool-part-body">
            <p className="d3-tool-question-title">{copy.tasks.title}</p>
            <p className="d3-tool-hint">{copy.tasks.lead}</p>
            {draft.tasks.map((task, index) => (
              <fieldset key={index} className="d3-tool-task">
                <legend>{fill(copy.result.taskLegend, { n: index + 1 })}</legend>
                <div className="d3-tool-task-grid">
                  <TextField id={`${uid}-task-${index}-name`} label={copy.tasks.name} value={task.name} onChange={(name) => updateTask(index, { name })} placeholder={copy.tasks.nameHint} />
                  <TextField id={`${uid}-task-${index}-minutes`} label={copy.tasks.minutes} value={task.minutes} onChange={(minutes) => updateTask(index, { minutes })} numeric />
                  <TextField id={`${uid}-task-${index}-times`} label={copy.tasks.times} value={task.times} onChange={(times) => updateTask(index, { times })} numeric />
                  <TextField id={`${uid}-task-${index}-people`} label={copy.tasks.people} value={task.people} onChange={(people) => updateTask(index, { people })} numeric />
                  <TextField id={`${uid}-task-${index}-ratio`} label={copy.tasks.ratio} value={task.ratio} onChange={(ratio) => updateTask(index, { ratio })} numeric hint={copy.tasks.ratioHint} />
                </div>
                {draft.tasks.length > 1 && (
                  <button type="button" className="d3-tool-link" onClick={() => update({ tasks: draft.tasks.filter((_, i) => i !== index) })}>
                    {copy.tasks.remove}
                  </button>
                )}
              </fieldset>
            ))}
            {draft.tasks.length < TECH_MAX_TASKS && (
              <button type="button" className="d3-tool-link" onClick={() => update({ tasks: [...draft.tasks, emptyTask()] })}>
                + {copy.tasks.add}
              </button>
            )}
            <TextField id={`${uid}-review`} label={copy.tasks.review} value={draft.review} onChange={(review) => update({ review })} numeric hint={copy.tasks.reviewHint} />
          </div>
        </section>

        <section className="d3-tool-part">
          {partTitle("03", copy.parts.readiness)}
          <div className="d3-tool-part-body">
            {TECH_QUESTION_IDS.map((id) => {
              const question = copy.questions[id];
              return (
                <fieldset key={id} className="d3-tool-question">
                  <legend>
                    <span className="d3-tool-question-no" aria-hidden>
                      {question.no}
                    </span>
                    {question.title}
                  </legend>
                  <div className="d3-tool-choices">
                    {question.options.map((option) => (
                      <label key={String(option.value)} className="d3-tool-choice">
                        <input type="radio" name={`${uid}-${id}`} checked={draft.answers[id] === option.value} onChange={() => answer(id, option.value)} />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              );
            })}
          </div>
        </section>

        <section className="d3-tool-part">
          {partTitle("04", copy.parts.cost)}
          <div className="d3-tool-part-body">
            <TextField id={`${uid}-cost`} label={copy.cost.title} value={draft.cost} onChange={(cost) => update({ cost })} numeric hint={copy.cost.hint} />
          </div>
        </section>

        <div className="d3-tool-submit">
          <div aria-live="polite">
            {missing > 0 && (
              <p className="d3-tool-notice" role="alert">
                {fill(copy.incomplete, { n: missing })}
              </p>
            )}
          </div>
          <button type="submit" className="d2-btn d3-btn d2-btn-primary">
            {copy.submit}
          </button>
        </div>
      </form>
    </div>
  );
}
