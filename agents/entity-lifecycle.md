# Жизненный цикл сущностей и компонентов

Для каждого [владельца состояния](ecs-performance.md#владение-состоянием) определи, с какого момента ресурс доступен и когда его нужно освободить при завершении или прерывании операции.

## Инициализация

Различай [стадию сущности](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntityLifeStage.cs#L6) и [стадию конкретного компонента](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/Component.cs#L72). На уже работающей сущности может появиться новый компонент.

[Флаги компонента](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/Component.cs#L72) отличаются от [проверок состояния сущности](#проверка-состояния-сущности).

- `Initialized` становится истинным уже на стадии `Initializing` и остаётся таким при остановке.
- `Running` охватывает стадии от `Starting` до `Stopping` включительно. На стадии `Stopped` он уже ложен.
- `Deleted` становится истинным с начала `Removing`.

| Событие | Для чего его использовать |
|---|---|
| [`ComponentInit`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntityManager.LifeCycle.cs#L36) | Подготовка данных компонента. Проверь, какие зависимости уже инициализированы |
| [`ComponentStartup`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntityManager.LifeCycle.cs#L50) | Начало работы компонента. Если используются другие компоненты, проверь порядок их запуска |
| [`MapInitEvent`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntityManager.Components.cs#L428) | Действия, которые должны выполняться при инициализации сущности на карте |
| [`ComponentShutdown`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntityManager.LifeCycle.cs#L67) | Остановка работы запущенного компонента |
| [`ComponentRemove`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntityManager.LifeCycle.cs#L87) | Очистка, связанная с удалением самого компонента |
| [`EntityTerminatingEvent`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntityManager.cs#L602) | Начало уничтожения сущности. Проверь внешние связи и отложенные операции |

При [добавлении компонента во время раунда](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntityManager.Components.cs#L412) движок учитывает стадию сущности. Если сущность уже прошла инициализацию карты, при обычном добавлении новый компонент также получит `MapInitEvent`.
Проверь повторное добавление после удаления. Не допускай повторной выдачи награды, создания второго контейнера или дублирования подписки.

## Компоненты и контейнеры

- Установи, кто гарантирует наличие нужного компонента или контейнера именно на этапе вызова. Проверь [наследование прототипа](prototypes.md#наследование-и-переопределение), инициализацию и возможное добавление через код.
- Для обязательного контейнера [`GetContainer`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Containers/SharedContainerSystem.cs#L159) требует существующего менеджера и корректного ID. Если отсутствие допустимо, используй [`TryGetContainer`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Containers/SharedContainerSystem.cs#L175) и обработай неудачу.
- Используй [`EnsureContainer`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/Containers/SharedContainerSystem.cs#L129), если операция предусматривает создание контейнера. Если контейнер уже должен быть, проверь данные и инициализацию или явно сообщи об ошибке. Для компонентов см. [выбор между `Resolve`, `TryComp` и `EnsureComp`](entity-system-api.md#получение-компонентов).
- При перемещении предмета различай извлечение из старого контейнера и итоговое размещение. Проверь неудачную вставку, смену владельца и удаление предмета в обработчике события.

## Проверка состояния сущности

Выбирай проверку по требованию операции. См. [методы `EntitySystem`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntitySystem.Proxy.cs#L28).

| Метод | Что он проверяет |
|---|---|
| `Exists(uid)` | Сущность существует, но может быть ещё не готова к действию |
| `Initializing(uid)` | Сущность проходит инициализацию |
| `Initialized(uid)` | Инициализация завершена, уничтожение ещё не началось. Стадия `MapInitialized` при этом не гарантирована |
| `Terminating(uid)` | Уничтожение уже началось |
| `Deleted(uid)` | Сущность удалена или отсутствует. Во время `Terminating` возвращает `false` |
| `TerminatingOrDeleted(uid)` | Уничтожение началось, сущность удалена или отсутствует |
| [`EntityManager.IsQueuedForDeletion(uid)`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntityManager.cs#L720) | Сущность поставлена в очередь удаления |

Не объединяй все проверки автоматически. Например, `Initialized(uid)` уже исключает стадию `Terminating`, но поставленная в очередь сущность ещё может пройти эту проверку.
Если операция не должна выполняться после постановки в очередь, проверь это отдельно. См. [обработку отложенного сворачивания предметов](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Server/SS220/ItemShell/ShellableItemSystem.cs#L190).

## Немедленное и отложенное удаление

- `Del` инициирует удаление сущности немедленно. [`QueueDel`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntityManager.cs#L708) ставит её в очередь. До обработки очереди на неё могут ссылаться другие системы.
- `RemComp` удаляет компонент сразу. [`RemCompDeferred`](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntityManager.Components.cs#L595) откладывает окончательное удаление, но работающий компонент может получить `ComponentShutdown` уже во время вызова. Наличие ссылки на компонент не гарантирует, что он продолжает работать.
- Перед заменой одного способа другим проверь порядок событий, активный перебор, повторное добавление компонента и то, какое состояние увидят вызывающий код и подписчики. Для предсказываемых действий проверь [откат](networking.md#предсказание-и-откат).

## Очистка и смена владельца

1. Определи общую точку завершения для каждого ресурса. Если компонент могут снять с живой сущности, одного `EntityTerminatingEvent` недостаточно. Если ресурс создаётся до запуска компонента, учти, что [для незапущенного компонента `ComponentShutdown` может быть пропущен](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Robust.Shared/GameObjects/EntityManager.LifeCycle.cs#L71).
2. Сними внешние подписки, удали устаревшие связи, записи из очередей и индексов, освободи временные ресурсы. Учитывай [автоматическую отписку системы](entity-system-api.md#события-и-подписки). Пример — [удаление предмета из очереди](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Server/SS220/ItemShell/ShellableItemSystem.cs#L62).
3. При смене владельца проверь старого и нового владельцев. Переноси только данные, которые по механике должны следовать за предметом или персонажем. Обнови [права и получателей состояния](networking.md#получатели-и-приватность-данных).
4. При частичном выполнении отмени только внесённые этой операцией изменения. Повторный вызов очистки не должен дважды списывать ресурсы, возвращать предметы или удалять состояние нового владельца.

## Отложенные действия и DoAfter

В [`DoAfterArgs`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/DoAfter/DoAfterArgs.cs#L15) различай исполнителя (`User`), цель (`Target`) и используемый предмет (`Used`). Получатель направленного события [`EventTarget`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/DoAfter/DoAfterArgs.cs#L78) может отличаться от цели.
При запуске определи, что должно прерывать действие. Сверь параметры DoAfter с [проверками `SharedDoAfterSystem`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/DoAfter/SharedDoAfterSystem.Update.cs#L220). Например, проверка дистанции зависит от `DistanceThreshold`.

[При отмене](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/DoAfter/SharedDoAfterSystem.cs#L393) система тоже пытается [отправить событие](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Shared/DoAfter/SharedDoAfterSystem.cs#L93). Если `EventTarget` не задан или уже удалён, при `Broadcast = true` остаётся только общая рассылка, а при `false` событие не поднимается. Предусмотри [очистку у владельца](#очистка-и-смена-владельца), если ресурс может пережить получателя. Например, удаление цели не должно оставлять предмет заблокированным.

При завершении действия или срабатывании [таймера](entity-system-api.md#время-и-таймеры) проверь изменяемые условия заново.

- Перед применением результата DoAfter учти `Cancelled` и, если действие могут обработать несколько подписчиков, `Handled`. Выполни необходимую очистку и при отмене.
- Проверь актуальность пользователя, цели, предмета, их компонентов и связей. Убедись, что завершение относится к текущей операции. После удаления и повторного добавления компонента получи актуальный экземпляр и проверь, можно ли продолжить прежнюю операцию.
- На сервере перепроверь [права и условия действия](networking.md#проверка-клиентских-запросов), которые могли измениться за время ожидания. Учитывай, что часть проверок уже выполняет DoAfter.
- Защити результат от повторного применения. Например, [при установке камеры](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Server/SS220/Detective/Camera/DetectiveCameraAttachSystem.cs#L68) обработчик проверяет отмену, предыдущую обработку и наличие установленной камеры до изменения состояния.

## Повторное применение эффектов

Для временного состояния проверь [длительность и повторное применение](effects.md#длительность-и-повторное-применение), а при снятии — [вклад каждого источника](effects.md#несколько-источников).

## Проверка жизненного цикла

Выбери применимые сценарии для [проверки](build-test.md#выбор-проверки-по-задаче). Сравни начальное и конечное состояние сущности, владельца и связанных систем. Примеры проверок отмены и повторного действия см. в [DoAfterCancellationTests](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.IntegrationTests/Tests/DoAfter/DoAfterCancellationTests.cs#L13).

- Создание из прототипа, добавление во время раунда, снятие и повторное добавление компонента.
- Успешное действие, отмена, повторный вызов и отказ после частичного выполнения.
- Передача предмета, удаление цели или пользователя во время ожидания, отключение игрока и завершение раунда.
