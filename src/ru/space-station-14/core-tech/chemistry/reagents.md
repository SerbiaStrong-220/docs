<!-- Перевод документа Space Wizards; MPL-2.0. Изменения перевода: SS220. -->

> **Черновой машинный перевод с терминологическими правками; требуется полная редактура.** Статус и область применимости документа upstream сохранены.
> [Зафиксированный оригинал](https://github.com/space-wizards/docs/blob/e2497422b85f3e6f648234dd17439622642818ff/src/en/space-station-14/core-tech/chemistry/reagents.md) · [Лицензия MPL-2.0](../../../../../LICENSE).

<a id="reagents"></a>

# Реагенты

Реагенты — это вещества, которые составляют раствор и которые могут вступать в реакцию с созданием новых реагентов.

Их определение состоит из:
`type`: имя компонента. Всегда должно быть `reagent`.
`id`: уникальный идентификатор этого реагента. Используется в реакциях и других местах для идентификации реагентов. Например `Iodine` или `WeldingFuel`. Это `PascalCase`.
`name`: идентификатор с пробелами для отображения во всплывающих подсказках. Например. `iodine` и `welding fuel`.
`parent`: От какого реагента унаследовать свойства. Используется для таких вещей, как BaseDrink.
`desc`: Удобное для человека описание химического вещества.
`color`: Шестнадцатеричный цвет реагента. Используется для смешивания цветов и отображения химикатов в контейнерах.
`spritePath`: спрайт, определяющий значок, используемый для реагента, начиная с `Textures/Objects/Consumable/Drinks`.
`physicalDesc`: общее описание, которое может помочь опознать реагент.
`boilingPoint`: Температура в градусах Цельсия, при которой реагент переходит из жидкости в газ.
`meltingPoint`: Температура в градусах Цельсия, при которой реагент переходит из твердого состояния в жидкость.
`metabolisms`: соответствие MetabolismGroup->List\<ReagentEffect\>; эти эффекты применяются при метаболизме реагента.

<a id="example-of-reagent-definition"></a>

## Пример определения реагента

```yaml
- type: reagent
  id: Lemonade
  name: lemonade
  parent: BaseDrink
  desc: Drink using lemon juice, water, and a sweetener such as cane sugar or honey.
  physicalDesc: tart
  color: "#FFFF00"
  spritePath: lemonadeglass.rsi
  metabolisms:
    Drink:
      effects:
      - !type:SatiateThirst
        factor: 2
```

Для получения дополнительной информации см. [SS14. Содержимое: папка с реагентами ](https://github.com/space-wizards/space-station-14/tree/master/Resources/Prototypes/Reagents) или [SS14. Содержимое: ReagentPrototype.cs](https://github.com/space-wizards/space-station-14/blob/ca50a5f9934a399826306659f298f0098251e4eb/Content.Shared/Chemistry/Reagent/ReagentPrototype.cs).

<a id="reagent-effects--conditions"></a>

## Эффекты и условия реагентов

`ReagentEffect` описаны на C#. Например, `SatiateThirst` и `HealthChange`. Это позволяет вам легко повторно использовать код, имеющий аналогичные эффекты. Многие вещи используют эффекты реагентов — метаболизм, метаболизм растений и реакции реагентных сущностей (эффекты, основанные на прикосновении/инъекции). `ReagentEffect` также имеет поле `prob`, которое представляет собой вероятность того, что эффект будет работать от 0 до 1. Причина, по которой они настолько обобщены, заключается в том, что многие вещи, которым нужны данные, могут их использовать.

`ReagentEffectCondition` прикреплены к каждому эффекту в списке метаболизаторов. По умолчанию условий нет, поэтому эффекты выполняются безусловно. Однако вы можете легко добавить собственное поведение, чтобы определить, когда эффект действительно произойдет. Например, `ReagentThreshold` позволяет очень легко определить поведение при передозировке. Вот метамфетамин:

```yml
  metabolisms:
    Poison:
      effects:
      - !type:HealthChange
        damage:
          types:
            Poison: 2.5
      - !type:HealthChange
        conditions:
        - !type:ReagentThreshold
          min: 10
        damage:
          types:
            Poison: 4 # this is added to the base damage of the meth.
    Narcotic:
      effects:
      - !type:MovespeedModifier
        walkSpeedModifier: 1.3
        sprintSpeedModifier: 1.3
```

Это означает, что эффект HealthChange для передозировки срабатывает только при наличии в организме не менее 10 единиц реагента. В нем есть две разные группы: «Яд» и «Наркотик». Оба они обычно метаболизируются сердцем.