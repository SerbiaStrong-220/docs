# Прототипы и YAML

## Размещение файлов

- Для нового ID сначала поищи подходящий файл в [каталоге механики SS220](ss220-conventions.md#где-размещать).
- Используй расширение `.yml`. При обходе каталогов [загрузчик](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Prototypes/PrototypeManager.YamlLoad.cs#L34) и [валидатор](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Prototypes/PrototypeManager.YamlValidate.cs#L26) пропускают `.yaml` и файлы, имя которых начинается с точки.
- Для изменения существующего прототипа правь его определение. Повторное объявление того же `type` и `id` в папке SS220 вызовет [ошибку загрузки](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Prototypes/PrototypeManager.YamlLoad.cs#L227). Для отдельного варианта используй новый ID.
- Проверь [разметку правок апстрима](ss220-conventions.md#метки-изменений-ss220) и [CLA для новых файлов](ss220-conventions.md#cla-шапка-в-новых-файлах).

## Переиспользование существующих механик

Если правка данных меняет игровое поведение, включая баланс и условия действия, сначала [проверь геймдизайн](game-design.md).
При [поиске готового решения](gameplay-systems.md#поиск-готовых-решений) сравни итоговые компоненты и параметры после наследования. Попробуй настроить нужное поведение сочетанием компонентов и их полей. Для списков эффектов сверь [механизм применения и условия](effects.md#применение-entityeffect).

## Форматирование YAML

- Используй два пробела на уровень вложенности, без табуляции. В блочном списке выравнивай `-` по ключу, которому принадлежит список. Поля элемента сдвигай на два пробела относительно `-`. См. [.editorconfig](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/.editorconfig#L354).
- Разделяй соседние прототипы одной пустой строкой. Между компонентами одной сущности пустых строк не оставляй. Сохраняй форматирование за пределами правки.
- Для `categories` и нескольких родителей обычно используют короткие списки в квадратных скобках. Для компонентов, тегов и эффектов используй блочные списки.

Пример из списка `components` у [плитки жидкой плазмы](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Resources/Prototypes/SS220/Entities/Tile/Low_desert_liquid_plasma/liquid_plasma.yml#L16).
Выровняй строку `- type: TileEntityEffect` по ключу `components`, а строки с `- !type:` — по ключу `effects`.

```yaml
  - type: TileEntityEffect
    effects:
    - !type:Flammable
      multiplier: 3.75
      multiplierOnExisting: 0.75
    - !type:Ignite
```

## Структура и именование прототипов

- В корне файла размещай список прототипов. Для каждого укажи `type` и `id`. ID должен быть уникален в пределах типа во всех загружаемых каталогах, включая апстрим и SS220.
- Для новых ID по умолчанию используй `PascalCase` и учитывай соглашения механики. Не используй [формат `prefix.Something`](https://docs.spacestation14.com/en/general-development/codebase-info/conventions.html#yaml-and-data-field-naming).
- Сохраняй точный регистр ссылок и зарегистрированных имён. Например, у [прототипа тега](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/Tag/TagPrototype.cs#L10) тип записывается как `Tag`.
- Для сущности располагай поля в порядке `type` → `abstract` → `parent` → `id` → `categories` → `name` → `suffix` → `description` → `components`. Пропускай ненужные поля. Общие компоненты по возможности размещай перед специализированными.

## Компоненты и поля данных

- Дефис открывает элемент списка. В корне файла `- type: entity` задаёт тип прототипа. В списке `components` поле `type` задаёт зарегистрированное имя компонента. Тег `!type:Flammable` выбирает конкретный тип значения в [списке эффектов](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Server/Tiles/TileEntityEffectComponent.cs#L17).
- Сверь имена с регистрацией прототипа и компонента, а поля — с объявлениями в C#. Учитывай явное имя в `[DataField]`, тип, `required`, допустимые значения, значение по умолчанию и пользовательский сериализатор.
- Проверь, на какой стороне зарегистрирован компонент и где его используют. Если компонент доступен только на сервере или только на клиенте, проверь, что другая сторона корректно его игнорирует.
- В одном списке `components` указывай каждый компонент один раз. Чтобы изменить унаследованный компонент, задай в потомке только нужные поля.

## Наследование и переопределение

1. Убедись, что тип поддерживает [`IInheritingPrototype`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Prototypes/IPrototype.cs#L43). Проследи всю цепочку `parent`. Не дублируй унаследованные значения.
2. Для обычного поля сначала смотри значение в самом прототипе. Если поле пропущено, проверь родителей в порядке перечисления. Используется значение первого родителя, у которого поле задано явно или унаследовано. Если значения нет во всей цепочке, проверь обязательность поля и значение по умолчанию в C#.
3. Проверь [правила наследования поля](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Serialization/Manager/SerializationManager.Composition.cs#L187). Обычная коллекция при переопределении заменяется целиком. `[AlwaysPushInheritance]` включает обработку родительского значения даже при наличии дочернего, `[NeverPushInheritance]` отключает наследование поля. Учитывай специальные обработчики типа.
4. У сущности [компоненты объединяются по типу](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Serialization/TypeSerializers/Implementations/ComponentRegistrySerializer.cs#L193). Если потомок пропустит компонент, он всё равно унаследует его. Если компонент не нужен, подбери другую базу или вынеси общие свойства в отдельного родителя.
5. При изменении родителя проверь потомков, включая косвенных. Учитывай, какие из значений они переопределяют.

Например, [ClothingHeadBase](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Resources/Prototypes/Entities/Clothing/Head/base_clothinghead.yml#L28) задаёт теги `ClothMade` и `WhitelistChameleon`.
Его потомок [ClothingHeadWhiteCapHat](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Resources/Prototypes/SS220/Entities/Clothing/Head/hats.yml#L56) задаёт собственный набор.

```yaml
- type: entity
  parent: ClothingHeadBase
  id: ClothingHeadWhiteCapHat
  name: captain's white hat
  description: A special white hat made to order for the captain.
  components:
  - type: Sprite
    sprite: SS220/Clothing/Head/Hats/captain_white.rsi
  - type: Clothing
    sprite: SS220/Clothing/Head/Hats/captain_white.rsi
  - type: Tag
    tags:
    - Ian
    - HamsterWearable
```

У шляпы сохраняется родительское значение `Sprite.state` (`icon`), а в [`Tag.tags`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/Tag/TagComponent.cs#L9) остаются только `Ian` и `HamsterWearable`.
Если нужно добавить тег и сохранить прежние, перечисли в потомке весь нужный набор.

## Абстрактные прототипы

- Для базы, которая служит только для наследования, используй `abstract: true`. Такой прототип нельзя получить через обычный поиск по ID или создать как сущность.
- Чтобы скрыть доступную для создания сущность из меню спавна, добавь категорию [`HideSpawnMenu`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Resources/EnginePrototypes/entityCategory.yml#L14). Сохрани остальные нужные категории. Сама `HideSpawnMenu` потомкам не передаётся.

## Типизированные идентификаторы в C#

| Назначение | Тип |
|---|---|
| Ссылка на прототип сущности | [`EntProtoId`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Prototypes/EntProtoId.cs#L20) |
| Ссылка на прототип сущности, у которого требуется конкретный компонент | `EntProtoId<TComponent>`, например [`EntProtoId<ShellableItemComponent>`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/SS220/ItemShell/ItemShellComponent.cs#L26) |
| Ссылка на прототип другого типа | [`ProtoId<TPrototype>`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Prototypes/ProtoId.cs#L17) |
| Необязательная ссылка на прототип | Соответствующий тип с `?`, например `EntProtoId?` |
| Собственный ID при объявлении прототипа | `string` с [`[IdDataField]`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Prototypes/IPrototype.cs#L65) |
| Ссылка на экземпляр сущности в игровом мире | Локально — `EntityUid`. Для передачи по сети см. [ссылки на сущности](networking.md#ссылки-на-сущности) |

Используй типизированные ссылки и в коллекциях. Для `EntProtoId<TComponent>` [валидатор поля](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Serialization/TypeSerializers/Implementations/EntProtoIdSerializer.cs#L53) проверяет наличие компонента в прототипе. Учитывай, что состав компонентов экземпляра может измениться во время игры.

## Переименование, удаление и миграции

Сохраняй существующие ID при правках стиля. Перед переименованием или удалением проверь ссылки в C#, YAML, Fluent, картах и сохранённых данных. Учти наследников, рецепты, спавнеры, наборы снаряжения и ID, собираемые из частей.

Для совместимости со старыми картами проверь, нужна ли миграция ID сущностей в [`Resources/migration.yml`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Resources/migration.yml#L1).
[MapMigrationSystem](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Server/Maps/MapMigrationSystem.cs#L63) передаёт загрузчику соответствия ID и список удалённых прототипов. Пустое значение или `null` помечает сущности для удаления.

[Загрузчик карты](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/EntitySerialization/EntityDeserializer.cs#L420) ищет замену один раз. При повторном переименовании проверь все исторические ID. Если `OldItem` сначала стал `NewItem`, а затем `FinalItem`, укажи конечный ID для обоих прежних имён.

```yaml
OldItem: FinalItem
NewItem: FinalItem
```

Эта миграция касается ID загружаемой сущности. Проверь отдельно ссылки внутри сериализованных полей, другие типы прототипов и обращения из кода. Соблюдай [ограничения на правку карт](../AGENTS.md#разрешения).

## Локализация и ресурсы

- Проверь [локализацию прототипа](localization.md#локализация-прототипов), включая унаследованные названия, описания и суффиксы.
- Сверь регистр путей, наличие файлов, состояний RSI, звуков и коллекций звуков. Для ссылок на другие прототипы проверь их тип и ID.

## Проверка результата

1. Проверь итоговые компоненты и значения после наследования у изменённых прототипов и затронутых потомков. Проверь поведение в местах их использования.
2. Выбери [проверку прототипов](build-test.md#что-подтверждают-проверки). Если поведение зависит от компонента на конкретной стороне, проверь его регистрацию и использование там.
3. Для игровых YAML-прототипов см. [порядок запуска линтера](../AGENTS.md#разрешения) и [команду](build-test.md#выбор-проверки-по-задаче).

## Дополнительные материалы

- [Прототипы SS220](https://serbiastrong-220.github.io/ss220-docs/development/prototypes/) и [наставления по работе с репозиторием SS220](https://serbiastrong-220.github.io/ss220-docs/development/ss220-guidelines/).
- [Синтаксис YAML](https://docs.spacestation14.com/en/general-development/tips/yaml-crash-course.html), [конвенции SS14](https://docs.spacestation14.com/en/general-development/codebase-info/conventions.html#yaml-conventions) и [наследование прототипов](https://docs.spacestation14.com/en/ss14-by-example/yaml-inheritance-guide.html).
