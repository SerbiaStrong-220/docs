# Эффекты и статусы

## Выбор механизма

| Задача | Что использовать |
|---|---|
| Выполнить конкретную операцию из кода, например изменить урон | Вызови API ответственной системы и проверь результат |
| Настроить список действий, условия и вероятность в YAML | Проверь доступные `EntityEffect` и место вызова `SharedEntityEffectsSystem` |
| Сохранить состояние на цели до истечения срока или явного снятия | Проверь готовые прототипы и API `Content.Shared.StatusEffectNew.StatusEffectsSystem` |
| Наложить или снять статус из списка эффектов | Используй `!type:ModifyStatusEffect` со ссылкой на прототип сущности статуса |
| Менять характеристику, пока предмет надет или удерживается | Сначала проверь существующие компоненты экипировки и события пересчёта характеристики |

Для новых статусов используй `Content.Shared.StatusEffectNew`. В проекте есть одноимённая [устаревшая система](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffect/StatusEffectsSystem.cs#L12) в `Content.Shared.StatusEffect` и связанный с ней [`GenericStatusEffect`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/EntityEffects/Effects/StatusEffects/GenericStatusEffectEntityEffectSystem.cs#L11). При работе со старым контентом проверь идентификаторы, условия и потребителей до замены механизма.

## Применение EntityEffect

1. Найди, кто читает список `effects`. Проверь цель, инициатора, значение `scale` и условия запуска, включая [унаследованные поля](prototypes.md#наследование-и-переопределение).
2. Проверь перегрузку `ApplyEffects`. В приведённой ревизии [вариант с `float`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/EntityEffects/SharedEntityEffectsSystem.cs#L74) передаёт `user` в `TryApplyEffect` для каждого элемента. [Вариант с `FixedPoint2`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/EntityEffects/SharedEntityEffectsSystem.cs#L62) преобразует масштаб в `float` и вызывает первую перегрузку без `user`.
3. [`TryApplyEffect`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/EntityEffects/SharedEntityEffectsSystem.cs#L91) проверяет `MinScale`, вероятность и условия. Отказ одного элемента не останавливает остальные.
4. [`ApplyEffect`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/EntityEffects/SharedEntityEffectsSystem.cs#L116) пропускает эти проверки. Вызывай его напрямую только там, где такой обход предусмотрен. При `Scaling = false` метод ограничивает масштаб сверху через `Math.Min(scale, 1f)`. Например, `2` станет `1`, а `0.5` сохранится.
5. [`EntityEffectSystem<T, TEffect>`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/EntityEffects/SharedEntityEffectsSystem.cs#L152) подписывает обработчик `EntityEffectEvent<TEffect>` на сущности с компонентом `T`. Проверь наличие требуемого компонента у цели и сторону, на которой зарегистрирован обработчик.

Успех `TryApplyEffect` означает, что пройдены условия вызова. Сам обработчик может отклонить действие, например если цель невосприимчива к статусу. Если от результата зависят расход предмета или награда, проверь результат конкретной операции. См. [пример с независимыми обработчиками триггера](gameplay-systems.md#взаимодействие-через-yaml).

Если готового эффекта недостаточно, опиши его параметры в типе на основе [`EntityEffectBase<TEffect>`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/EntityEffects/EntityEffect.cs#L53). Игровую логику помести в обработчик и используй публичный API владельца состояния. Учитывай масштабирование величины и длительности в конкретном обработчике.

## Создание и снятие статуса

Статус — отдельная сущность с [`StatusEffectComponent`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/Components/StatusEffectComponent.cs#L15) в контейнере цели. Различай сам статус, цель (`AppliedTo`) и источник, например предмет или реагент.

- При создании [`CanAddStatusEffect`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectsSystem.cs#L166) проверяет прототип, компонент статуса, списки разрешений и запретов и поднимает на цели `BeforeStatusEffectAddedEvent`. После успешной проверки система [создаёт статус в контейнере](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectsSystem.cs#L208). Для изменения срока уже найденного статуса этот путь не повторяется.
- [При вставке в контейнер](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectsSystem.cs#L102) система устанавливает `AppliedTo` ещё до начала действия. Когда наступает `StartEffectTime`, [`TryApplyStatusEffect`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectsSystem.cs#L151) поднимает `StatusEffectAppliedEvent` на сущности статуса и только после возврата из обработчиков ставит `Applied = true`. Продление действующего статуса не вызывает новое применение.
- При `EndEffectTime == null` статус бессрочный. При [истечении срока](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectsSystem.cs#L46) или [явном снятии](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectSystem.API.cs#L143) система ставит сущность в очередь на удаление. Учитывай [отложенное удаление](entity-lifecycle.md#немедленное-и-отложенное-удаление) при повторном обращении в том же тике.
- При [извлечении из контейнера](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectsSystem.cs#L118) на статусе вызывается `StatusEffectRemovedEvent` до очистки `AppliedTo`. Для пересчёта состояния цели используй `args.Target`. Учти возможность снятия до начала действия.

## Длительность и повторное применение

Для уже действующего статуса без задержки выбери операцию по требуемому результату. В примере осталось 8 секунд, повторное воздействие задаёт 5 секунд.

| Режим `ModifyStatusEffect` | Метод | Что происходит | Останется |
|---|---|---|---|
| `Add` | [`TryAddStatusEffectDuration`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectSystem.API.cs#L22) | Прибавляет время к текущему сроку | 13 с |
| `Set` | [`TrySetStatusEffectDuration`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectSystem.API.cs#L63) | Задаёт срок заново, может его сократить | 5 с |
| `Update` | [`TryUpdateStatusEffectDuration`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectSystem.API.cs#L106) | Сохраняет более поздний момент окончания | 8 с |
| `Remove` | [`TryRemoveTime`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectSystem.API.cs#L307) | Вычитает указанное время | 3 с |

- При отсутствии статуса первые три операции пытаются его создать. [При создании](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectsSystem.cs#L205) заданная конечная длительность должна быть положительной. Для прибавления времени только существующему статусу используй [`TryAddTime`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectSystem.API.cs#L280). И `Update`, и `TryAddTime` могут завершиться успешно без изменения срока, например у бессрочного статуса.
- В [`ModifyStatusEffect`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/EntityEffects/Effects/StatusEffects/ModifyStatusEffectEntityEffectSystem.cs#L15) параметр `effectProto` задаёт ID сущности статуса, `time` умножается на `scale`, а `delay` передаётся отдельно. [По умолчанию](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/EntityEffects/Effects/StatusEffects/BaseStatusEffectEntityEffect.cs#L13) выбраны `Update` и 2 секунды. Если `time` пропущено, проверь унаследованное значение и значение по умолчанию.
- При `Time == null` в обработчике `ModifyStatusEffect` режим `Remove` снимает статус целиком. Режимы `Add`, `Update` и `Set` в этом случае запрашивают бессрочный статус. Прибавление или вычитание конечного времени [не меняет бессрочный статус](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectsSystem.cs#L279).
- Для отложенного действия проверь отдельно время начала и окончания. До старта [повторное применение](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectsSystem.cs#L257) может приблизить начало действия. Проверь, что эффект не срабатывает раньше срока.

## Несколько источников

[`TryGetStatusEffect`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectSystem.API.cs#L187) ищет статус у цели по ID прототипа. Два источника одного ID могут изменять срок одной и той же сущности. Увеличение длительности само по себе не увеличивает силу модификатора.

- Для общего срока определи, складываются ли длительности, обновляется ли срок или новое применение заменяет оставшееся время.
- Для независимых модификаторов рассмотри разные прототипы статусов. Например, [`MovementModStatusSystem`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/Movement/Systems/MovementModStatusSystem.cs#L9) перемножает модификаторы скорости, а общий прототип означает общий срок действия.
- Для независимых вкладов нескольких экземпляров одного предмета пересчитывай результат по активным источникам или храни вклад каждого источника. Счётчик подходит, если вклады равноценны и каждому добавлению соответствует ровно одно снятие.
- При снятии временного эффекта сохрани состояние от других источников, например способность, которую персонаж получил от черты.

## Передача событий

События цели попадают на сущности статусов через [явные подписки и `RelayEvent`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectSystem.Relay.cs#L18). Проверь, передаётся ли нужное событие. На компоненте статуса обрабатывай `StatusEffectRelayedEvent<T>`, исходные аргументы доступны в `args.Args`.

[`RelayEvent`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/StatusEffectNew/StatusEffectSystem.Relay.cs#L54) обходит содержимое контейнера без проверки `Applied`. При пересчёте характеристики у владельца проверь три случая.

- До начала действия отложенный модификатор ещё не должен влиять на результат.
- Во время синхронного пересчёта из [`StatusEffectAppliedEvent`](#создание-и-снятие-статуса) безусловная проверка `Applied` пропустит только что применяемый модификатор.
- В `StatusEffectRemovedEvent` пересчитай состояние `args.Target` по оставшимся действующим источникам. Проверь также снятие до начала действия.

## Пример из SS220

1. [Реагент](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Resources/Prototypes/SS220/Reagents/narcotics.yml#L87) задаёт `!type:MobThresholdsModifier`, `statusEffectId: MobThresholdsModifierAglomorphine`, `duration: 5` и `refresh: false`. Это поля конкретного эффекта. У `ModifyStatusEffect` свои имена полей.
2. [Обработчик эффекта](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/SS220/EntityEffects/Effects/MobThresholdsModifierEntityEffectSystem.cs#L20) при `refresh: false` добавляет время, при `true` задаёт новый срок. [Прототип статуса](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Resources/Prototypes/SS220/Entities/StatusEffects/mobThresholds.yml#L12) задаёт поправку к порогу критического состояния.
3. [Система модификатора](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/SS220/Chemistry/MobThresholdsModifierStatusEffect/MobThresholdsModifierStatusEffectSystem.cs#L24) при применении и снятии статуса вызывает [`RefreshModifiers`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/Mobs/Systems/MobThresholdSystem.cs#L338). Статусы участвуют в пересчёте через `StatusEffectRelayedEvent<RefreshMobThresholdsModifiersEvent>`.

Пример показывает путь события. Для нового кода см. [правила внедрения зависимостей](entity-system-api.md#зависимости).

## Проверка результата

- Проверь [прототип](prototypes.md#проверка-результата), подходящую и неподходящую цель, результат отказа и повторное применение до истечения срока.
- Сравни состояние до применения, во время действия и после истечения или досрочного снятия. Для нескольких источников меняй порядок снятия. Для предсказываемых действий проверь [откат](networking.md#предсказание-и-откат).
- Подбери [проверку по задаче](build-test.md#выбор-проверки-по-задаче). Например, [`MobThresholdModifiersTest`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.IntegrationTests/SS220/Tests/MobThreshold/MobThresholdModifiersTest.cs#L81) проверяет изменение порогов и возврат к базовым значениям после истечения статуса. Тест использует отдельный прототип и не проверяет применение реагента.
