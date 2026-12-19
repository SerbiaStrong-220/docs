<!-- Перевод документа Space Wizards; MPL-2.0. Изменения перевода: SS220. -->

> **Черновой машинный перевод с терминологическими правками; требуется полная редактура.** Статус и область применимости документа upstream сохранены.
> [Зафиксированный оригинал](https://github.com/space-wizards/docs/blob/e2497422b85f3e6f648234dd17439622642818ff/src/en/space-station-14/departments/atmos/guidelines.md) · [Лицензия MPL-2.0](../../../../../LICENSE).

<a id="pr-guidelines"></a>

# Требования к PR
В этом документе изложены рекомендации по отправке изменений в Atmospherics.
Подобно соглашениям по кодированию проекта, но отличающимся от них, у atmoscode есть особые соображения, которые следует учитывать при создании новых функций или написании исправлений ошибок.

```admonish question "Но почему?"
Атмосфера находилась в тяжелом состоянии. Он претерпел несколько рефакторингов, как со стороны первоначального создателя SS14, так и со стороны других сопровождающих, последовавших его примеру.

Были внесены серьезные изменения, которые незаметно нарушили основные функции атмосферы, что негативно повлияло на игру в целом до такой степени, что были приняты плохие дизайнерские решения для противодействия наблюдаемым эффектам.

В последнее время специалисты по обслуживанию (в основном только я, Roomba) предпринимают попытку полностью передокументировать и написать тесты для атмосферы.
Таким образом, эти рекомендации отражают все уроки, которые я усвоил на данный момент в исправлении, поддержании и расширении атмосферы.
```

<a id="general-coding-conventions"></a>

## Общие соглашения по кодированию
<a id="re-assertions"></a>

### Повторные утверждения
Вы должны быть знакомы с проектами Coding Conventions и их основными участниками:
- **Не копируйте код.**
- **Не используйте магические строки/цифры.**
- ** Полностью комментируйте назначение вашего кода, а не просто комментируйте, что он делает.**

<a id="all-members-must-be-documented-regardless-of-access-level"></a>

### Все участники должны быть задокументированы независимо от уровня доступа.
Весь код должен быть документирован, даже члены `private`, даже если они представляют собой простые вспомогательные методы или поля данных.

Это очень помогает специалистам по сопровождению проверять ваш код, а участникам — составить более полную картину того, как функционирует Atmophers.

Как правило, общедоступные методы должны иметь надлежащее краткое описание, документацию по параметрам, предостережения, которые следует учитывать, документацию по возврату метода, если это применимо, а также пример, если это применимо. Распространение этого уровня документации на участников `private` приветствуется.

```csharp
/// <summary>
/// Calculates the dimensionless fraction of gas required to equalize pressure between two gas mixtures.
/// </summary>
/// <param name="gasMixture1">The first gas mixture involved in the pressure equalization.
/// This mixture should be the one you always expect to be the highest pressure.</param>
/// <param name="gasMixture2">The second gas mixture involved in the pressure equalization.</param>
/// <returns>A float (from 0 to 1) representing the dimensionless fraction of gas that needs to be transferred from the
/// mixture of higher pressure to the mixture of lower pressure.</returns>
/// <remarks>
/// <para>
/// This properly takes into account the effect
/// of gas merging from inlet to outlet affecting the temperature
/// (and possibly increasing the pressure) in the outlet.
/// </para>
/// <para>
/// The gas is assumed to expand freely,
/// so the temperature of the gas with the greater pressure is not changing.
/// </para>
/// </remarks>
/// <example>
/// If you want to calculate the moles required to equalize pressure between an inlet and an outlet,
/// multiply the fraction returned by the source moles.
/// </example>
public float FractionToEqualizePressure(GasMixture gasMixture1, GasMixture gasMixture2) {...}
```

<a id="subsystems-should-reside-in-their-own-partial-class"></a>

### Подсистемы должны находиться в своем собственном частичном классе.
Подсистемы относятся к процедурам, которые Atmospherics выполняет во время обновления.
Это большие состояния обработки, такие как `Revalidate`, `TileEqualize`, `ExcitedGroups`, `DeltaPressure` и т. д.

Большая часть логики, относящейся к этим подсистемам, должна находиться в отдельном частичном классе `AtmosphereSystem` в формате `AtmosphereSystem.<Subsystem>.cs`.

Любой импорт `[Dependency]` должен находиться в корневом партиале `AtmosphereSystem`.
Любые `const` или частные поля, которые интенсивно используются или управляют конфигурацией указанной подсистемы, должны находиться в частичном классе подсистемы.
Если эти поля `const` полезны для клиента, они должны принадлежать статическому классу `Atmospherics`.

<a id="avoid-god-methods-when-possible"></a>

### По возможности избегайте божественных методов
Не используйте ужасно длинный (например, 350+ LOC) метод, который выполняет большую часть логики вашей подсистемы.
Разделите свой метод на отдельные этапы обработки, которые вызывает ваш основной метод.

Это может позволить вам превратить ваш вспомогательный метод в универсальные методы, которые можно вызывать в Atmospherics.
Например, если вы получили полезную математическую функцию, которая помогает уравнивать давление между двумя `GasMixture`, сделайте этот общедоступный метод, который системы смогут вызывать в `AtmosphereSystem.API`.

<a id="mathematical-derivations-must-be-properly-documented"></a>

### Математические выводы должны быть надлежащим образом документированы.
Должна быть предоставлена документация для математических выводов любых созданных вами функций.

Документация должна быть встроена в код в виде многострочного комментария и иметь получитаемый формат.
Предпочтительна псевдо-LaTeX-нотация.

Хотя самодокументируемое имя переменной и однострочные комментарии к каждому шагу всегда желательны, предпочтителен общий обзор шагов, которые вы предприняли для достижения своего решения. 

```csharp
public float FractionToEqualizePressure(GasMixture gasMixture1, GasMixture gasMixture2)
{
    /*
    Problem: the gas being merged from the inlet to the outlet could affect the
    temp. of the gas and cause a pressure rise.
    We want the pressure to be equalized, so we have to account for this.

    For clarity, let's assume that gasMixture1 is the inlet and gasMixture2 is the outlet.

    We require mechanical equilibrium, so \( P_1' = P_2' \)

    Before the transfer, we have:
    \( P_1 = \frac{n_1 R T_1}{V_1} \)
    \( P_2 = \frac{n_2 R T_2}{V_2} \)

    After removing fraction \( x \) moles from the inlet, we have:
    \( P_1' = \frac{(1 - x) n_1 R T_1}{V_1} \)
    
    [...]
```

<a id="new-additions-should-have-tests"></a>

### Новые дополнения должны иметь тесты
Будь то новый метод API или новая функция Atmophers, реализация должна иметь тесты, которые должным образом охватывают изменения.
Тесты имеют неоценимое значение для атмосферы, поскольку большая часть ее не проверена, а косвенные изменения раньше существенно нарушали основную механику.

Существует доступный вспомогательный класс тестирования `AtmosTest`, который может помочь вам написать тесты для вашей функции.

<a id="performance-improvements-should-be-demonstrated-by-a-benchmark"></a>

### Улучшение производительности должно быть продемонстрировано с помощью эталонного теста.
Много раз было доказано (моими собственными и другими попытками улучшить производительность), что некоторые изменения производительности практически не влияют.

Это прискорбно, поскольку большинство изменений производительности сделали код более сложным и трудным для чтения, будь то многопоточность, код без ветвей или векторизованный код.

Таким образом, все улучшения производительности должны быть продемонстрированы с помощью эталонных тестов.
Вы обнаружите, что это действительно необходимо для осмысленной итерации для достижения любой цели производительности, которую вы хотите достичь.
Это также очень помогает будущим участникам опробовать свои собственные настройки производительности и сокращает количество гипотетических публикаций об изменениях контента, которые могут снизить производительность.

<a id="do-not-hide-potential-numerical-instability-or-noise"></a>

### Не скрывайте потенциальную числовую нестабильность или шум.
При написании кода для атмосферы не игнорируйте потенциальную числовую нестабильность, поскольку это может скрыть неприятные крайние случаи во время тестирования или во время игры.
Например, при разделении `HeatContainer` на части \\( n \\) убедитесь, что \\( n \\) является `uint`, и используйте вспомогательные функции `ArgumentOutOfRangeException` для выдачи if \\( n = 0 \\):

```csharp
public static HeatContainer[] Divide(this HeatContainer c, uint num)
{
    ArgumentOutOfRangeException.ThrowIfZero(num);

    var fraction = 1f / num;
    [...]
```

Если ваш численный метод имеет естественную числовую нестабильность, которая не должна быть замечена в игровом процессе (например, разнесенная экспонента), обязательно либо зафиксируйте потенциальное значение в известном диапазоне хороших значений, либо вернитесь к более стабильному методу, записывая при этом ошибку для отслеживания.

Неконтролируемая числовая нестабильность приводит к более болезненной отладке по мере распространения проблемы вниз по стеку вызовов.
Это может легко привести к срыву длинных этапов моделирования в Atmospherics.

Если вы делаете предположение в своем коде (например, пропускаете проверку на нулевое значение, поскольку знаете, что ваши данные не равны нулю), обязательно:
- Отладка утверждения (`DebugTools.Assert` или `DebugTools.AssertNotNull`) вашего состояния.
- Продемонстрируйте, что любую логику, которую вы пропускаете, стоит пропустить, используя тест.

<a id="large-features-or-processing-states-should-be-as-configurable-as-possible"></a>

### Большие функции или состояния обработки должны быть максимально настраиваемыми.
При добавлении новой крупной функции убедитесь, что определенное состояние обработки можно отключить с помощью CVAR.

Значения `const`, которые не критичны к производительности или не должны часто изменяться, можно преобразовать в CVAR.

Это позволяет форкам включать, отключать или иным образом настраивать определенные этапы атмосферы по своему вкусу.
Форк не должен отключать всю подсистему, если они хотят ее отключить.

<a id="dont-tack-on-major-features-to-an-existing-processing-state"></a>

### Не добавляйте основные функции к существующему состоянию обработки.
Добавляя новое поведение для состояния обработки, убедитесь, что вы не жестко запрограммировали дополнительные проверки и обработку логики.
Это делает логику негибкой, потому что если кто-то захочет добавить к функции другое поведение, ему, скорее всего, придется добавить еще больше проверок к проверкам, которые вы добавили сами.

Например, возьмем систему `Hotspot`, которая проверяет, разрешено ли плитке инициировать газовое возгорание самой себя:

```csharp
if ((tile.Hotspot.Temperature < Atmospherics.FireMinimumTemperatureToExist) ||
    (tile.Hotspot.Volume <= 1f) ||
    tile.Air == null ||
    tile.Air.GetMoles(Gas.Oxygen) < 0.5f ||
    (tile.Air.GetMoles(Gas.Plasma) < 0.5f &&
    tile.Air.GetMoles(Gas.Tritium) < 0.5f))
{...}
```

Не добавляйте в эту систему дополнительные проверки, чтобы сделать возможным возгорание реагентов, например:

```csharp
if ((tile.Hotspot.Temperature < Atmospherics.FireMinimumTemperatureToExist) ||
    (tile.Hotspot.Volume <= 1f) ||
    tile.Air == null ||
    tile.Air.GetMoles(Gas.Oxygen) < 0.5f ||
    (tile.Air.GetMoles(Gas.Plasma) < 0.5f &&
    tile.Air.GetMoles(Gas.Tritium) < 0.5f)) &&
    tile.SolutionFlammability == 0))
{...}
```

Вместо этого логику `Hotspot` следует переработать так, чтобы как состояния газа, так и состояния реагентов могли вносить вклад в общий показатель воспламеняемости, который увеличивает температуру плитки.
Это позволит будущим участникам просто добавлять больше механик, которые способствуют общей воспламеняемости плитки (например, ковер или деревянная мебель, Диона, стоящая на плитке, и т. д.).

Жесткое кодирование большего количества проверок в подсистему вместо создания собственной индивидуальной подсистемы или внесения общих вкладов также означает, что будет сложнее сделать вашу функцию настраиваемой/отключаемой.

<a id="atmospherics-logic-should-be-mindful-of-its-time-budget"></a>

### Логика атмосферы должна учитывать свой временной бюджет.
Atmospherics распределяет обработку по нескольким тактам, чтобы смягчить удар по времени тика `EntitySystem`.
По этой причине подсистемам приходится учитывать, сколько времени прошло с начала тика, и при необходимости переходить к следующему такту обработки.

Обычно это делается с помощью секундомера моделирования в `AtmosphereSystem._simulationStopwatch`.
Состояния обработки будут проверять этот секундомер каждые несколько секунд и сообщать, если время обработки превысило бюджет для тика:
```csharp
private bool ProcessHotspots(
    Entity<GridAtmosphereComponent, GasTileOverlayComponent, MapGridComponent, TransformComponent> ent)
{
    var atmosphere = ent.Comp1;
    if(!atmosphere.ProcessingPaused)
        QueueRunTiles(atmosphere.CurrentRunTiles, atmosphere.HotspotTiles);

    var number = 0;
    while (atmosphere.CurrentRunTiles.TryDequeue(out var hotspot))
    {
        ProcessHotspot(ent, hotspot);

        if (number++ < LagCheckIterations)
            continue;

        number = 0;
        // Process the rest next time.
        if (_simulationStopwatch.Elapsed.TotalMilliseconds >= AtmosMaxProcessTime)
        {
            return false;
        }
    }

    return true;
}
```

Таким образом, ваша подсистема не должна быть спроектирована так, чтобы ей приходилось выполнять весь этап моделирования за один раз, скорее, она должна иметь возможность приостанавливать и возобновлять обработку в течение многих тактов.
Многие системы достигают этого, обрабатывая то, что необходимо сделать для каждой единицы, и время от времени проверяя секундомер, чтобы узнать, истекло ли время.

Обратите внимание, что это становится более сложным для этапов многопоточной и/или векторизованной обработки — необходимо использовать тестирование производительности, чтобы гарантировать, что отдельные прогоны этапа обработки не превышают значительно максимально допустимое время.

<a id="reuse-memory-whenever-possible---avoid-allocating-on-the-heap-for-simulation"></a>

### По возможности повторно используйте память — избегайте выделения памяти в куче для моделирования.
При написании кода для атмосферы помните о любых выделениях кучи, даже если это что-то вроде перечисления `foreach` или `List<T>`.

Распределение объектов создает ненужную нагрузку на сборщик мусора, особенно если упомянутое распределение объектов находится в коде моделирования, коде, который выполняется для каждого atmostick.
Таким образом, как можно чаще повторно используйте память, например массивы.
Например, `AtmosphereSystem.Monstermos` содержит массивы для тайлов очередей и распределения вычислительного давления:

```csharp
public sealed partial class AtmosphereSystem
{
    [Dependency] private readonly FirelockSystem _firelockSystem = default!;

    private readonly TileAtmosphereComparer _monstermosComparer = new();

    private readonly TileAtmosphere?[] _equalizeTiles = new TileAtmosphere[Atmospherics.MonstermosHardTileLimit];
    private readonly TileAtmosphere[] _equalizeGiverTiles = new TileAtmosphere[Atmospherics.MonstermosTileLimit];
    private readonly TileAtmosphere[] _equalizeTakerTiles = new TileAtmosphere[Atmospherics.MonstermosTileLimit];
    private readonly TileAtmosphere[] _equalizeQueue = new TileAtmosphere[Atmospherics.MonstermosTileLimit];
    private readonly TileAtmosphere[] _depressurizeTiles = new TileAtmosphere[Atmospherics.MonstermosHardTileLimit];
    private readonly TileAtmosphere[] _depressurizeSpaceTiles = new TileAtmosphere[Atmospherics.MonstermosHardTileLimit];
    private readonly TileAtmosphere[] _depressurizeProgressionOrder = new TileAtmosphere[Atmospherics.MonstermosHardTileLimit * 2];
    ... 
}
```

Обратите внимание, что начальные размеры массивов — это все значения `const` в соответствии с ранее упомянутыми соглашениями.

Поскольку вы обычно пишете только для `Content.Server` и `Content.Server`, вы можете воспользоваться преимуществами `stackalloc` и `ArrayPool`.
Обратите внимание, что вы всегда должны быть очень осторожны при использовании `stackalloc`, поскольку желаемый размер массива для ваших данных может привести к переполнению стека.

В контекстах многопоточности (например, `IParallelRobustJob`) предпочтительнее использовать `ArrayPool`, чтобы быстро арендовать массивы для использования.
Обязательно всегда возвращайте их в случае исключения.
