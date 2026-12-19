<!-- Перевод документа Space Wizards; MPL-2.0. Изменения перевода: SS220. -->

> **Черновой машинный перевод с терминологическими правками; требуется полная редактура.** Статус и область применимости документа upstream сохранены.
> [Зафиксированный оригинал](https://github.com/space-wizards/docs/blob/e2497422b85f3e6f648234dd17439622642818ff/src/en/space-station-14/core-tech/chemistry/solution-containers.md) · [Лицензия MPL-2.0](../../../../../LICENSE).

<a id="solution-containers"></a>

# Контейнеры растворов

Чтобы сущность могла хранить растворы, добавьте `SolutionContainerManager`. Например, пустой раствор желудка:
```yaml
  - type: SolutionContainerManager
    solutions:
      stomach:
      	maxVol: 200
```

а вот заполненный раствор напитка: 

```yaml
  - type: SolutionContainerManager
    solutions:
      drink:
        maxVol: 20
        reagents:
        - ReagentId: Cola
          Quantity: 20
```

`type`: Тип компонента. Всегда должно быть `SolutionContainerManager`.
`solutions`: отображение имени раствора в `Solution`, описанный ниже.

У растворов есть несколько полей; все они необязательны.
`maxVol`: Максимальный объем раствора, который он может вместить. Как только сумма количества реагентов достигнет `maxVol`, добавление реагентов будет невозможно. Он полон.
`reagents`: список `Reagent`, который должен храниться по умолчанию. Каждый `Reagent` имеет строку `ReagentId` и `Quantity`, которая представляет собой FixedPoint2 (число с фиксированной точкой и двумя десятичными знаками).

<a id="capabilities-and-specifying-target-solution"></a>

## Возможности и выбор целевого раствора

С появлением `SolutionContainerManager` больше не существует простого сопоставления объекта и списка реагентов в соотношении 1:1. 
Каждый `SolutionContainerManager` может содержать любое количество растворов. Чтобы решить эту проблему, вместо флага Capabilities вводится набор компонентов возможностей. Каждая такая возможность имеет строку `solution`, которая сообщает `SolutionContainerManager`, какой раствор она использует.

Вот их список:
- `DrainableSolutionComponent` для растворов, которые можно легко удалить через любой контейнер с реагентами. Например. слив воды из бака для воды
- `DrawableSolutionComponent` для растворов, которые можно набирать шприцами. Например. люди или флаконы-шприцы с резиновыми крышками.
- `ExaminableSolutionComponent` для растворов, которые можно исследовать при осмотре.
- `FitsInDispenserComponent` указывает, что сущность помещается в дозатор, и сообщает ReagentDispenser/ChemMaster, какой раствор использовать.
- `InjectableSolutionComponent` для растворов, которые можно вводить шприцами. 
- `RefillableSolutionComponent` для растворов, которые можно легко пополнять.

Другие компоненты, такие как `DrinkComponent` или `FoodComponent`, могут иметь специальные предопределённые растворы, на которые они нацелены и которые ожидают увидеть. Например, `DrinkComponent` попытается создать раствор `drink`, если уже нет легкодоступного `DrainableSolutionComponent`.

<a id="example-of-solution"></a>

## Пример раствора
Вот полный пример сущности с несколькими растворами:

```yaml
- type: entity
  id: DrinkColaCan
  name: space cola
  description: A refreshing beverage.
  components:
  - type: Sprite
    sprite: Objects/Consumable/Drinks/cola.rsi
  - type: SolutionContainerManager
    solutions:
      drink:
        reagents:
        - ReagentId: Cola
          Quantity: 20
        maxVol: 20
  - type: Drink    
```