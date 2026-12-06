/*
 * Русский язык приложения — одним слоем поверх, без правки чужого ядра.
 *
 * Три разные задачи, и у каждой своя причина решаться именно так:
 *
 *  1. Наши подписи — `t()` по английскому исходнику. В коде остаётся читаемый
 *     текст, а перевод живёт в одном файле.
 *  2. Строки ЯДРА — перекрываются на старте. Ядро приходит пакетом из npm:
 *     правка в `node_modules` пропадает при первой же установке, а форк ради
 *     сотни строк — слишком дорого. Класс `Strings` держит их статическими
 *     полями, поэтому их можно просто переназначить до первого обращения.
 *  3. Команды — подпись по-русски, имя внутри английское. Имя команды это
 *     ИДЕНТИФИКАТОР: по нему ядро достаёт класс и пишет тип объекта в DXF.
 *     Русские названия добавляются рядом, как псевдонимы для набора.
 */
import { COMMANDS, CORE, PROPERTIES, UI } from './dictionary.js'

/**
 * Подпись по-русски. Ключ — английский исходник.
 *
 * Нет перевода — возвращается исходник: на экране появится английское слово, а
 * не пустота или «???». Пропущенную строку видно сразу, и она не ломает окно.
 */
export const t = (source) => UI[source] ?? source

/** Имя команды, как его видит человек. Внутреннее имя не меняется никогда. */
export const commandLabel = (command) => COMMANDS[command]?.label ?? command

/** Имя свойства по ключу ядра; нет в словаре — отдаём ключ как есть. */
export const propertyLabel = (key) => PROPERTIES[key] ?? null

/**
 * Заменить английские имена команд в готовой строке ядра.
 *
 * Ядро само складывает подсказки и сообщения из ВНУТРЕННЕГО имени команды:
 * «Line- Укажите начальную точку:», «Возможно, вы имели в виду Line (L)».
 * Имя там — идентификатор, менять его нельзя, а на экране оно быть не должно.
 * Поэтому подменяем на границе показа, по целому слову и только то, что
 * действительно является именем команды.
 */
const COMMAND_NAMES = new RegExp(`\\b(${Object.keys(COMMANDS).join('|')})\\b`, 'g')

export const translateCommandNames = (text) =>
  typeof text === 'string' ? text.replace(COMMAND_NAMES, (name) => COMMANDS[name]?.label ?? name) : text

/**
 * Перевести строки ядра. Зовётся ОДИН раз, до создания Core.
 *
 * Перебираем словарь, а не присваиваем разделы целиком: так строка, которую
 * ядро добавило в новой версии, остаётся английской и видна при первом же
 * запуске, вместо того чтобы молча исчезнуть вместе с разделом.
 *
 * ⚠ Класс строк передаётся СНАРУЖИ, а не импортируется здесь. Причина
 * измеренная: ядро приходит модулями ESM, которые jest не преобразует
 * (`transformIgnorePatterns` у CRA), и импорт отсюда ронял проверки всех
 * компонентов разом — этот модуль подключают почти все. Снаружи его зовёт
 * только точка входа, а она под проверками не ходит.
 */
export const applyRussianToCore = (Strings) => {
  if (!Strings) return
  for (const [section, entries] of Object.entries(CORE)) {
    if (!Strings[section]) continue
    for (const [key, value] of Object.entries(entries)) {
      if (key in Strings[section]) Strings[section][key] = value
    }
  }
}

/**
 * Приглашение командной строки — «Команда:».
 *
 * ⚠ Единственная подпись ядра, которая НЕ проходит через `Strings`: она
 * вписана прямо в `CommandLine` — в конструкторе и в `resetPrompt()`, то есть
 * возвращается после каждой завершённой команды. Поэтому мало присвоить
 * значение один раз: оборачиваем сам сброс, иначе по-русски приглашение
 * побудет ровно до первой команды.
 */
const PROMPT = 'Команда:'

export const applyRussianToCommandLine = (core) => {
  const line = core?.commandLine
  if (!line) return false
  const proto = Object.getPrototypeOf(line)
  if (!proto.resetPrompt || proto.resetPromptRussian) return false
  const original = proto.resetPrompt
  proto.resetPrompt = function resetPromptRussian(...args) {
    original.apply(this, args)
    this.prompt = PROMPT
    this.update()
  }
  proto.resetPromptRussian = true
  line.prompt = PROMPT
  line.update()
  return true
}

/**
 * Русские псевдонимы команд для командной строки.
 *
 * Зовётся ПОСЛЕ создания Core. Псевдоним добавляется записью без поля `type`:
 * `commandManager` ищет команду и по имени, и по сокращению, поэтому
 * «ОТРЕЗОК» находится, а панели инструментов такую запись не покажут — они
 * отбирают команды как раз по `type`. Английские имена и сокращения при этом
 * продолжают работать: записи-псевдонимы добавляются В КОНЕЦ, а поиск
 * сокращения для показа берёт первое совпадение.
 */
export const addRussianCommandAliases = (core) => {
  const manager = core?.commandManager
  if (!manager?.getCommands) return 0
  const known = manager.getCommands()
  let added = 0
  for (const [command, { alias }] of Object.entries(COMMANDS)) {
    if (!alias) continue
    const exists = known.some((entry) => entry.command === command)
    if (!exists) continue
    manager.registerCommand({ command, shortcut: alias })
    added++
  }
  return added
}
