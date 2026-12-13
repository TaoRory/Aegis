"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";

import type { ToolUi } from "@/content/main/tools/hub";
import type { TechCopy } from "@/content/main/tools/technology";
import { track } from "@/lib/analytics";
import { fill } from "@/lib/fill";
import { parseAmount } from "@/lib/tools/number";
import { TECH_MAX_TASKS, TECH_QUESTION_IDS, type TechAnswer, type TechAnswers, type TechQuestionId, type TechTask } from "@/lib/tools/technology";

import type { BookingCopy } from "./BookingRequest";
import { TextField } from "./fields";
import { printResult } from "./print";
import { ResultActions } from "./ResultActions";
import { TechResult } from "./TechResult";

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

function toTasks(tasks: TaskDraft[]): TechTask[] {
  return tasks.map((task) => ({
    name: task.name.trim(),
    minutes: parseAmount(task.minutes),
    times: parseAmount(task.times),
    people: parseAmount(task.people),
    ratio: task.ratio.trim() === "" ? null : Math.min(100, parseAmount(task.ratio)),
  }));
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

export function TechCheck({ lang, copy, ui, booking, isConfigured, reportEnabled }: { lang: "vi" | "en"; copy: TechCopy; ui: ToolUi; booking: BookingCopy; isConfigured: boolean; reportEnabled: boolean }) {
  const uid = useId();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [view, setView] = useState<"form" | "result">("form");
  const [missing, setMissing] = useState(0);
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

  const tasks = useMemo(() => toTasks(draft.tasks), [draft.tasks]);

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

  const restart = () => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
    setDraft(emptyDraft());
    setMissing(0);
    setView("form");
  };

  const partTitle = (no: string, title: string) => (
    <h2 className="d3-tool-part-title">
      <span aria-hidden>{no}</span>
      {title}
    </h2>
  );

  if (view === "result") {
    // Câu trả lời và các việc đã khai: gửi kèm yêu cầu đặt lịch, hoặc lưu vào bản báo cáo khi khách xin. Chi phí mỗi giờ không rời trình duyệt.
    const summary = () => ({ tech: { industry: draft.industry, size: draft.size, goal: draft.goal, answers: draft.answers, tasks, reviewHours: parseAmount(draft.review) } });
    return (
      <div className="d3-tool">
        <section ref={resultRef} tabIndex={-1} className="d3-tool-result outline-none" aria-labelledby={`${uid}-result`}>
          <TechResult
            lang={lang}
            copy={copy}
            ui={ui}
            answers={draft.answers}
            tasks={tasks}
            reviewHours={parseAmount(draft.review)}
            hourlyCost={draft.cost.trim() ? parseAmount(draft.cost) : null}
            headingId={`${uid}-result`}
          />
          <ResultActions
            lang={lang}
            tool="tech"
            ui={ui}
            booking={booking}
            isConfigured={isConfigured}
            payload={summary}
            report={reportEnabled ? summary : null}
            onPrint={() => printResult(resultRef.current)}
            extra={[
              { id: "edit", label: copy.result.edit, onClick: () => setView("form") },
              { id: "restart", label: ui.actions.restart, onClick: restart },
            ]}
          />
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
