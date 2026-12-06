/*
 * Весь русский текст приложения — здесь, и только здесь.
 *
 * Ключ словаря — САМА АНГЛИЙСКАЯ СТРОКА, а не придуманный идентификатор. Так
 * заведено в Lingui и так правильно для форка: в коде остаётся читаемый текст,
 * перевод не расходится с ним по смыслу, а при слиянии с апстримом конфликт
 * возникает только там, где он и правда что-то поменял.
 *
 * Разделы идут по источнику текста, потому что источники чинятся по-разному:
 * UI — наш код, строки ядра — чужой пакет, который мы перекрываем на старте.
 */

/** Подписи в наших же компонентах: меню, диалоги, панели, настройки. */
export const UI = {
  // Шапка и меню
  'Design': 'Чертёж',
  'Unsaved changes': 'Есть несохранённые изменения',
  'Unsaved Changes': 'Несохранённые изменения',
  'New': 'Создать',
  'Open': 'Открыть',
  'Save': 'Сохранить',
  'Save As': 'Сохранить как',
  'Plot': 'Печать',
  'Shortcuts': 'Горячие клавиши',
  'Help': 'Справка',
  'About': 'О программе',
  'Back': 'Назад',
  'Close': 'Закрыть',
  'Cancel': 'Отмена',
  'Export': 'Выгрузить',
  'By': 'Автор',
  'Report an Issue': 'Сообщить об ошибке',

  'Continue': 'Продолжить',
  'Unsaved changes will be permanently lost.': 'Несохранённые изменения будут потеряны.',

  // Вкладки боковой панели
  'Properties': 'Свойства',
  'Layers': 'Слои',
  'Text Styles': 'Стили текста',
  'Dim Styles': 'Размерные стили',
  'Line Styles': 'Типы линий',
  'Settings': 'Настройки',

  // Свойства
  'Filter': 'Отбор',
  'No items selected': 'Ничего не выбрано',

  // Слои
  'New Layer': 'Создать слой',
  'Delete Layer': 'Удалить слой',
  'Delete Selected Layer': 'Удалить выбранный слой',
  'Set as Current Layer': 'Сделать текущим слоем',
  'Layer Properties': 'Свойства слоя',
  'Change colour': 'Изменить цвет',
  'Name': 'Имя',
  'Visible': 'Видимый',
  'Frozen': 'Заморожен',
  'Locked': 'Заблокирован',
  'Plotting': 'Печатать',
  'Line Type': 'Тип линии',
  'Line Weight': 'Толщина линии',
  'Select line styles': 'Выберите типы линий',

  // Стили текста
  'New Text Style': 'Создать стиль текста',
  'Delete Text Style': 'Удалить стиль текста',
  'Delete Selected Text Style': 'Удалить выбранный стиль текста',
  'Set as Current Text Style': 'Сделать текущим стилем текста',
  'Text Style Properties': 'Свойства стиля текста',
  'Font': 'Шрифт',
  'Text Height': 'Высота текста',
  'Upside Down': 'Вверх ногами',
  'Backwards': 'Задом наперёд',

  // Стили размеров
  'New Dimension Style': 'Создать размерный стиль',
  'Delete Dimension Style': 'Удалить размерный стиль',
  'Delete Selected Dimension Style': 'Удалить выбранный размерный стиль',
  'Set as Current Dimension Style': 'Сделать текущим размерным стилем',
  'Dimension Style Properties': 'Свойства размерного стиля',

  // Печать и сохранение
  'Save File': 'Сохранение файла',
  'File Type': 'Тип файла',
  'Page Size': 'Размер листа',
  'Orientation': 'Ориентация',
  'Scale': 'Масштаб',
  'Style': 'Оформление',
  'Plot Area': 'Область печати',

  // Холст и его меню по правой кнопке
  'Clipboard': 'Буфер обмена',
  'Snap Override': 'Привязка разово',
  'Copy with Base Point': 'Копировать с базовой точкой',
  'Enter': 'Ввод',
  'Pan': 'Панорамирование',
  'Zoom Extents': 'Показать всё',
  'None': 'Нет',
  'Endpoint': 'Конечная точка',
  'Midpoint': 'Середина',
  'Centre': 'Центр',
  'Quadrant': 'Квадрант',
  'Nearest': 'Ближайшая',
  'Tangent': 'Касательная',
  'Node': 'Узел',
  'Perpendicular': 'Перпендикуляр',

  // Оформление окна
  'Follow System': 'Как в системе',
  'Light': 'Светлое',
  'Dark': 'Тёмное',

  // Печать
  'PDF': 'PDF',
  'SVG': 'SVG',
  'Monochrome': 'Чёрно-белое',
  'Greyscale': 'Оттенки серого',
  'Fit': 'По размеру листа',
  'Horizontal': 'Альбомная',
  'Vertical': 'Книжная',

  // Размерный стиль
  'Units': 'Единицы',
  'Linear Units': 'Линейные единицы',
  'Linear Precision': 'Точность линейных',
  'Angular Units': 'Угловые единицы',
  'Angular Precision': 'Точность угловых',
  'Decimal': 'Десятичные',
  'Decimal Separator': 'Разделитель дробной части',
  'Scientific': 'Научные',
  'Engineering': 'Инженерные',
  'Architectural': 'Архитектурные',
  'Fractional': 'Дробные',
  'Windows Desktop': 'Как в системе',
  'Decimal Degrees': 'Десятичные градусы',
  'Degrees/Minutes/Seconds': 'Градусы, минуты, секунды',
  'Gradians': 'Грады',
  'Radians': 'Радианы',
  'Comma': 'Запятая',
  'Period': 'Точка',
  'Lines': 'Линии',
  'Arrows': 'Стрелки',
  'Arrow Size': 'Размер стрелки',
  'Centre Mark': 'Маркер центра',
  'Extension Beyond': 'Выход за размерную линию',
  'Extension Offset': 'Отступ от объекта',
  'Baseline Spacing': 'Шаг базовых размеров',
  'Suppress Ext 1': 'Скрыть первую выносную',
  'Suppress Ext 2': 'Скрыть вторую выносную',
  'Force Line Inside': 'Размерная линия внутри',
  'Text Gap': 'Зазор вокруг текста',
  'Text Inside': 'Текст внутри',
  'Text Outside': 'Текст снаружи',
  'Text Style': 'Стиль текста',
  'Horizontal Position': 'Положение по горизонтали',
  'Vertical Position': 'Положение по вертикали',
  'Centred': 'По центру',
  'Aligned': 'Вдоль размерной линии',
  'Above': 'Над линией',
  'Below': 'Под линией',
  'Outside': 'Снаружи',
  'At first extension': 'У первой выносной',
  'At second extension': 'У второй выносной',
  'Over first extension': 'Над первой выносной',
  'Over second extension': 'Над второй выносной',
  'JIS': 'JIS',
  'Text': 'Текст',

  // Настройки: привязки
  'End Snap': 'К концу',
  'Mid Snap': 'К середине',
  'Centre Snap': 'К центру',
  'Quadrant Snap': 'К квадранту',
  'Nearest Snap': 'К ближайшей точке',
  'Tangent Snap': 'К касательной',
  'Node Snap': 'К узлу',
  'Perpendicular Snap': 'К перпендикуляру',

  // Настройки: отслеживание и холст
  'Polar': 'Полярное отслеживание',
  'Ortho': 'Ортогонально',
  'Polar Angle': 'Шаг полярного угла',
  'Draw Grid': 'Показывать сетку',

  // Горячие клавиши — разделы и действия
  'Documents': 'Документы',
  'General': 'Общее',
  'Canvas': 'Холст',
  'Undo': 'Отменить',
  'Redo': 'Повторить',
  'Show Layers': 'Показать слои',
  'Show Properties': 'Показать свойства',
  'Show Shortcuts': 'Показать горячие клавиши',
  'Show Help': 'Показать справку',
  'Toggle Grid': 'Сетка вкл/выкл',
  'Toggle Ortho Mode': 'Ортогональный режим вкл/выкл',
  'Toggle Snap Mode': 'Привязки вкл/выкл',
  'Toggle Polar Mode': 'Полярный режим вкл/выкл',
  'Select All': 'Выделить всё',
  'Copy': 'Копировать',
  'Cut': 'Вырезать',
  'Paste': 'Вставить',
  'Keyboard Shortcuts': 'Горячие клавиши',
}

/**
 * Строки ядра: перекрываются на старте поверх класса `Strings`.
 *
 * Раскладка повторяет раскладку ядра (Error, Warning, Message, Strings,
 * Colour, Input) — так видно, что ничего не пропущено, и так проще сверяться
 * при подъёме версии ядра. `Symbol` не переводится: там знаки Ø, °, Δ.
 */
export const CORE = {
  Error: {
    ERROR: 'Ошибка',
    FILEOPEN: 'Не удалось открыть файл',
    INPUT: 'Неверный ввод',
    INVALIDFILE: 'Неверный файл',
    INVALIDDXFFORMAT: 'Неверный формат DXF',
    INVALIDPOINT: 'Неверные данные точки',
    INVALIDGROUPCODE: 'Неверный групповой код DXF',
    INVALIDNUMBER: 'Неверное число',
    INVALIDTYPE: 'Неверный тип',
    INVALIDINTERSECTTYPE: 'Неверный тип пересечения',
    SELECTION: 'Неверный выбор',
    PARALLELLINES: 'Линии параллельны',
    RADIUSTOOLARGE: 'Радиус слишком велик',
    INVALIDCLIPBOARD: 'Неверные данные буфера обмена',
    INVALIDBOUNDARY: 'Неверная граница',
    NONZERO: 'Значение должно быть положительным и отличным от нуля',
    MINVALUE: 'Значение слишком мало',
    MAXVALUE: 'Значение слишком велико',
    ZEROLENGTH: 'Нельзя построить линию нулевой длины',
  },
  Warning: {
    WARNING: 'Предупреждение',
    UNSUPPORTEDENTITIES: 'В файле есть объекты, которые не поддерживаются',
  },
  Message: {
    UNKNOWNCOMMAND: 'Неизвестная команда',
    RECOMMEND: 'Возможно, вы имели в виду',
    FILEOPEN: 'Файл открыт',
    CSTYLEDELETE: 'Текущий стиль удалить нельзя',
    CANNOTBEDELETED: 'удалить нельзя',
    CANNOTBERENAMED: 'переименовать нельзя',
    CANNOTBEACTIONED: 'выполнить нельзя',
    COMPLETED: 'готово',
    NOUNDO: 'Отменять нечего',
    NOREDO: 'Повторять нечего',
    NOTRIM: 'обрезать нельзя',
    NOEXTEND: 'удлинить нельзя',
    NOFILLET: 'скруглить нельзя',
    NOCHAMFER: 'снять фаску нельзя',
    NONCONSECUTIVESEGMENTS: 'сегменты должны идти подряд',
    NOTIMPLEMENTED: 'Не реализовано',
  },
  Strings: {
    ARC: 'Дуга',
    LENGTH: 'Длина',
    LINE: 'Отрезок',
    VARIES: 'Различается',
    AND: 'и',
    OR: 'или',
    ITEMS: 'шт.',
    ADDED: 'добавлено',
    REMOVED: 'убрано',
  },
  Colour: {
    BYLAYER: 'По слою',
    BYBLOCK: 'По блоку',
  },
  /*
   * Подсказки командной строки. Они звучат ровно как в русском САПР:
   * «Укажите начальную точку», а не «Определите точку старта».
   */
  Input: {
    BASEPOINT: 'Укажите базовую точку',
    BOUNDARY: 'Укажите границы',
    CENTER: 'Укажите центр',
    START: 'Укажите начальную точку',
    END: 'Укажите конечную точку',
    POINT: 'Укажите точку',
    DIMENSION: 'Укажите положение размера',
    CLOSE: 'Замкнуть',
    NEXTPOINT: 'Укажите следующую точку',
    RADIUS: 'Укажите радиус',
    DIAMETER: 'Укажите диаметр',
    POSITION: 'Укажите положение',
    HEIGHT: 'Укажите высоту',
    STRING: 'Введите текст',
    NAME: 'Введите имя',
    OPTION: 'Выберите вариант',
    ANGLE: 'Укажите угол',
    ROTATION: 'Укажите угол поворота',
    DESTINATION: 'Укажите, куда',
    DISTANCE: 'Укажите расстояние смещения',
    SIDE: 'Укажите точку со стороны смещения',
    THROUGHPOINT: 'Укажите точку, через которую пройдёт',
    SELECT: 'Выберите объект',
    SELECTIONSET: 'Выберите объекты',
    SOURCE: 'Выберите объект-образец',
    DESTINATIONSET: 'Выберите объекты, к которым применить',
    MIRRORFIRST: 'Укажите первую точку оси зеркала',
    MIRRORSECOND: 'Укажите вторую точку оси зеркала',
    FIRSTCORNER: 'Укажите первый угол',
    SECONDCORNER: 'Укажите второй угол',
    ERASESOURCE: 'Удалить исходные объекты?',
    SCALEFACTOR: 'Укажите коэффициент масштаба',
    REFERENCELENGTH: 'Укажите опорную длину',
    NEWLENGTH: 'Укажите новую длину',
    STRETCHPOINT: 'Укажите точку растягивания',
  },
}

/**
 * Имена команд: ПОДПИСЬ по-русски, имя внутри остаётся английским.
 *
 * ⚠ Имя команды — не подпись, а ИДЕНТИФИКАТОР. По нему `commandManager`
 * достаёт класс из таблицы, и оно же едет в DXF как тип объекта. Переименуешь
 * — перестанут открываться чужие чертежи и сломается запись. Поэтому здесь
 * только то, что человек видит, а внутреннее имя не трогается.
 *
 * Второе значение каждой строки — КОМАНДА ДЛЯ НАБОРА в командной строке:
 * привычное сокращение из русских САПР. Английское тоже продолжает работать.
 */
export const COMMANDS = {
  // Объекты
  Line: { label: 'Отрезок', alias: 'ОТРЕЗОК' },
  Polyline: { label: 'Полилиния', alias: 'ПЛИНИЯ' },
  Lwpolyline: { label: 'Полилиния', alias: null },
  Circle: { label: 'Круг', alias: 'КРУГ' },
  Arc: { label: 'Дуга', alias: 'ДУГА' },
  Rectangle: { label: 'Прямоугольник', alias: 'ПРЯМОУГ' },
  Text: { label: 'Текст', alias: 'ТЕКСТ' },
  ArcAlignedText: { label: 'Текст по дуге', alias: null },
  Hatch: { label: 'Штриховка', alias: 'ШТРИХ' },
  Block: { label: 'Блок', alias: 'БЛОК' },
  Insert: { label: 'Вставка блока', alias: null },

  // Размеры
  Dimension: { label: 'Размер', alias: 'РАЗМЕР' },
  LinearDimension: { label: 'Линейный размер', alias: null },
  AlignedDimension: { label: 'Параллельный размер', alias: null },
  AngularDimension: { label: 'Угловой размер', alias: null },
  DiametricDimension: { label: 'Диаметральный размер', alias: null },
  RadialDimension: { label: 'Радиальный размер', alias: null },
  RotatedDimension: { label: 'Повёрнутый размер', alias: null },

  // Правка
  Copy: { label: 'Копировать', alias: 'КОПИЯ' },
  Move: { label: 'Перенести', alias: 'ПЕРЕНЕСТИ' },
  Rotate: { label: 'Повернуть', alias: 'ПОВЕРНУТЬ' },
  Scale: { label: 'Масштаб', alias: 'МАСШТАБ' },
  Mirror: { label: 'Зеркало', alias: 'ЗЕРКАЛО' },
  Offset: { label: 'Подобие', alias: 'ПОДОБИЕ' },
  Erase: { label: 'Стереть', alias: 'СТЕРЕТЬ' },
  Trim: { label: 'Обрезать', alias: 'ОБРЕЗАТЬ' },
  Extend: { label: 'Удлинить', alias: 'УДЛИНИТЬ' },
  Fillet: { label: 'Скругление', alias: 'СОПРЯЖЕНИЕ' },
  Chamfer: { label: 'Фаска', alias: 'ФАСКА' },
  Explode: { label: 'Расчленить', alias: 'РАСЧЛЕНИТЬ' },
  MatchProp: { label: 'Копировать свойства', alias: 'СВОЙСТВАКОП' },
  Purge: { label: 'Очистить', alias: 'ОЧИСТИТЬ' },

  // Измерение и обзор
  Distance: { label: 'Расстояние', alias: 'ДИСТ' },
  Identify: { label: 'Координаты точки', alias: 'КООРД' },
  Zoom: { label: 'Зумирование', alias: 'ПОКАЗАТЬ' },
  Pan: { label: 'Панорамирование', alias: 'ПАН' },
  WindowPick: { label: 'Выбор рамкой', alias: null },

  // Буфер обмена
  Copyclip: { label: 'Копировать в буфер', alias: null },
  Copybase: { label: 'Копировать с базовой точкой', alias: null },
  Cutclip: { label: 'Вырезать в буфер', alias: null },
  Pasteclip: { label: 'Вставить из буфера', alias: null },
}

/**
 * Имена свойств в панели свойств.
 *
 * Панель получает их от ядра ключами вроде `startPoint` и сама превращает в
 * «Start Point». Переводим по тому же ключу — до косметики, иначе перевод
 * зависел бы от того, как ядро расставляет пробелы.
 */
export const PROPERTIES = {
  type: 'Тип',
  layer: 'Слой',
  colour: 'Цвет',
  lineType: 'Тип линии',
  lineWidth: 'Толщина линии',
  startPoint: 'Начальная точка',
  endPoint: 'Конечная точка',
  centre: 'Центр',
  radius: 'Радиус',
  diameter: 'Диаметр',
  startAngle: 'Начальный угол',
  endAngle: 'Конечный угол',
  length: 'Длина',
  width: 'Ширина',
  height: 'Высота',
  rotation: 'Поворот',
  angle: 'Угол',
  area: 'Площадь',
  text: 'Текст',
  string: 'Текст',
  style: 'Стиль',
  styleName: 'Стиль',
  horizontalAlignment: 'Выравнивание по горизонтали',
  verticalAlignment: 'Выравнивание по вертикали',
  backwards: 'Задом наперёд',
  upsideDown: 'Вверх ногами',
  flags: 'Флаги',
  points: 'Точки',
  position: 'Положение',
  scale: 'Масштаб',
  name: 'Имя',
  visible: 'Видимый',
  frozen: 'Заморожен',
  locked: 'Заблокирован',
  plotting: 'Печатать',
  trueColour: 'Истинный цвет',
}
