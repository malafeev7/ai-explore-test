# AI Explore — SSE Dump Player + Vega-Lite Preview  
**Frontend Test Task v2 (React + TypeScript)**

Документ предназначен для использования в **Cursor** как подробное техническое задание и пошаговый план реализации.  
Цель — получить **идеальное, устойчивое, читабельное решение**, соответствующее ожиданиям senior-уровня.

---

## 0. Цель задания

Реализовать одну страницу **AI Explore**, которая:

1. Загружает `.jsonl` файл с SSE-событиями
2. Проигрывает события построчно с задержкой **50–150 мс** (эмуляция стрима)
3. Склеивает `token.delta` в потоковый текст (**Streaming output**)
4. Извлекает **Vega-Lite spec** из стрима:
   - JSON может быть разбит на чанки
   - может быть обёрнут в ```json
5. Пытается `JSON.parse`, не падая при ошибках
6. Валидирует минимально (`mark`, `encoding`)
7. Рендерит Vega-Lite график (данные захардкожены)
8. Корректно обрабатывает ошибки и состояния

**Статусы:**  
`idle | streaming | done | error`

---

## 1. Рекомендуемый техстек

- **Vite + React + TypeScript**
- **Vega-Lite** через `vega-embed`
- Без backend

Опционально:
- `react-syntax-highlighter` / `prismjs` — подсветка JSON
- `clsx`
- `vitest`, `@testing-library/react` — тесты

---

## 2. Архитектура и структура проекта

src/
app/
App.tsx
pages/
ai-explore/
AiExplorePage.tsx
components/
Controls.tsx
StatusBadge.tsx
StreamingOutput.tsx
VegaPreview.tsx
SpecPanel.tsx
hooks/
useDumpPlayer.ts
useVegaSpecExtractor.ts
utils/
jsonl.ts
rng.ts
vegaSpec.ts
types.ts
constants.ts

yaml
Копировать код

**Принципы:**
- UI-компоненты — максимально тупые
- Вся логика — в hooks / utils
- Без глобального состояния

---

## 3. Типы и доменная модель

```ts
export type StreamEvent =
  | { event: "token"; data: { delta: string } }
  | { event: "done"; data: any }
  | { event: "error"; data: { message: string } };

export type PlayerStatus = "idle" | "streaming" | "done" | "error";

export type VegaLiteSpec = Record<string, any>;

export type SpecState =
  | { kind: "empty" }
  | { kind: "collecting"; raw: string }
  | { kind: "parsed"; raw: string; spec: VegaLiteSpec }
  | { kind: "invalid"; raw: string; reason: string };
4. Парсинг JSONL
Файл может содержать:

пустые строки

мусор

некорректный JSON

Алгоритм:

Читать файл как текст

Разбить по строкам

Для каждой строки:

trim

если пусто → пропустить

JSON.parse в try/catch

если не похож на StreamEvent → пропустить

Ошибка в одной строке не ломает приложение.

5. Эмуляция SSE (Play / Stop)
Требования
Load dump — загрузка файла

Play — старт стрима

Stop — остановка

Задержка 50–150 мс (рандом)

Корректный cleanup таймеров

Статусы обновляются корректно

Хук: useDumpPlayer
State:

events: StreamEvent[]

cursor: number

status: PlayerStatus

outputText: string

Refs:

timerRef

isPlayingRef

API хука:

ts
Копировать код
loadDump(file: File): Promise<void>
play(): void
stop(): void
reset(): void
setSpeed(multiplier: number) // bonus
Алгоритм tick():
Берём events[cursor]

Если token → append delta

Если done → status done, stop

Если error → status error, stop

cursor++

setTimeout(tick, random(50–150) / speed)

6. Извлечение Vega-Lite spec (ключевая часть)
Возможные формы:
JSON разбит на чанки

Обёрнут в ```json

Без fences, просто { ... }

Между обычным текстом

Стратегия (надёжная)
A. Детект старта
Встретили ```json → режим fenced

Или fallback: { после фразы про Vega-Lite → режим brace

B. Сбор
Копим сырой текст в buffer

C. Детект окончания
fenced: встретили закрывающий ```

brace: баланс скобок {} вернулся в 0
(учитывать строки и экранирование)

D. Parse + Validate
JSON.parse(raw) в try/catch

Проверить:

spec.mark

spec.encoding

Ошибка → invalid, UI продолжает жить

7. Хук useVegaSpecExtractor
Идея:
Обрабатывать инкрементально, по delta, а не по всему тексту.

ts
Копировать код
type ExtractorApi = {
  state: SpecState;
  pushDelta(delta: string): void;
  reset(): void;
};
Внутри:

modeRef: idle | fenced | brace

bufferRef

braceStateRef: depth, inString, escaped

8. Рендер Vega-Lite
Данные (захардкожены)
ts
Копировать код
export const DATA = [
  { region: "Almaty", revenue: 120 },
  { region: "Astana", revenue: 90 },
  { region: "Shymkent", revenue: 70 },
];
Компонент VegaPreview
Принимает уже распарсенный spec

Добавляет data: { values: DATA }

Рендер через vega-embed

Все ошибки embed — в try/catch

ts
Копировать код
useEffect(() => {
  if (!spec) return;
  embed(ref.current, finalSpec, { actions: false });
}, [spec]);
9. UI страницы
Верхняя панель
Load dump

Play / Stop / Reset

Speed slider (bonus)

Status badge

Контент
Streaming output (scroll, <pre>)

Vega chart preview

Spec panel:

collecting / parsed / invalid

raw JSON

Copy spec (bonus)

10. Edge cases (обязательно)
Пустой / битый файл

Неизвестные события

Пустые delta

Ошибка JSON.parse

Spec без mark / encoding

Stop во время стрима

Повторный Play

Повторный spec (достаточно первого)

11. README (что обязательно написать)
Как запустить проект

Как работает стрим

Как извлекается Vega spec

Почему приложение не падает при ошибках

Где менять данные графика

12. Мини-чеклист качества
 Логика в hooks, UI тупой

 Нет утечек таймеров

 Инкрементальный парсер

 Try/catch везде где нужно

 Читаемые имена

 Минимум side-effects

 Код легко читать без объяснений

13. Контрольный сценарий (данный dump)
Spec всегда внутри ```json

extractor обязан:

стартовать на ```json

завершать на ```

парсить корректно

валидировать mark = "bar"

График: bar chart по регионам

14. План работы для Cursor
Создать Vite + React + TS

Установить vega-embed

Разложить структуру

Реализовать useDumpPlayer

Реализовать useVegaSpecExtractor

Собрать UI

Добавить README

(Опционально) тесты

Результат:
Код выглядит как часть реального AI-продукта, устойчив к ошибкам, легко расширяется и читается как production-ready.

вот оригинал задания 


# Тестовое задание v2. Frontend

## Входные данные

Файл [llm_stream_dump.jsonl](https://www.notion.so/2e9f276185b58070ad3bfd260c46cd3c?pvs=21)

Каждая строка — одно SSE-событие:

```tsx
typeStreamEvent =
  | {event:"token";data: {delta:string } }
  | {event:"done";data:any }
  | {event:"error";data: {message:string } }

```

`token.delta` — кусок ответа LLM (может содержать часть Vega JSON).

---

## Задача

### Реализовать одну страницу `AI Explore`

**UI (минимально):**

- `Load dump` (загрузка `.jsonl`)
- `Play` / `Stop`
- Блок **Streaming output** (текст появляется постепенно)
- Блок **Vega chart preview**
- Статус: `idle / streaming / done / error`

---

## Логика (обязательно)

**Эмуляция SSE**

- Проигрывать dump построчно с задержкой 50–150 мс

**Streaming output**

- Склеивать `token.delta` в текст

**Извлечение Vega spec**

- Vega JSON может:
    - быть разбит на чанки
    - быть обёрнут в ```json
- Нужно собрать и `JSON.parse`
- Ошибка парсинга ≠ падение приложения

**Валидация**

- Проверить: `mark`, `encoding`

**Рендер**

- Рендерить Vega-Lite график
- Данные можно захардкодить:

```tsx
[
  {region:"Almaty",revenue:120 },
  {region:"Astana",revenue:90 },
  {region:"Shymkent",revenue:70 }
]

```

---

## Технические требования

- React + TypeScript
- Vega-Lite (`vega-embed` или `react-vega`)
- Без backend
- Чистая структура (hooks / utils)

---

## Что сдавать

- GitHub repo
- Видео-демонстрация (можно использовать Loom)
- README:
    - как запустить
    - кратко: как обрабатывается стрим и Vega spec

---

## Критерии оценки

1. Корректная обработка LLM streaming
2. Работа с Vega spec
3. Устойчивость к ошибкам
4. Читаемость кода

---

## Бонус (по желанию)

- Copy Vega spec
- Скорость воспроизведения
- Подсветка JSON в тексте


Файл [llm_stream_dump.jsonl]

{"event":"token","data":{"delta":"Давайте построим график выручки по регионам.\n"}}
{"event":"token","data":{"delta":"Для этого используем столбчатую диаграмму (bar chart).\n"}}
{"event":"token","data":{"delta":"По оси X будут регионы, по оси Y — сумма выручки.\n\n"}}

{"event":"token","data":{"delta":"Ниже приведён Vega-Lite spec:\n"}}
{"event":"token","data":{"delta":"```json\n"}}

{"event":"token","data":{"delta":"{\n"}}
{"event":"token","data":{"delta":"  \"mark\": \"bar\",\n"}}
{"event":"token","data":{"delta":"  \"encoding\": {\n"}}
{"event":"token","data":{"delta":"    \"x\": {\n"}}
{"event":"token","data":{"delta":"      \"field\": \"region\",\n"}}
{"event":"token","data":{"delta":"      \"type\": \"nominal\",\n"}}
{"event":"token","data":{"delta":"      \"title\": \"Регион\"\n"}}
{"event":"token","data":{"delta":"    },\n"}}
{"event":"token","data":{"delta":"    \"y\": {\n"}}
{"event":"token","data":{"delta":"      \"aggregate\": \"sum\",\n"}}
{"event":"token","data":{"delta":"      \"field\": \"revenue\",\n"}}
{"event":"token","data":{"delta":"      \"type\": \"quantitative\",\n"}}
{"event":"token","data":{"delta":"      \"title\": \"Выручка\"\n"}}
{"event":"token","data":{"delta":"    },\n"}}
{"event":"token","data":{"delta":"    \"tooltip\": [\n"}}
{"event":"token","data":{"delta":"      { \"field\": \"region\", \"type\": \"nominal\", \"title\": \"Регион\" },\n"}}
{"event":"token","data":{"delta":"      { \"aggregate\": \"sum\", \"field\": \"revenue\", \"type\": \"quantitative\", \"title\": \"Выручка\" }\n"}}
{"event":"token","data":{"delta":"    ]\n"}}
{"event":"token","data":{"delta":"  }\n"}}
{"event":"token","data":{"delta":"}\n"}}

{"event":"token","data":{"delta":"```\n"}}
{"event":"token","data":{"delta":"\nГрафик позволит быстро сравнить вклад каждого региона в общую выручку.\n"}}

{"event":"done","data":{"usage":{"input_tokens":142,"output_tokens":389}}}