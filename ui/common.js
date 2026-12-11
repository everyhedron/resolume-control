"use strict";

/**
 * Общая часть всех Property Inspector: связь со Stream Deck, перевод и
 * строка состояния. Разметка у каждого действия своя, а поведение — общее.
 */

/**
 * Попросить плагин перевести то, что есть на этой странице.
 *
 * Ключи собираются из самой разметки, поэтому список нигде не дублируется:
 * добавил элемент с data-i18n — он переведётся сам. Переводит плагин, потому
 * что файлы локалей лежат рядом с манифестом, а вебвью открыт по file:// и
 * читать соседние файлы ему мешает политика источника.
 */
function requestTranslations(ws, context, action) {
  const keys = [...document.querySelectorAll("[data-i18n]")].map((el) =>
    el.getAttribute("data-i18n")
  );
  ws.send(
    JSON.stringify({
      event: "sendToPlugin",
      action,
      context,
      payload: { command: "translate", keys },
    })
  );
}

function localize(dict) {
  if (!dict) return;
  for (const el of document.querySelectorAll("[data-i18n]")) {
    const value = dict[el.getAttribute("data-i18n")];
    if (value) el.textContent = value;
  }
}

/**
 * Строка состояния. Название и версию продукта показываем, когда Resolume
 * ответил: сразу видно, что это Arena, а не Avenue, и что версия та самая.
 */
function renderStatus(payload, dict) {
  const dot = document.getElementById("dot");
  const text = document.getElementById("statusText");
  if (!dot || !text) return;

  const t = (key, fallback) => (dict && dict[key]) || fallback;

  if (payload.connected) {
    dot.classList.add("on");
    const p = payload.product;
    text.textContent = p
      ? `${p.name} ${p.major}.${p.minor}.${p.micro}`
      : t("status.online", "Connected");
  } else {
    dot.classList.remove("on");
    text.textContent = t("status.offline", "Not connected to Resolume");
  }
}

/**
 * Список слоёв или групп вместо поля с номером.
 *
 * Значение всё равно номер — им же адресует и API Resolume, имя здесь только
 * подсказка. Если сохранённого номера в композиции сейчас нет, он остаётся
 * в списке с пометкой: молча подменять настройку нельзя — слой вернётся со
 * следующей композицией, а кнопка уже смотрела бы не туда.
 */
function fillIndexed(id, items, missing) {
  const select = document.getElementById(id);
  if (!select || !Array.isArray(items) || !items.length) return;
  const current = select.value;
  select.innerHTML = "";
  for (const it of items) {
    const opt = document.createElement("option");
    opt.value = String(it.index);
    // Стандартное имя уже содержит номер («Layer 3»), своё показываем с ним.
    const plain = !it.name || it.name === `Layer ${it.index}` || it.name === `Group ${it.index}`;
    opt.textContent = plain ? it.name || String(it.index) : `${it.index} · ${it.name}`;
    select.appendChild(opt);
  }
  if (current && !items.some((it) => String(it.index) === current)) {
    const opt = document.createElement("option");
    opt.value = current;
    opt.textContent = `${current} · ${missing}`;
    select.appendChild(opt);
  }
  select.value = current || String(items[0].index);
}

/** Выставить номер в список, даже если сам список ещё не пришёл от плагина. */
function setIndexed(id, value) {
  const select = document.getElementById(id);
  const v = String(value);
  if (![...select.options].some((o) => o.value === v)) {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    select.appendChild(opt);
  }
  select.value = v;
}

const missingLabel = (dict) => (dict && dict["list.missing"]) || "not in composition";

/** Короткий помощник: значение поля по id. */
const val = (id) => document.getElementById(id).value;
const num = (id, fallback) => parseInt(val(id), 10) || fallback;
