<!-- Перевод документа Space Wizards; MPL-2.0. Изменения перевода: SS220. -->

> **Черновой машинный перевод с терминологическими правками; требуется полная редактура.** Статус и область применимости документа upstream сохранены.
> [Зафиксированный оригинал](https://github.com/space-wizards/docs/blob/e2497422b85f3e6f648234dd17439622642818ff/src/en/space-station-14/core-tech/entity-tables.md) · [Лицензия MPL-2.0](../../../../LICENSE).

<a id="entity-tables"></a>

# Таблицы сущностей

**Таблицы сущностей** – это мощный способ определения сущностей для заполнения контейнеров и генераторов.
Система состоит из рекурсивных наборов селекторов, каждый из которых может определять собственное поведение при выборе объектов.

<a id="usage"></a>

## Использование

Вы можете получить спавны из таблицы, используя `EntityTableSystem.GetSpawns`. 
Этот вызов функции принимает только `EntityTableSelector` с необязательным параметром для `System.Random`, что позволяет использовать детерминированные приложения.

На момент написания этого руководства таблицы EntityTable в основном поддерживались двумя компонентами: `EntityTableContainerFillComponent` и `EntityTableSpawnerComponent`.

`EntityTableContainerFillComponent` служит прямой заменой `ContainerFillComponent`.
Он использует тот же общий синтаксис, за исключением замены списка `EntitySpawnEntry` на `EntityTableSelector`.

Аналогично, `EntityTableSpawnerComponent` является заменой `RandomSpawnerComponent`.
Однако они не имеют одних и тех же переменных.
Эта версия поддерживает только таблицу и смещение, а не отдельные списки и случайную переменную старой системы.
Того же эффекта можно добиться за счет использования вложенных `GroupSelectors` с общим определением `prob` и `weights`, соответствующих предыдущим шансам.

<a id="example-syntax"></a>

### Пример синтаксиса

```admonish warning "Тип Спецификация"
При написании EntityTables вы должны использовать синтаксис `!type:[Class Name]` при указании селектора.

Единственным исключением является `EntSelector`.
Простое указание идентификатора заставит линтер предположить, что указанный селектор является EntitySelector.
Это значительно уменьшает объем yaml для больших таблиц.
```

Вот прототип многоразовой таблицы сущностей:
```yaml
- type: entityTable
  id: LockFillTable
  table: !type:AllSelector # <-- This means that all the children will be selected
    children:
    - id: ClothingMaskBreath # <-- This is just a single instance of an entity
    - !type:GroupSelector # <-- This means that only one of the children will be selected
      children:
      - id: EmergencyOxygenTankFilled # <-- All selectors have a default weight of 1
      - id: OxygenTankFilled
        weight: 2 # <-- This means this entry is twice as likely to be selected
    - id: ToolboxEmergencyFilled
      prob: 0.5 # <-- This means there is a 50% chance that this selector will be used.
```

Вот пример одного из них, встроенного в прототип сущности:
```yaml
- type: entity
  id: ClosetFilled
  components:
  - type: EntityTableContainerFill
    containers:
      entity_storage: !type:AllSelector
        children:
        - !type:NestedSelector # <-- This will recursively call GetSpawns on an EntityTablePrototype
          tableId: LockFillTable
        - id: ClothingMaskGas
          amount: !type:ConstantNumberSelector # <-- This will select exactly 3 of the specified entity
            value: 3
        - id: StrangePill
          amount: !type:RangeNumberSelector # <-- This will select between 2 to 6 (inclusive on both sides) of the specified entity
            range: 2, 6
```

<a id="entitytableselectors"></a>

## EntityTableSelectors

<a id="common-variables"></a>

### Общие переменные

Все EntityTableSelectors имеют следующие переменные:

- **Роллы**: количество запусков данного селектора.
Шансы `Prob` будут учитываться при каждом броске.
- **Вес:** Вес, используемый для определения того, какой селектор выбран для `GroupSelector`.
- **Проб:** Простая вероятность, используемая для определения того, запущен ли селектор.
Идет от 0 до 1

<a id="entselector"></a>

### EntSelector

- **Id:** Идентификатор EntityPrototype, который вы хотите выбрать.
Обязательно.
- **Сумма:** `NumberSelector`, соответствующий количеству `Id`, которое вы хотите выбрать.
По умолчанию 1, если ничего не указано.

ПРИМЕР:
```yml
root:
- id: PlushieLizard
  amount: !type:ConstantNumberSelector
    value: 5
    
# or

root: !type:EntSelector
- id: PlushieLizard
  amount: !type:ConstantNumberSelector
    value: 5
```

<a id="noneselector"></a>

### Нетселектор

Ничего не возвращает. 
Это можно использовать вместе с `GroupSelector` для определения вероятности.

ПРИМЕР:
```yml
containers:
- storage: !type:NoneSelector
```

<a id="allselector"></a>

### AllSelector

`AllSelector` позволяет осуществлять базовый контроль над выбором списка селекторов, которые вы хотите использовать вместе друг с другом.

- **Children:** список других EntityTableSelectors, из которых будет выбран.

ПРИМЕР:
```yml
root: !type:AllSelector
  children:
  - id: PlushieLizard
  - id: ClothingMaskGas
```

<a id="groupselector"></a>

### Селектор группы

`GroupSelector` служит заменой OrGroup EntitySpawnEntry.
Поскольку выбирается только один из дочерних элементов, обычно используется вложение нескольких GroupSelector друг в друга, чтобы настроить вероятность выбора элемента без явного расчета весов.

Аналогично, EntityTable с GroupSelector в качестве корня можно использовать в качестве универсального пула.
Это делает выбор нескольких элементов из пула таким же простым, как увеличение значения `Rolls`.

- **Дети:** список других EntityTableSelectors, один из которых будет выбран на основе случайности и значения селектора `Weight`.

ПРИМЕР:
```yml
root: !type:GroupSelector
  children:
  - id: PlushieNar
  - id: PlushieRatvar
```

<a id="nestedselector"></a>

### Вложенный селектор

`NestedSelector` существует в первую очередь для уменьшения дублирования yaml.
Поскольку таблица (или часть таблицы) может быть указана в качестве прототипа, ее использование позволяет ссылаться на нее несколько раз во многих местах.

- **TableId:** строковый идентификатор EntityTableSelector. 

ПРИМЕР:
```yml
- type: entityTable
  id: test
  table: !type:GroupSelector
    children:
    - id: PlushieLizard
    - id: PlushieNar
    - id: PlushieRatvar

- type: entity
  id: PlushSpawner
  components:
  - type: EntityTableSpawner
    table: !type:NestedSelector
      tableId: test
```

<a id="valueselectors"></a>

## Селекторы значений

<a id="numberselectors"></a>

### Селекторы чисел

`NumberSelector` — это всего лишь общий способ указания числового значения для различных селекторов.

<a id="constantnumberselector"></a>

#### Селектор константного номера

- **Значение:** Возвращает указанное значение.

ПРИМЕР:
```yml
amount: !type:ConstantNumberSelector
  value: 4
```

<a id="rangenumberselector"></a>

#### Селектор ДиапазонНомера

- **Диапазон:** Возвращает значение в пределах указанного диапазона (включительно с обеих сторон).

ПРИМЕР:
```yml
rolls: !type:RangeNumberSelector
  range: 6, 2019
```

<a id="custom-selectors"></a>

## Пользовательские селекторы

Чтобы реализовать собственный селектор таблицы сущностей, создайте новый класс, наследуемый от `EntityTableSelector`.
Затем просто переопределите `GetSpawns(System.Random, IEntityManager, IPrototypeManager)` и создайте свою реализацию.

Вы можете добавить в класс любые поля данных, но не можете использовать внедрение зависимостей для добавления систем.
Если вы хотите вызвать менеджера или систему, самый простой способ сделать это — создать новый `EntitySystem` с общедоступным API, который обрабатывает выбор, а затем получить систему через предоставленный `IEntityManager`.

NumberSelectors работают так же, просто используя `NumberSelector` вместо `EntityTableSelector`. 