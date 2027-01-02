# API систем сущностей

Правила относятся к `EntitySystem` и взаимодействию с RobustToolbox. Об ответственности систем и хранении состояния см. [ECS](ecs-performance.md), о структуре класса и документации — [стиль C#](csharp-style.md).

## Зависимости

В системе получай сервисы и другие системы через `[Dependency]`. Для операций с сущностями сначала ищи [методы самого `EntitySystem`](https://docs.spacestation14.com/en/general-development/codebase-info/conventions.html#proxy-methods).

- Новые классы с внедряемыми зависимостями объявляй `partial`. В `partial`-классах новые и изменяемые поля `[Dependency]` объявляй без `readonly`. Перед добавлением зависимости проверь все части класса.
- [Генератор `IHasDependencies`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Analyzers/Generators/HasDependenciesGenerator.cs#L107-L108) работает только с `partial`-типами и пропускает весь тип, если хотя бы одно из его полей `[Dependency]` объявлено с `readonly`. Для вложенных классов [все содержащие их типы](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Roslyn.Shared/PartialTypeHelper.cs#L35-L47) также должны быть `partial`. У движка есть и [другие способы внедрения](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/IoC/DependencyCollection.cs#L498).
- Оставляй обычные поля `readonly` и несвязанные зависимости без изменений. Не меняй существующие объявления только ради кодогенерации, если это выходит за рамки задачи.
- Учитывай, кто создаёт объект и когда он получает зависимости. Например, [окно арены](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Client/SS220/Arena/Lobby/ArenaLobbyWindow.xaml.cs#L44) вызывает `IoCManager.InjectDependencies(this)` при создании. В UI систему можно получить через `IEntityManager`. Избегай повторного внедрения.

## Публичный API системы

Выбирай минимально необходимую область видимости метода. Перед изменением доступности проверь существующих потребителей, включая тесты.

Для [публичного игрового API системы](https://docs.spacestation14.com/en/general-development/codebase-info/conventions.html#public-api-method-signature) ставь параметры сущностей перед остальными аргументами.

| Что требуется методу | Параметр |
|---|---|
| Только идентификатор сущности | `EntityUid` |
| Сущность может отсутствовать | `EntityUid?` с `null` для отсутствующей сущности |
| Нужен компонент, который вызывающий код может уже иметь | `Entity<TComponent?>` с проверкой `Resolve` в начале публичного метода |
| Приватный метод или обработчик получает заведомо известный компонент | `Entity<TComponent>`, если это поддерживает сигнатура |

В `Entity<TComponent?>` знак `?` означает, что вызывающий код может передать только ID. Для самой операции компонент может быть обязателен.
Сохраняй сигнатуры, заданные интерфейсом, переопределяемым методом или подпиской. [Имя метода](csharp-style.md#именование-и-назначение-методов) выбирай по его действию.

Пример из [HallucinationSystem](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Server/SS220/Hallucination/HallucinationSystem.cs#L76). Метод проверяет наличие обязательного компонента до изменения состояния.

```csharp
    /// <summary>
    /// Sets the active flag and resets the next update time to the current game time.
    /// </summary>
    public void SetHallucinationSourceActiveFlag(Entity<HallucinationSourceComponent?> source, bool active)
    {
        if (!Resolve(source, ref source.Comp))
            return;

        source.Comp.IsActive = active;
        source.Comp.NextUpdateTime = _gameTiming.CurTime;
    }
```

## Получение компонентов

| Метод | Когда использовать |
|---|---|
| [`Resolve`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntitySystem.Resolve.cs#L20) | Компонент мог быть передан вызывающим кодом. Проверь результат до обращения к полям |
| [`TryComp`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntitySystem.Proxy.cs#L492) | Компонент может отсутствовать, при успехе нужен сам экземпляр |
| [`HasComp`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntitySystem.Proxy.cs#L660) | Достаточно проверить наличие |
| [`Comp`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntitySystem.Proxy.cs#L465) | Наличие гарантировано на этом этапе жизненного цикла |
| [`EnsureComp`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntitySystem.Proxy.cs#L718) | Операция предусматривает создание отсутствующего компонента |

[`Resolve`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntitySystem.Resolve.cs#L20) использует переданный компонент, если ссылка не пуста и `Deleted == false`. Иначе метод ищет компонент у сущности. При неудаче он возвращает `false` и по умолчанию пишет ошибку в лог.
Передавай `logMissing: false` при ожидаемом отсутствии компонента, например в [`TryAddKnowledge`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/SS220/Experience/Systems/Experience/ExperienceSystem.Knowledge.API.cs#L11).
Если отсутствие нарушает контракт, сохрани диагностику. Не добавляй компонент только для подавления ошибки.

После [`RemCompDeferred`](entity-lifecycle.md#немедленное-и-отложенное-удаление) остановленный компонент ещё может пройти проверку `Resolve`. Если операция требует работающего компонента, учти его [стадию жизненного цикла](entity-lifecycle.md#инициализация).

## События и подписки

- Для действия, у которого есть система-владелец, вызывай её публичный метод. События подходят для уведомлений, проверок и расширения поведения другими подписчиками. См. [соглашения SS14 о событиях](https://docs.spacestation14.com/en/general-development/codebase-info/conventions.html#events).
- Для имён типов событий используй суффикс `Event`, например `InteractionAttemptEvent`.
- [Соглашения Space Wizards](https://docs.spacestation14.com/en/general-development/codebase-info/conventions.html#event-naming) предписывают для обработчиков форму `OnXEvent`. В SS220 допустимы имена с суффиксом `Event` и без него, например [`OnInteractionAttempt` и `OnAttemptMeleeUserEvent`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/SS220/Grab/SharedGrabSystem.cs#L85-L88). Учитывай стиль системы. При ревью не считай отсутствие суффикса у обработчика нарушением.
- Для нового обычного локального события используй атрибут `[ByRefEvent]` и `struct` или `record struct`. Если подписчики не меняют данные события, предпочитай `readonly`.
- Согласуй объявление, способ вызова и сигнатуры всех обработчиков. Для локального события по ссылке передавай переменную через `ref` и принимай её через `ref`. См. [объявление `KnowledgeGainedEvent`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/SS220/Experience/ExperienceEvents.cs#L42) и [его вызов](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/SS220/Experience/Systems/Experience/ExperienceSystem.Knowledge.API.cs#L32).
- Для событий действий и DoAfter наследуйся от соответствующего базового класса. Примеры — [события AstralLeap](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/SS220/AstralLeap/AstralLeapEvents.cs#L9) и [обработчик DoAfter](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/SS220/AstralLeap/AstralLeapSystem.cs#L69). Класс тоже может передаваться обработчику через `ref`.
- Для [`RaiseNetworkEvent`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntitySystem.cs#L159) нужен `EntityEventArgs`, для [сообщений BUI](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/SS220/Calculator/CalculatorUIData.cs#L23) — `BoundUserInterfaceMessage`. Проверь [сетевой контракт и получателей сообщения](networking.md#сетевые-события).
- Если действие можно отменить, подними событие проверки до выполнения действия. После вызова проверь `Cancelled` и учти изменённые аргументы. Добавляй возможность отмены только там, где она предусмотрена механикой.
- [`SubscribeLocalEvent` системы](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntitySystem.Subscriptions.cs#L112) учитывает подписки для автоматической отписки. Для остальных подписок проверь, кто их снимает при завершении работы.

### Порядок обработчиков и повторный вход

- Если результат зависит от порядка обработчиков одного события, задай зависимость через `before` или `after` с типами систем, когда подписка это поддерживает. Соблюдай [правила упорядочивания](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntityEventBus.Ordering.cs#L82). Задай одинаковые ограничения для всех подписок одной системы на это событие и исключи циклы. Порядок строк в `Initialize()` сам по себе не гарантирует порядок вызова.
- Для разных событий проследи, где и в какой последовательности их поднимают. Синхронный обработчик может вызвать исходный метод повторно, сменить владельца или удалить компонент. Перед продолжением проверь, какие из исходных условий всё ещё выполняются. Учитывай повторный вход при [переиспользовании буферов](ecs-performance.md#переиспользование-коллекций).

## Время и таймеры

Для игровых интервалов и временных отметок используй `TimeSpan`. Сравнивай срок с `IGameTiming.CurTime`. Учитывай различие между длительностью и моментом срабатывания.

| Задача | Расчёт следующего срока |
|---|---|
| Выдержать полный интервал после действия | `next = now + interval`, как при [задержке между действиями с бокалами](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/SS220/ClinkGlasses/SharedClinkGlassesSystem.cs#L278) |
| Сохранить периодичность относительно предыдущего срока | `next += interval`, как при [периодической проверке галлюцинаций](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Server/SS220/Hallucination/HallucinationSystem.cs#L62) |

Если предыдущий срок был 30 с, сейчас 40 с, а интервал равен 2 с, первый вариант даст 42 с, второй — 32 с.
Для периодической задачи проверь начальный срок и реши, должны ли пропущенные срабатывания выполняться позже. При рефакторинге сохрани исходное поведение.

- Если таймер должен останавливаться вместе с сущностью, используй [атрибуты паузы](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Analyzers/ComponentPauseGeneratorAttributes.cs#L8) для сдвига временной отметки при снятии паузы. Пометь компонент `[AutoGenerateComponentPause]`, а поле со сроком — `[AutoPausedField]`. Не сдвигай длительность и не компенсируй одну паузу дважды.
- Для сериализуемой абсолютной отметки игрового времени используй [`TimeOffsetSerializer`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Serialization/TypeSerializers/Implementations/Custom/TimeOffsetSerializer.cs#L15). Интервал сохраняй как длительность. Подробнее см. [TimeSpans](https://docs.spacestation14.com/en/general-development/codebase-info/conventions.html#timespans).

## DataField и ViewVariables

[Движок сначала проверяет явный `ViewVariables`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/ViewVariables/ViewVariablesUtility.cs#L33). У атрибута без аргументов [доступ только для чтения](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/ViewVariables/ViewVariablesAttribute.cs#L12).

| Объявление | Доступ через VV |
|---|---|
| `[DataField]` | `ReadWrite` |
| `[DataField, ViewVariables(VVAccess.ReadWrite)]` | `ReadWrite`, явное указание доступа избыточно |
| `[DataField, ViewVariables]` или `[DataField, ViewVariables(VVAccess.ReadOnly)]` | `ReadOnly` |
| `[ViewVariables]` | `ReadOnly` |

Удаление явного ограничения `ReadOnly` у поля с `[DataField]` откроет запись через VV. Перед изменением проверь требуемый доступ, [сериализацию и использование поля в YAML](prototypes.md#компоненты-и-поля-данных).

## Проверка API

Сверяй сигнатуры, перегрузки, `[Obsolete]` и поведение замены с версией `RobustToolbox`, закреплённой в репозитории игры.
Проверь места вызова и подписки, успешную и неуспешную ветки, [отмену и очистку состояния](entity-lifecycle.md), если они применимы. Для проверки выбери [подходящие тесты](build-test.md#выбор-проверки-по-задаче).
