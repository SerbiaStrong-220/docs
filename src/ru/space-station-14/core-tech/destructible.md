<!-- Перевод документа Space Wizards; MPL-2.0. Изменения перевода: SS220. -->

> **Черновой машинный перевод с терминологическими правками; требуется полная редактура.** Статус и область применимости документа upstream сохранены.
> [Зафиксированный оригинал](https://github.com/space-wizards/docs/blob/e2497422b85f3e6f648234dd17439622642818ff/src/en/space-station-14/core-tech/destructible.md) · [Лицензия MPL-2.0](../../../../LICENSE).

<a id="destructible"></a>

# Разрушаемые объекты

<a id="how-to-make-an-entity-destructible"></a>

## Как сделать объект разрушаемым
Сделать объект разрушаемым можно путем добавления к нему компонентов Damageable и Destructible в YAML.
Компонент Destructible отвечает за определение списка имеющихся у него пороговых значений, каждый из которых имеет триггер (когда он активируется) и список поведений (что происходит, когда он активируется).

```yaml=
- type: entity
  id: Wall
  name: wall
  description: Keeps the air in and the greytide out.
  components:
  - type: Damageable
    resistances: metallicResistances
  - type: Destructible
    thresholds: # List of thresholds that this entity can reach
    # First and only threshold, defining a trigger and a list of behaviors
    - trigger: # This threshold's trigger
        !type:DamageTrigger # Triggers at a total amount of damage...
        damage: 300 # ... equal to or above 300
      behaviors: # This threshold's behaviors
      - !type:SpawnEntitiesBehavior # First behavior, spawns entities
        spawn:
          Girder: # Spawn girders...
            min: 1 # ... from a minimum of 1...
            max: 1 # ... up to a maximum of 1
      - !type:DoActsBehavior # Second behavior, activates a list of acts
        acts: ["Destruction"] # In this case the Destruction act
```

<a id="how-to-add-a-new-destructible-trigger"></a>

## Как добавить новый разрушаемый триггер
Все триггеры реализуют интерфейс `IThresholdTrigger`.
Новые можно определить так:

```csharp=
[DataDefinition]
public partial class DamageTrigger : IThresholdTrigger
{
    /// <summary>
    ///     The amount of damage at which this threshold will trigger.
    /// </summary>
    [DataField]
    public int Damage { get; set; }

    public bool Reached(IDamageableComponent damageable, DestructibleSystem system)
    {
        return damageable.TotalDamage >= Damage;
    }
}
```

<a id="how-to-add-a-new-destructible-behavior"></a>

## Как добавить новое разрушаемое поведение
Все варианты поведения реализуют интерфейс `IThresholdBehavior`.
Новые можно определить так:

```csharp=
[DataDefinition]
public partial class PlaySoundBehavior : IThresholdBehavior
{
    /// <summary>
    ///     Sound played upon destruction.
    /// </summary>
    [DataField]
    public string Sound { get; set; } = string.Empty;

    public void Execute(IEntity owner, DestructibleSystem system)
    {
        if (string.IsNullOrEmpty(Sound))
        {
            return;
        }

        var pos = owner.Transform.Coordinates;
        SoundSystem.Play(Filter.Pvs(pos), Sound, pos, AudioHelpers.WithVariation(0.125f));
    }
}
```