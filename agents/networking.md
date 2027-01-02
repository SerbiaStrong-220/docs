# Сетевое взаимодействие

## Ответственность клиента и сервера

Перед изменением определи, кто принимает решение, где хранится состояние и какие клиенты должны его получить. Проследи путь от ввода до серверной проверки, применения результата и отображения на клиенте.

| Проект | Ответственность |
|---|---|
| `Content.Server` | Окончательная проверка и применение игровых действий, хранение серверных данных и выбор получателей |
| `Content.Shared` | Общие типы, компоненты, сетевые контракты и логика, которая должна выполняться на обеих сторонах |
| `Content.Client` | Ввод, отображение, локальные эффекты и клиентская часть предсказания |

Размещение кода в `Content.Shared` само по себе не передаёт состояние по сети. Для каждой операции проверь, где её действительно вызывают.
Определи [владельца состояния](ecs-performance.md#владение-состоянием) и передавай клиенту только необходимые данные.

## Синхронизация компонентов

- У сетевого компонента проверь наличие `[NetworkedComponent]` и значение `NetSyncEnabled` у экземпляра. Выбери способ формирования и применения состояния.
- При [автоматической генерации](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Analyzers/ComponentNetworkGeneratorAuxiliary.cs#L42) используй `[AutoGenerateComponentState]` на компоненте и `[AutoNetworkedField]` для передаваемых полей. `[DataField]` и [доступ через VV](entity-system-api.md#datafield-и-viewvariables) сами по себе не включают репликацию.
- При ручной синхронизации проверь обе стороны — формирование данных в обработчике `ComponentGetState` и их применение в `ComponentHandleState`. См. [события сетевого состояния](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameStates/ComponentStateEvents.cs#L10).
- Обновляй локальные данные, вычисляемые из сетевых полей, и при получении состояния с сервера. Для этого при автоматической генерации можно включить `raiseAfterAutoHandleState: true` и обработать [`AfterAutoHandleStateEvent`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Analyzers/ComponentNetworkGeneratorAuxiliary.cs#L44).

## Dirty и частичные обновления

Различай [полное состояние сущности](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Server/GameStates/PvsSystem.GetStates.cs#L97) и обновления относительно уже известных клиенту данных. Проверь, что клиент получает всё необходимое при первом подключении и после переподключения.

После изменения передаваемых данных проверь, кто уведомляет движок об изменении. Учитывай изменение содержимого коллекции без замены ссылки и все пути досрочного выхода.

| Случай | Что делать |
|---|---|
| Компонент передаёт состояние целиком | Вызови [`Dirty`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntitySystem.Proxy.cs#L151) для изменённого компонента, если это ещё не сделал его API |
| Включены обновления отдельных полей | Используй [`DirtyField` или `DirtyFields`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntityManager.ComponentDeltas.cs#L26) для всех изменённых сетевых полей. Имена указывай через `nameof` |
| Изменились только локальные данные | Проверь, изменилось ли передаваемое состояние. Если оно осталось прежним, дополнительный вызов `Dirty` не нужен |

Для генерации частичных обновлений нужен `[AutoGenerateComponentState(fieldDeltas: true)]`. Оцени, насколько часто поля меняются независимо. Если для набора изменённых полей нет подходящего частичного обновления, [сгенерированный код](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared.CompNetworkGenerator/ComponentNetworkGenerator.cs#L529) передаст полное состояние компонента.
Например, [`ExperienceComponent`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/SS220/Experience/Components/ExperienceComponent.cs#L26) поддерживает такие обновления. При добавлении знания [`TryAddKnowledge` отмечает оба изменённых набора](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/SS220/Experience/Systems/Experience/ExperienceSystem.Knowledge.API.cs#L30).
Вызов `Dirty` сам по себе не выбирает получателей и не делает локальное поле сетевым.

## Предсказание и откат

Клиент может применить действие до ответа сервера. После получения серверного состояния он может откатить локальные изменения и повторно выполнить уже обработанные тики.

- Для предсказываемой логики проверь, доступны ли обеим сторонам нужные компоненты, время и исходные данные. Учитывай различия порядка обхода, случайных значений и текущего состояния.
- Проверь, откуда восстанавливаются изменённые данные. Кэш, очередь в системе и состояние интерфейса могут пережить откат. Исключи повторную выдачу предмета, списание ресурса или применение эффекта.
- [`IGameTiming.IsFirstTimePredicted`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Timing/IGameTiming.cs#L179) уместен для одноразовых визуальных и звуковых эффектов, если вызываемый API ещё не обрабатывает повторы. Не пропускай пересчёт игрового состояния при повторной симуляции.
- Для предсказываемого удаления проверь [`PredictedDel` и `PredictedQueueDel`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntitySystem.Proxy.cs#L835), порядок [удаления и очистки](entity-lifecycle.md#немедленное-и-отложенное-удаление) и восстановление при отказе сервера.

Подробнее см. [руководство SS14 по предсказанию](https://docs.spacestation14.com/en/ss14-by-example/prediction-guide.html).

## Сетевые события

Для разового запроса или уведомления рассмотри [сетевое событие](entity-system-api.md#события-и-подписки). Для длительного состояния определи, как его получит клиент, пропустивший событие или подключившийся позже.
Проверь направление отправки, сериализуемость сообщения и полей, подписчиков и получателей.

### Ссылки на сущности

| Где используется ссылка | Что передавать |
|---|---|
| Локальная логика | `EntityUid`, при допустимом отсутствии сущности — `EntityUid?` |
| Собственное сообщение между клиентом и сервером | `NetEntity`. Используй [методы преобразования движка](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntitySystem.Proxy.cs#L1258) и обработай неудачу `TryGetEntity`, если сущность может отсутствовать |
| Поле компонента с `[AutoNetworkedField]` | Для `EntityUid` и `EntityUid?` [генератор](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared.CompNetworkGenerator/ComponentNetworkGenerator.cs#L211) сам использует сетевой ID и восстанавливает локальную ссылку через `EnsureEntity`. Для составных типов проверь поддержку конкретного типа |
| Ссылка на прототип сущности | [`EntProtoId`](prototypes.md#типизированные-идентификаторы-в-c). Он обозначает прототип, по которому можно создать разные экземпляры |

Успешное преобразование ID не подтверждает [право отправителя на действие](#проверка-клиентских-запросов).

## Проверка клиентских запросов

1. Определи отправителя по серверной сессии и актуальной управляемой сущности. Проверь право выполнить действие с указанной целью.
2. Установи, какие проверки уже выполнили движок и вызывающая система. Проверь оставшиеся условия механики — например, доступ, расстояние, владение предметом, допустимые параметры, ресурсы и перезарядку.
3. Выполни проверки до необратимых изменений. Если между запросом и результатом есть [ожидание](entity-lifecycle.md#отложенные-действия-и-doafter), перепроверь условия, которые могли измениться.
4. Проверь повторный запрос, устаревшие данные и частичный отказ. Сервер должен сохранять согласованное состояние и сообщать клиенту результат в предусмотренной механикой форме.

## BUI и серверная валидация

Для `BoundUserInterface` движок [определяет отправителя по сессии](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/Systems/SharedUserInterfaceSystem.cs#L64) и [проверяет входящее сообщение](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/Systems/SharedUserInterfaceSystem.cs#L93).
Он проверяет ключ интерфейса. Для всех сообщений, кроме открытия, он также проверяет подписку пользователя. Проверка через `BoundUserInterfaceMessageAttempt` зависит от `RequireInputValidation` и не применяется к закрытию.

Проверяй на сервере условия конкретной команды независимо от видимости кнопки. Например, при покупке сервер определяет доступный товар, его цену, допустимое количество, остаток и возможность оплаты по текущим данным.
Учти изменение состояния между показом окна и нажатием кнопки. При отказе проверь, что интерфейс может вернуться к актуальному состоянию.

## Получатели и приватность данных

Проследи передачу данных отдельно для состояния компонентов, сообщений, BUI и рассылок. Проверь, кому данные фактически отправляются, включая наблюдателей и других игроков поблизости.

- Область видимости сущности (PVS) ограничивает распространение состояния. Для приватных данных дополнительно проверь [отбор получателей состояния компонента](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Server/GameStates/PvsSystem.GetStates.cs#L49).
- [`SendOnlyToOwner`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/IComponent.cs#L34) связывает получение состояния с сущностью, которой управляет игрок. Если компонент находится на предмете в рюкзаке, управляемой сущностью обычно остаётся персонаж. Само владение предметом не делает игрока получателем по этому правилу.
- Для `SessionSpecific` проверь обработку [`ComponentGetStateAttemptEvent`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameStates/ComponentStateEvents.cs#L57) и результат для каждой категории получателей. Ограничения компонента не распространяются автоматически на отдельные сетевые сообщения.
- При смене владельца, закрытии интерфейса или потере доступа проверь прекращение обновлений и очистку локально сохранённых данных. Уже переданные сведения могли быть прочитаны клиентом.
- Для приватных данных отдельно проверь [запись серверного повтора](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Server/GameStates/PvsSystem.Session.cs#L38). У неё может не быть сессии игрока. В [`GetEntityState`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Server/GameStates/PvsSystem.GetStates.cs#L49) проверки `SendOnlyToOwner` и `SessionSpecific` действуют при `player != null`. Проследи, какое состояние формирует конкретный компонент без сессии.

## Проверка сетевого поведения

Выбери применимые сценарии. Сравни итог на сервере, у отправителя и у другого клиента.

- Успешный запрос, отказ, повторное действие и потеря доступа во время ожидания.
- Первый вход, изменение состояния, выход из области видимости и возвращение, переподключение.
- Предсказанное действие с подтверждением и с коррекцией сервера. Проверь состояние, интерфейс, сообщения и эффекты после повторной симуляции.
- Смена управляемой сущности или владельца предмета. Сверь получателей до и после изменения.

Для [узких проверок](build-test.md#фильтрация-тестов) см. [SimplePredictReconcileTest](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.IntegrationTests/Tests/Networking/SimplePredictReconcileTest.cs#L31) и [ReconnectTest](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.IntegrationTests/Tests/Networking/ReconnectTest.cs#L8).
Дополнительно см. [основы сетевого взаимодействия SS220](https://serbiastrong-220.github.io/ss220-docs/development/basic-networking/) и [частичные обновления в SS14](https://docs.spacestation14.com/en/general-development/codebase-info/conventions.html#field-deltas).
