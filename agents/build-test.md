# Сборка, запуск и тестирование

Начни с [выбора проверки по задаче](#выбор-проверки-по-задаче). Игровые команды выполняй из корня игры, проверку репозитория `docs` — из его корня. Перед полной сборкой, полным прогоном тестов, запуском линтера, сервера или клиента сверься с [разрешениями](../AGENTS.md#разрешения).

## Требования и первичная настройка

Для [локальной сборки SS220](https://serbiastrong-220.github.io/ss220-docs/localhost/) нужны Git, Python 3.7+ и .NET 10 SDK x64. В Windows используй Python с [python.org](https://www.python.org/downloads/). Оставь место под исходники, кэш NuGet и результаты сборки. Одна сборка может занимать больше 4 ГБ.

Проверь версию командой `dotnet --version`. [global.json](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/global.json#L3) задаёт `10.0.100` и [`rollForward: latestFeature`](https://learn.microsoft.com/en-us/dotnet/core/tools/global-json), поэтому подходит и более новый SDK в пределах 10.0.

В существующей копии игры начни с `git submodule status --recursive`. Префикс `-` означает, что сабмодуль не инициализирован, `+` указывает на другой коммит. Перед обновлением проверь локальные изменения, ветку и [разрешения](../AGENTS.md#разрешения). Следующие команды инициализации используют зафиксированные в игре коммиты. Не добавляй `--remote`.

- Если отсутствует `docs/AGENTS.md`, следуй [корневой инструкции игры](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/AGENTS.md#L9) и выполни `git submodule update --init -- docs`.
- Если нужен только движок с его зависимостями, используй `git submodule update --init --recursive -- RobustToolbox`.
- Для [новой копии игры](https://github.com/SerbiaStrong-220/space-station-14) предусмотрен `RUN_THIS.py`. Запускай его из корня игры командой `py -3 .\RUN_THIS.py` в Windows или командой `python3 RUN_THIS.py` в Linux.

**Перед запуском проверь Git-хуки.** [Скрипт настройки](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/BuildChecker/git_helper.py#L66) устанавливает Git-хуки и обновляет сабмодули. При установке или смене версии хуков он удаляет файлы из каталога хуков. Узнай его путь командой `git rev-parse --git-path hooks`. Не запускай `RUN_THIS.py` повторно без необходимости. Если есть пользовательские хуки, сохрани их и [согласуй замену](../AGENTS.md#разрешения) до запуска.

Проверь вывод и повтори `git submodule status --recursive` после инициализации. [RUN_THIS.py](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/RUN_THIS.py#L13) не передаёт код завершения дочернего процесса. Прямая команда `git submodule update` не устанавливает хуки.

## Конфигурации сборки

[Решение](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/SpaceStation14.slnx#L2) поддерживает четыре [конфигурации движка](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/MSBuild/Robust.Configurations.props#L11).

| Конфигурация | `DEBUG` | Оптимизация | `TOOLS` | Когда использовать |
|---|---|---|---|---|
| `Debug` | Да | Нет | Да | Локальная отладка, по умолчанию для `dotnet build` |
| `DebugOpt` | Да | Да | Да | Воспроизведение сборки и тестов основного CI |
| `Tools` | Нет | Да | Да | Работа с инструментами и маппинг |
| `Release` | Нет | Да | Нет | Проверка оптимизированной сборки и предупреждений |

Ассерты с условием `DEBUG` проверяют код при выполнении. Одна компиляция их не запускает. Условия раунда зависят и от настроек сервера. При `TOOLS` и включённом `config.preset_development` [сервер загружает](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Server/Entry/EntryPoint.cs#L282) [development.toml](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Resources/ConfigPresets/Build/development.toml#L1), который по умолчанию задаёт карту `Dev` и отключает события.

## Выбор проекта для сборки

| Что изменено | С чего начать |
|---|---|
| Сервер | `dotnet build Content.Server -c Release` |
| Клиент, интерфейс | `dotnet build Content.Client -c Release` |
| Общий код | `dotnet build Content.Shared -c Release`, затем проверь затронутые проекты клиента и сервера |
| Сетевой контракт | Собери обе стороны и проверь [сетевое поведение](networking.md#проверка-сетевого-поведения) |

Для [полной сборки](../AGENTS.md#разрешения) используй `dotnet build SpaceStation14.slnx -c Release`. При сборке сервера клиентский проект не проверяется. Компиляция клиентского кода не гарантирует, что он пройдёт проверку песочницы при загрузке.

## Восстановление зависимостей и повторная сборка

- `dotnet build` и `dotnet test` по умолчанию восстанавливают зависимости. Используй `--no-restore` при актуальных результатах восстановления. После смены ветки, SDK или зависимостей проекта проверь их актуальность или выполни обычную сборку.
- Используй [`dotnet test --no-build`](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-test-vstest) только после успешной сборки самого тестового проекта и его зависимостей с текущими изменениями в нужной конфигурации. Этот флаг также включает `--no-restore`.
- Разные конфигурации могут записывать файлы в один каталог, например [`bin/Content.Server/`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Server/Content.Server.csproj#L4) или [`bin/Content.Tests/`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Tests/Content.Tests.csproj#L4). Проверь, какая сборка была последней. При сомнениях пересобери проект.

## Запуск

- [runserver.bat](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/runserver.bat#L3) запускает готовый `bin/Content.Server/Content.Server.exe` без сборки.
- [runclient.bat](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/runclient.bat#L2), [runserver.sh](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/runserver.sh#L2) и [runclient.sh](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/runclient.sh#L2) вызывают `dotnet run` без указания конфигурации и могут пересобрать проект в `Debug` даже после `Release`.
- `runserver-Tools.*` и `runclient-Tools.*` выбирают `Tools`. Для явного выбора другой конфигурации укажи её в команде, например `dotnet run --project Content.Server -c Release`.
- Конфиг сервера по умолчанию — `bin/Content.Server/server_config.toml`. Учитывай переопределение пути через `--config-file`.

## Тесты и проверки

### Выбор проверки по задаче

- При изменении логики найди и запусти существующую проверку затронутого поведения в `Content.Tests` или `Content.IntegrationTests`. Для сценариев с игровым миром проверь применимые пути [жизненного цикла](entity-lifecycle.md#проверка-жизненного-цикла), включая отмену и повторное действие.
- Для [игровых YAML-прототипов](prototypes.md#проверка-результата) команда линтера — `dotnet run --project Content.YAMLLinter`. Порядок предложения и запуска определён в [разрешениях](../AGENTS.md#разрешения). Для других YAML-файлов подбери проверку их формата.
- Для [Fluent](localization.md#проверка-результата) проверь ключи, аргументы и итоговые сообщения. Сборка C# не подтверждает корректность локализации и прототипов.
- Для новых и изменённых спрайтов, аудио и отдельных текстур сверь [атрибуцию](assets.md) и выполни [проверки ресурсов](#проверка-ресурсов).
- Для документации проверь структуру, ссылки и форматирование. В репозитории `docs` выполни [локальную проверку](../README.md#локальная-проверка) командой `node scripts/check-docs.mjs`. Отдельно сверь ссылки и якоря в `AGENTS.md` и `agents/`, включая обратные ссылки после переименования файлов и разделов.
- Если подходящего теста нет, проверь, [требуется ли постоянный тест](#какие-тесты-оставлять-в-репозитории). Если он необязателен, воспроизведи сценарий временной проверкой или опиши шаги ручной проверки, ожидаемый результат и что осталось непроверенным.

### Что подтверждают проверки

| Проверка | Что подтверждает и где нужна дополнительная проверка |
|---|---|
| [`ComponentStateNullTest`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Tests/Shared/Gamestates/ComponentStateNullTest.cs#L15) | Создаёт компоненты без внедрения зависимостей. Не запускает их жизненный цикл |
| [`DoAfterServerTest.TestSerializable`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.IntegrationTests/Tests/DoAfter/DoAfterServerTest.cs#L37) | Ищет атрибуты `Serializable` и `NetSerializable` у конкретных наследников `DoAfterEvent`, кроме тестового типа. Сериализацию не выполняет |
| [`PrototypeTests`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.IntegrationTests/Tests/PrototypeTests/PrototypeTests.cs#L19) | Проверяет сериализацию прототипов на сервере и клиенте. Проверяй игровое поведение отдельно |
| [`EntityPrototypeComponentsTest`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.IntegrationTests/Tests/GameObjects/Components/EntityPrototypeComponentsTest.cs#L76) | Выявляет неизвестные компоненты сущностей и компоненты, игнорируемые обеими сторонами. Допустимо игнорирование одной стороной. [Клиент](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Client/Entry/EntryPoint.cs#L117) игнорирует незарегистрированные компоненты |
| [`Content.YAMLLinter`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.YAMLLinter/Program.cs#L90) | Проверяет `/Prototypes` и `/EnginePrototypes` на клиенте и сервере, а также статические поля. При ошибке в родителе [путь в диагностике может быть неверным](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.YAMLLinter/Program.cs#L45). Проследи наследование |
| [`EntityPrototypeLocalizationTest`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.IntegrationTests/Tests/Localization/EntityPrototypeLocalizationTest.cs#L33) | Ищет совпадения `name` и `description` с существующими ключами локализации. Опечатку в ключе может пропустить |
| [`LocalizedDatasetPrototypeTest`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.IntegrationTests/Tests/Localization/LocalizedDatasetPrototypeTest.cs#L13) | Проверяет наличие заявленных ключей набора и отсутствие следующего по номеру. Формулировки и грамматику проверь отдельно |
| [`check-docs.mjs`](../scripts/check-docs.mjs) | Проверяет корпус переводов, ресурсы и локальные ссылки из `AGENTS.md`. Не обходит `agents/` и не проверяет якоря в файлах инструкций |

### Фильтрация тестов

Первая команда ниже выбирает один метод, вторая — группу тестов по части полного имени класса.

```powershell
dotnet test Content.Tests --filter "FullyQualifiedName=Content.Tests.Shared.Gamestates.ComponentStateNullTest.HandleComponentState_NullStates_NotThrow"
dotnet test Content.IntegrationTests --filter "FullyQualifiedName~DoAfterServerTest"
```

- В [фильтре](https://learn.microsoft.com/en-us/dotnet/core/testing/selective-unit-tests) `=` задаёт точное совпадение, `~` ищет подстроку. Для уточнения имён используй `dotnet test Content.Tests --list-tests` или аналогичную команду для `Content.IntegrationTests`.
- Убедись, что выбраны нужные тесты. Сверь общее число тестов с количеством пройденных, проваленных и пропущенных. **Если совпадений нет, проверка не состоялась**, даже при коде завершения `0`. В этом случае уточни фильтр и повтори запуск.
- Фильтр ограничивает набор тестов. При этом могут собираться зависимости, включая [клиент и сервер](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Tests/Content.Tests.csproj#L19).
- Для полного прогона соответствующего проекта используй `dotnet test Content.Tests` или `dotnet test Content.IntegrationTests` без фильтра с учётом [разрешений](../AGENTS.md#разрешения). Полный интеграционный прогон может занять много времени.

### Проверка ресурсов

Для [валидации RSI](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Schemas/validate_rsis.py#L36) нужны [Python 3.10+](https://docs.python.org/3/library/glob.html#glob.iglob) для параметра `root_dir`, `Pillow` и `jsonschema`. При нехватке пакетов сверься с [разрешениями](../AGENTS.md#разрешения). Из корня игры укажи родительскую папку изменённых RSI. Скрипт ищет вложенные каталоги `*.rsi`, поэтому при передаче самой папки `*.rsi` он может ничего не проверить.

```powershell
py -3 Schemas/validate_rsis.py Resources/Textures/SS220/Clothing/Head/Hats
```

В Linux используй `python3` вместо `py -3`. Скрипт [загружает схему SS220](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Schemas/validate_rsis.py#L149) из `Schemas/rsi.json`, сверяет PNG с состояниями, размеры листов и длительность анимаций. [Проверка вместимости](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Schemas/validate_rsis.py#L125) выявляет нехватку места для заявленных кадров. Лишние ячейки листа допускаются. Отдельно проверь [состояния и кадры](assets.md#состояния-направления-и-кадры) и [отображение экипировки](assets.md#экипировка-и-предметы-в-руках).

Для [RGA](assets.md#звуки-и-отдельные-текстуры) сверь `attributions.yml` со [схемой](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Schemas/rga.yml#L3) и [валидаторами](https://github.com/space-wizards/RobustToolbox/blob/95e34f3780adc2718f853bac02200261787b87ab/Schemas/rga_validators.py#L4). Проверь соответствие записей файлам в каталоге.

### Проверки в CI

- [Build & Test Debug](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/.github/workflows/build-test-debug.yml#L44) собирает решение в `DebugOpt` после `dotnet restore` и запускает оба тестовых проекта с `--no-build` в той же конфигурации. Для интеграционных тестов задано `NUnit.MapWarningTo=Failed`. При воспроизведении сбоя сверь параметры конкретного задания.
- [YAML Linter](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/.github/workflows/yaml-linter.yml#L7) использует сборку `Release`. Для PR проверка предусмотрена при открытии, повторном открытии, обновлении и переводе из черновика в готовый PR. Задание пропускается для черновиков и событий от `IanComradeBot`.
- [Validate RSIs](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/.github/workflows/validate-rsis.yml#L21) вызывает валидатор для `Resources/`. [RSI Diff](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/.github/workflows/rsi-diff.yml#L25) показывает изменения PNG. [Validate RGAs](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/.github/workflows/validate-rgas.yml#L20) проверяет схему файлов атрибуции. Для [карт](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/.github/workflows/validate_mapfiles.yml#L24) есть отдельная проверка формата.

### Какие тесты оставлять в репозитории

Для новой базисной системы или нового общего контракта обязательны постоянные тесты. Временная или ручная проверка не заменяет их.

Сначала проверь существующее покрытие общего контракта. Для недостающих сценариев расширь подходящий тест. Если такого теста нет, добавь новый. Проверяй общую механику на всех подходящих типах данных.

Запуск через `--filter` сам по себе не требует нового теста. Перед добавлением узкого постоянного теста сверься с [разрешениями](../AGENTS.md#разрешения). Не подменяй проверку поведения поиском строк в исходниках и не копируй в тест проверяемый алгоритм.

При [удалении временных проверок](../AGENTS.md#разрешения) сохрани существующие тесты, чужие изменения и проверки, которые разработчик попросил оставить.

## Диагностика ошибок

1. Проверь код завершения и итог команды. Найди первую содержательную ошибку, отдели сбой окружения или восстановления пакетов от ошибки компиляции и падения теста.
2. Разбери предупреждения. В [`Release`](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/MSBuild/Content.props#L13) предупреждения компилятора считаются ошибками с указанными исключениями. Например, в [серверном проекте](https://github.com/SerbiaStrong-220/space-station-14/blob/3b19e6a5982fb1516c04a584e84b79ca87b4f1cb/Content.Server/Content.Server.csproj#L8) `RA0032` и `nullable` повышены до ошибок и в `Debug`. Исправь предупреждения, вызванные правкой. Не отключай анализаторы и не меняй посторонний код ради чистого вывода.
3. Если для продолжения [нужно уточнение](../AGENTS.md#когда-требуется-уточнение), приведи исходную ошибку, условия запуска и результаты уже выполненных проверок.

## Отчёт о проверке

Укажи выполненные команды, проекты, конфигурации и результаты. Для тестов сообщи, сколько пройдено, провалено и пропущено. Отдельно отметь непроверенные сценарии и причины, по которым проверку не удалось выполнить.
