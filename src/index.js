import React from 'react';
import ReactDOM from 'react-dom/client';
import './css/Index.css';
import DesignWeb from './js/DesignWeb';
import { applyRussianToCore } from './js/i18n';
/*
 * Путь к строкам ядра — относительный, и это вынужденно: в карте `exports`
 * пакета `strings.js` нет, короткое имя сборщик отвергает, а относительный
 * путь карту обходит — это обычный файл, а не имя пакета. Тот же приём уже
 * применён в этом проекте, см. `moduleNameMapper` в package.json.
 */
import { Strings } from '../node_modules/@design-core/core/core/lib/strings.js';

/*
 * Строки ядра переводятся ДО первого обращения к ним.
 *
 * Ядро держит их статическими полями класса и читает в момент вызова, так что
 * опередить надо не импорт, а первое использование — подсказку командной
 * строки, первое сообщение об ошибке. Самое раннее надёжное место — это.
 */
applyRussianToCore(Strings);

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <DesignWeb />
  </React.StrictMode>
);

