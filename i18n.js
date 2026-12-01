'use strict';
/* Translations. To add a language: copy the `en` block, translate the values, add a button in langToggleHtml() (auth.js). */
const I18N = {
  en: {
    'app.title': 'Calorie Tracker',
    'tab.today': 'Today', 'tab.recipes': 'Recipes', 'tab.calendar': 'Calendar', 'tab.body': 'Body',
    'kcal': 'kcal', 'g': 'g', 'cancel': 'Cancel', 'close': 'Close', 'remove': 'Remove',
    'line.kcalP': '{kcal} kcal · {p} g P', 'line.kcalProt': '{kcal} kcal · {p} g protein',
    'err.save': 'Could not save – storage is full or blocked',

    'st.green': 'On track', 'st.yellow': 'Almost', 'st.red': 'Off track', 'st.none': 'No data', 'sofar': ' (so far)',

    'today.title': 'Today', 'today.kcalOf': '/ {n} kcal', 'today.protOf': '/ {n} g protein',
    'today.macros': 'Carbs {c} g · Fats {f} g',
    'today.addTitle': 'Add a meal', 'today.placeholder': 'Start typing a meal…', 'today.servings': 'Servings', 'today.add': 'Add',
    'today.perServing': '{kcal} kcal · {p} g protein per serving',
    'today.noMatch': 'No match – add it in the Recipes tab',
    'today.pickMeal': 'Pick a meal from the suggestions', 'today.badServ': 'Enter a servings amount',
    'today.eaten': 'Eaten today', 'today.none': 'Nothing logged yet.',
    'msg.start': 'Daily goal: {kcal} kcal and {p} g protein. Log a meal to get started.',
    'msg.over': '{n} kcal over your goal', 'msg.reached': 'Calorie goal reached', 'msg.left': '{n} kcal left',
    'msg.behind': 'protein is {n} g behind pace', 'msg.onpace': 'protein is on pace for what you have eaten',

    'rec.title': 'Recipes', 'rec.search': 'Search meals…', 'rec.new': '+ New', 'rec.none': 'No meals found.',
    'rec.summary': '{kcal} kcal · P {p} g · C {c} g · F {f} g',
    'rec.ingredients': 'Ingredients', 'rec.noIngs': 'None listed.', 'rec.instructions': 'Instructions',
    'rec.edit': 'Edit', 'rec.delete': 'Delete', 'rec.confirmDel': 'Delete "{name}"? (Days already logged keep their data.)',
    'form.editTitle': 'Edit meal', 'form.newTitle': 'New meal', 'form.name': 'Name',
    'form.cal': 'Calories (per serving)', 'form.pro': 'Protein (g)', 'form.carb': 'Carbs (g, optional)', 'form.fat': 'Fats (g, optional)',
    'form.ings': 'Ingredients (grams)', 'form.ing': 'Ingredient', 'form.grams': 'grams', 'form.addIng': '+ Ingredient',
    'form.instr': 'Cooking instructions (optional)', 'form.save': 'Save meal',
    'form.errName': 'Give the meal a name', 'form.errNum': 'Calories and protein are required', 'form.errDup': 'A meal with that name already exists',

    'cal.title': 'Calendar', 'cal.week': 'Week', 'cal.month': 'Month', 'cal.year': 'Year', 'cal.prev': 'Previous', 'cal.next': 'Next',
    'cal.l1': 'Calories & protein hit', 'cal.l2': 'One of them', 'cal.l3': 'Neither',
    'cal.none': 'Nothing logged this day.', 'cal.meals': 'Meals',
    'cal.dKcal': 'kcal / {n}', 'cal.dProt': 'protein g / {n}', 'cal.dCarb': 'carbs g', 'cal.dFat': 'fats g',

    'body.title': 'Body', 'goal.bulk': 'Bulk', 'goal.maintain': 'Maintenance', 'goal.cut': 'Cut',
    'body.height': 'Height (cm)', 'body.weight': 'Weight (kg)', 'body.age': 'Age', 'body.sex': 'Sex',
    'sex.male': 'Male', 'sex.female': 'Female', 'body.activity': 'Activity level',
    'act.1': 'Sedentary – little exercise', 'act.2': 'Light – 1–3 workouts/wk',
    'act.3': 'Moderate – 3–5 workouts/wk', 'act.4': 'Very active – 6–7 workouts/wk',
    'body.targets': 'Your daily targets', 'body.kcalGoal': 'kcal goal', 'body.protGoal': 'g protein', 'body.maint': 'kcal maintenance',
    'body.explain': 'Maintenance = Mifflin-St Jeor BMR ({bmr}) × activity. {goal}: {adj} kcal, protein {pk} g per kg. Green day: calories within −{u}/+{o} kcal of goal and protein within {pb} g of goal or higher.',
    'lang.title': 'Language',
    'acct.title': 'Account', 'acct.signedIn': 'Signed in as {name}', 'acct.logout': 'Log out', 'acct.changePw': 'Change password',
    'pw.title': 'Change password', 'pw.current': 'Current password', 'pw.new': 'New password', 'pw.save': 'Save',
    'pw.done': 'Password changed', 'pw.wrong': 'Current password is wrong',
    'data.title': 'Your data', 'data.help': 'Everything is stored on this device, separately for each account. Export a backup now and then.',
    'data.exMeals': 'Export meals CSV', 'data.imMeals': 'Import meals CSV', 'data.exAll': 'Backup everything', 'data.imAll': 'Restore backup',
    'data.reseed': 'Reload meals from repo',
    'data.reseedConfirm': 'Replace all of your meals on this device with {file} from the repo?',
    'data.reseedFallback': 'No file for you in the repo yet – loaded the starter meals instead.',
    'data.reseeded': 'Meals reloaded', 'data.loadFail': 'Could not load meals from the repo',
    'body.version': 'Version {v}',

    'ex.mealsTitle': 'Meals CSV', 'ex.backupTitle': 'Backup', 'ex.copy': 'Copy', 'ex.download': 'Download',
    'ex.copied': 'Copied', 'ex.selectAll': 'Select all and copy',
    'im.mealsTitle': 'Import meals CSV', 'im.mealsHelp': 'Paste CSV or choose a file. Meals with the same name are replaced; others are kept.',
    'im.backupTitle': 'Restore backup', 'im.backupHelp': 'Paste a backup JSON or choose the file. This replaces everything in your account on this device.',
    'im.paste': '…or paste here', 'im.go': 'Import', 'im.imported': 'Imported {n} meals', 'im.restored': 'Backup restored',
    'im.badCsvEmpty': 'CSV is empty', 'im.badCsvCols': 'CSV needs name, calories and protein columns',
    'im.badBackup': 'Not a valid backup', 'im.failed': 'Import failed',

    'auth.login': 'Log in', 'auth.register': 'Create account', 'auth.username': 'Username', 'auth.password': 'Password',
    'auth.confirm': 'Repeat password', 'auth.userHelp': 'Letters, numbers, _ or -, 2–20 characters',
    'auth.pwHelp': 'At least 6 characters. Passwords cannot be recovered.',
    'auth.importLegacy': 'Import the data already saved on this device',
    'auth.errUser': 'Invalid username', 'auth.errPwShort': 'Password must be at least 6 characters',
    'auth.errMatch': 'Passwords do not match', 'auth.errTaken': 'That username is already taken on this device',
    'auth.errBad': 'Wrong username or password', 'auth.errCrypto': "This browser can't hash passwords securely (it needs https)",
    'auth.working': 'Please wait…', 'auth.forgot': 'Forgot password?',
    'auth.forgotText': 'Passwords cannot be recovered. You can remove an account from this device and create it again (then restore your backup). Type the username to remove:',
    'auth.forgotBtn': 'Remove account from this device',
    'auth.forgotConfirm': 'Remove account "{name}" and all its data from this device? This cannot be undone.',
    'auth.removed': 'Account removed', 'auth.noSuch': 'No such account on this device'
  },

  ru: {
    'app.title': 'Счётчик калорий',
    'tab.today': 'Сегодня', 'tab.recipes': 'Рецепты', 'tab.calendar': 'Календарь', 'tab.body': 'Тело',
    'kcal': 'ккал', 'g': 'г', 'cancel': 'Отмена', 'close': 'Закрыть', 'remove': 'Удалить',
    'line.kcalP': '{kcal} ккал · {p} г Б', 'line.kcalProt': '{kcal} ккал · {p} г белка',
    'err.save': 'Не удалось сохранить – память заполнена или заблокирована',

    'st.green': 'В норме', 'st.yellow': 'Почти', 'st.red': 'Мимо цели', 'st.none': 'Нет данных', 'sofar': ' (пока)',

    'today.title': 'Сегодня', 'today.kcalOf': '/ {n} ккал', 'today.protOf': '/ {n} г белка',
    'today.macros': 'Углеводы {c} г · Жиры {f} г',
    'today.addTitle': 'Добавить блюдо', 'today.placeholder': 'Начните вводить название блюда…', 'today.servings': 'Порции', 'today.add': 'Добавить',
    'today.perServing': '{kcal} ккал · {p} г белка на порцию',
    'today.noMatch': 'Ничего не найдено – добавьте блюдо во вкладке «Рецепты»',
    'today.pickMeal': 'Выберите блюдо из списка', 'today.badServ': 'Укажите количество порций',
    'today.eaten': 'Съедено сегодня', 'today.none': 'Пока ничего не записано.',
    'msg.start': 'Цель на день: {kcal} ккал и {p} г белка. Добавьте приём пищи, чтобы начать.',
    'msg.over': 'превышение цели на {n} ккал', 'msg.reached': 'цель по калориям достигнута', 'msg.left': 'осталось {n} ккал',
    'msg.behind': 'белка не хватает: {n} г', 'msg.onpace': 'белка достаточно для съеденного',

    'rec.title': 'Рецепты', 'rec.search': 'Поиск блюд…', 'rec.new': '+ Новое', 'rec.none': 'Блюда не найдены.',
    'rec.summary': '{kcal} ккал · Б {p} г · У {c} г · Ж {f} г',
    'rec.ingredients': 'Ингредиенты', 'rec.noIngs': 'Не указаны.', 'rec.instructions': 'Приготовление',
    'rec.edit': 'Изменить', 'rec.delete': 'Удалить', 'rec.confirmDel': 'Удалить «{name}»? (Уже записанные дни не изменятся.)',
    'form.editTitle': 'Изменить блюдо', 'form.newTitle': 'Новое блюдо', 'form.name': 'Название',
    'form.cal': 'Калории (на порцию)', 'form.pro': 'Белки (г)', 'form.carb': 'Углеводы (г, необязательно)', 'form.fat': 'Жиры (г, необязательно)',
    'form.ings': 'Ингредиенты (граммы)', 'form.ing': 'Ингредиент', 'form.grams': 'граммы', 'form.addIng': '+ Ингредиент',
    'form.instr': 'Способ приготовления (необязательно)', 'form.save': 'Сохранить блюдо',
    'form.errName': 'Введите название блюда', 'form.errNum': 'Укажите калории и белки', 'form.errDup': 'Блюдо с таким названием уже есть',

    'cal.title': 'Календарь', 'cal.week': 'Неделя', 'cal.month': 'Месяц', 'cal.year': 'Год', 'cal.prev': 'Назад', 'cal.next': 'Вперёд',
    'cal.l1': 'Калории и белок в норме', 'cal.l2': 'Что-то одно', 'cal.l3': 'Ничего',
    'cal.none': 'В этот день ничего не записано.', 'cal.meals': 'Приёмы пищи',
    'cal.dKcal': 'ккал / {n}', 'cal.dProt': 'белок, г / {n}', 'cal.dCarb': 'углеводы, г', 'cal.dFat': 'жиры, г',

    'body.title': 'Тело', 'goal.bulk': 'Набор', 'goal.maintain': 'Поддержание', 'goal.cut': 'Похудение',
    'body.height': 'Рост (см)', 'body.weight': 'Вес (кг)', 'body.age': 'Возраст', 'body.sex': 'Пол',
    'sex.male': 'Мужской', 'sex.female': 'Женский', 'body.activity': 'Уровень активности',
    'act.1': 'Сидячий – без тренировок', 'act.2': 'Лёгкий – 1–3 тренировки/нед.',
    'act.3': 'Умеренный – 3–5 тренировок/нед.', 'act.4': 'Высокий – 6–7 тренировок/нед.',
    'body.targets': 'Ваши нормы на день', 'body.kcalGoal': 'цель, ккал', 'body.protGoal': 'г белка', 'body.maint': 'ккал на поддержание',
    'body.explain': 'Поддержание = базовый обмен по формуле Миффлина – Сан-Жеора ({bmr}) × активность. {goal}: {adj} ккал, белок {pk} г на кг. Зелёный день: калории в пределах −{u}/+{o} ккал от цели, белок не меньше цели минус {pb} г.',
    'lang.title': 'Язык',
    'acct.title': 'Аккаунт', 'acct.signedIn': 'Вы вошли как {name}', 'acct.logout': 'Выйти', 'acct.changePw': 'Сменить пароль',
    'pw.title': 'Смена пароля', 'pw.current': 'Текущий пароль', 'pw.new': 'Новый пароль', 'pw.save': 'Сохранить',
    'pw.done': 'Пароль изменён', 'pw.wrong': 'Текущий пароль неверный',
    'data.title': 'Ваши данные', 'data.help': 'Все данные хранятся на этом устройстве отдельно для каждого аккаунта. Время от времени делайте резервную копию.',
    'data.exMeals': 'Экспорт блюд (CSV)', 'data.imMeals': 'Импорт блюд (CSV)', 'data.exAll': 'Резервная копия', 'data.imAll': 'Восстановить копию',
    'data.reseed': 'Загрузить блюда из репозитория',
    'data.reseedConfirm': 'Заменить все ваши блюда на этом устройстве файлом {file} из репозитория?',
    'data.reseedFallback': 'Вашего файла в репозитории пока нет – загружены стартовые блюда.',
    'data.reseeded': 'Блюда загружены', 'data.loadFail': 'Не удалось загрузить блюда из репозитория',
    'body.version': 'Версия {v}',

    'ex.mealsTitle': 'Блюда (CSV)', 'ex.backupTitle': 'Резервная копия', 'ex.copy': 'Копировать', 'ex.download': 'Скачать',
    'ex.copied': 'Скопировано', 'ex.selectAll': 'Выделите всё и скопируйте',
    'im.mealsTitle': 'Импорт блюд (CSV)', 'im.mealsHelp': 'Вставьте CSV или выберите файл. Блюда с одинаковыми названиями заменяются, остальные сохраняются.',
    'im.backupTitle': 'Восстановление копии', 'im.backupHelp': 'Вставьте JSON резервной копии или выберите файл. Это заменит все данные вашего аккаунта на этом устройстве.',
    'im.paste': '…или вставьте сюда', 'im.go': 'Импортировать', 'im.imported': 'Импортировано блюд: {n}', 'im.restored': 'Копия восстановлена',
    'im.badCsvEmpty': 'CSV пуст', 'im.badCsvCols': 'В CSV нужны столбцы name, calories и protein',
    'im.badBackup': 'Это не резервная копия', 'im.failed': 'Не удалось импортировать',

    'auth.login': 'Войти', 'auth.register': 'Создать аккаунт', 'auth.username': 'Имя пользователя', 'auth.password': 'Пароль',
    'auth.confirm': 'Повторите пароль', 'auth.userHelp': 'Латинские буквы, цифры, _ или -, от 2 до 20 символов',
    'auth.pwHelp': 'Не менее 6 символов. Пароль восстановить нельзя.',
    'auth.importLegacy': 'Перенести данные, уже сохранённые на этом устройстве',
    'auth.errUser': 'Некорректное имя пользователя', 'auth.errPwShort': 'Пароль должен быть не короче 6 символов',
    'auth.errMatch': 'Пароли не совпадают', 'auth.errTaken': 'Это имя уже занято на этом устройстве',
    'auth.errBad': 'Неверное имя или пароль', 'auth.errCrypto': 'Браузер не умеет безопасно хешировать пароли (нужен https)',
    'auth.working': 'Подождите…', 'auth.forgot': 'Забыли пароль?',
    'auth.forgotText': 'Пароль восстановить нельзя. Можно удалить аккаунт с этого устройства и создать заново (затем восстановите резервную копию). Введите имя пользователя для удаления:',
    'auth.forgotBtn': 'Удалить аккаунт с этого устройства',
    'auth.forgotConfirm': 'Удалить аккаунт «{name}» и все его данные с этого устройства? Это нельзя отменить.',
    'auth.removed': 'Аккаунт удалён', 'auth.noSuch': 'Такого аккаунта на этом устройстве нет'
  }
};

let LANG = 'en';
try { LANG = localStorage.getItem('calorie.lang') || ((navigator.language || '').toLowerCase().startsWith('ru') ? 'ru' : 'en'); } catch (e) { /* ignore */ }
if (!I18N[LANG]) LANG = 'en';

function t(key, vars) {
  let s = (I18N[LANG] && I18N[LANG][key]) ?? I18N.en[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return s;
}
function applyStaticText() {
  document.documentElement.lang = LANG;
  document.title = t('app.title');
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
}
function setLang(l) {
  if (!I18N[l]) return;
  LANG = l;
  try { localStorage.setItem('calorie.lang', l); } catch (e) { /* ignore */ }
  applyStaticText();
}
