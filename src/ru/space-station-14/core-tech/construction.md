<!-- Перевод документа Space Wizards; MPL-2.0. Изменения перевода: SS220. -->

> **Черновой машинный перевод с терминологическими правками; требуется полная редактура.** Статус и область применимости документа upstream сохранены.
> [Зафиксированный оригинал](https://github.com/space-wizards/docs/blob/e2497422b85f3e6f648234dd17439622642818ff/src/en/space-station-14/core-tech/construction.md) · [Лицензия MPL-2.0](../../../../LICENSE).

<a id="construction"></a>

# Строительство
- Мощный
- Ориентированный на данные
- Управляемый событиями
- Тьюринг-Полный
- Одобрено PJB[^1]
- На основе теории графов и поиска пути с помощью искусственного интеллекта
- Код написан тем же ботаником, который принес вам атмосферу и ботанику :^)

<a id="todo-index"></a>

## Индекс TODO

- Введение в строительные графики
	- Объясните понятие графов, узлов, ребер и шагов.
- Написание и проектирование строительных графиков
  - Объясните, как на самом деле написать и спроектировать хороший график.
- Список шагов, действий и условий.
- Написание первоначальных конструкций.
  - Объясните ограничения.
- Как добавить пользовательские шаги
- Внутреннее устройство строительной системы
  - Общий обзор того, как строительство работает внутри компании.

<a id="the-construction-graph"></a>

## График строительства

Эта система построения построена на убеждении, что любую сложную конструкцию в игре можно определить как [graph](https://en.wikipedia.org/wiki/Graph_theory) взаимосвязанных состояний или **узлов**. Цель этой системы — облегчить проектирование и создание новых сложных взаимодействий (конструкций) между сущностями, одновременно радикально сокращая объем кода, который необходимо написать для их реализации.

Графы состоят из **узлов** и связей между ними, называемых **ребрами**.

**График построения «Балка»**

```mermaid
flowchart TD;

Start --> Girder
Girder --> Wall
Girder --> rgirder[Reinforced Girder] --> rwall
Wall & rwall[Reinforced Wall] --> Girder
```

---
<a id="nodes"></a>

### Узлы

Узлы представляют текущее состояние объекта.
Сущность, имеющая граф построения, всегда будет находиться в одном из узлов и может перемещаться между ними при определенных обстоятельствах, определяемых ребрами. 

<a id="nodes-and-entity-prototypes"></a>

#### Узлы и прототипы сущностей
Узлы могут указать идентификатор прототипа сущности. Сущность, прибывшая в узел, определяющий прототип, отличный от того, который у нее есть, будет удалена, а вместо этого на ее месте будет создан указанный прототип сущности. Когда это произойдет, каждый контейнер, принадлежащий объекту `ConstructionComponent`, будет передан новому объекту. 

```admonish info
Указанный прототип объекта ДОЛЖЕН иметь `ConstructionComponent` с правильным графом и узлом.
```

<a id="actions"></a>

#### Действия
Вы можете указать действия, которые будут выполняться, когда объект прибудет в узел (независимо от того, прибывает ли он по ребру или создается уже в узле).
Чтобы создать новый, вам нужно просто создать класс C#, реализующий `IGraphAction`.
Действия могут делать что угодно: от создания другого прототипа до удаления самой сущности.

---
<a id="edges"></a>

### Края
Края — это связи или переходы между узлами. Они определяют взаимодействия, необходимые сущности для перехода от определенного узла к другому. 
<a id="completed-actions"></a>

#### Завершенные действия
Вы можете указать действия, которые будут выполняться после завершения ребра, прямо перед тем, как объект достигнет нового узла. Здесь используются те же классы, что и для действий узла, с использованием `IGraphAction`. Вы можете создавать новые, реализуя этот интерфейс в новом классе C#.
<a id="conditions"></a>

#### Условия
Вы также можете указать условия, которые должны быть выполнены, чтобы ребро было доступно. Все это будет проверено перед стартом и во время игры. Вы можете создавать собственные действия, создав новый класс C#, реализующий `IEdgeCondition`.
<a id="steps"></a>

#### Шаги
Шаги — это взаимодействия, необходимые сущности для перехода от одного узла к другому на ребре.
Ребро может указать столько шагов, сколько необходимо.
<a id="tool-step"></a>

##### Шаг инструмента
Этот шаг требует, чтобы вы использовали для объекта инструмент подходящего качества.
<a id="material-step"></a>

##### Материальный шаг
На этом этапе вам необходимо вставить произвольное количество материала в объект.
    Он работает путем *разделения* стопок материалов.
<a id="component-step"></a>

##### Шаг компонента
На этом шаге вам необходимо вставить объект с определенным компонентом.
    Использование этого шага не рекомендуется, но в большинстве случаев вместо него рекомендуется использовать теги.
<a id="tag-step"></a>

##### Шаг тега
На этом этапе вам необходимо вставить объект с определенным тегом.
<a id="multiple-tags-step"></a>

##### Шаг с несколькими тегами
На этом этапе вам необходимо вставить объект с количеством тегов, указанным в `allTags` и `anyTags`. `allTags` действует как вентиль `AND`, а `anyTags` действует как вентиль `OR`. Вы сможете вставлять только объекты, соответствующие обоим требованиям. Вы можете указать только один из двух или указать оба сразу.
<a id="containers"></a>

#### Контейнеры
Любой шаг, который требует от пользователя введения элемента в конструкцию (шаги материала, прототипа и компонента), может сохранить введенный элемент в именованном контейнере на объекте. Когда сущность изменяется из-за достижения узла с другим прототипом сущности, все эти контейнеры *будут перенесены в новую сущность*. Система конструирования позволяет вам использовать этот сохраненный элемент для любых целей, например, для извлечения данных из компонента сохраненного элемента для различных эффектов (см. график построения компьютера) или просто для «сохранения» и последующего возврата того же самого элемента, введенного пользователем. 

---
<a id="the-construction-graph-prototype"></a>

### Построение графа Прототип

Ниже вы найдете пример построения графа, документированный для обучения написанию графиков.
Примеры из реальной жизни можно найти в прототипах графов в коде игры.

```yaml
- type: constructionGraph

  # Identifier for the graph.
  id: ExampleGraph
  
  # Graphs must specify an starting node for pathfinding purposes.
  # All other nodes should be reachable from this one.
  start: start
  
  # And now we actually define the graph!
  graph:
  
    # You define nodes like this.
    - node: start
    
      # The entity prototype specified by this node.
      # This will turn the entity into it, if different.
      entity: MySpecialEntity
    
      # Nodes can have actions that are executed when the node is reached.
      # They are executed in the same order they're defined, from top to bottom.
      actions:
        # You specify actions without parameters like this.
        # The type is the name of the C# class that implements IGraphAction.
        - !type:ExampleActionWithNoParameters {}
        
        # Actions can specify any parameters, as they implement IExposeData.
        - !type:ExampleActionWithParameters
          foo: "bar"
          
        # Below, you'll find all valid actions as of the time of writing.
        
        # This action simply plays a sound from the entity, with pitch variation.
        - !type:PlaySound
          sound: /path/to/my/sound.ogg
          # When sound collection is specified, "sound" is ignored.
          soundCollection: mySoundCollection
          
          # This action displays a popup to the user.
        - !type:PopupUser
          # Whether the popup is shown on the cursor, or on the entity.
          cursor: false
          text: "Hello, person who made me reach this node!"
          
          # Sets the anchor value of the entity.
        - !type:SetAnchor
          value: true
          
          # Snaps the entity to the tile it's standing on.
        - !type:SnapToGrid
          offset: Center # or Edge. See the SnapGridOffset enum.
          
          # Spawns an entity prototype on the location of the entity.
        - !type:SpawnPrototype
          # The entity prototype ID. In this case, a single steel sheet.
          prototype: SteelSheet1
          # Number of times it will be spawned
          amount: 5
          
          # Changes the sprite of the entity.
        - !type:SpriteChange
          # Layer to change. Zero by default.
          layer: 0
          # RSI+State sprite specifier.
          specifier:
            sprite: "My/special/sprite.rsi"
            state: "sample_state"
          # Texture sprite specifier. Duplicated only for teaching purposes.
          specifier: "My/texture/somewhere.png"
          
          # Changes the RSI state of a layer.
        - !type:SpriteStateChange
          # Layer to change. Zero by default.
          layer: 0
          state: "my_state"
          
          # Sets the data of a visualizer to an int.
        - !type:VisualizerDataInt
          # The key (either a regular string or enum) of the data.
          key: "enum.MyVisualizerVisuals.MyVisuals"
          # The actual data to be set.
          data: 1
        
          # Special action that creates a computer from a computer board
          # in a specific container. You probably don't want to use this.
        - !type:BuildComputer
          # The container where the computer board is located. 
          container: "board"
          
          # Deletes the entity! Actions after this one aren't executed.
        - !type:DeleteEntity {}
      
      # And now we define the edges!
      edges:
        # This defines an edge. "otherNode" is the identifier of another node.
        - to: otherNode
          # This also takes actions like above.
          # They will be executed when the edge is completed.
          completed:
            - !type:ExampleActionWithNoParameters {}
            
          # Edges can also specify conditions.
          # All of these must be satisfied for the edge to be available.
          # They are defined in a similar way to the actions above.
          conditions:
            - !type:ExampleConditionWithNoParameters {}
            
            # Below you will find all conditions as of the time of writing.
          
              # Condition for when there has to be an entity with
              # a component on a tile, or no entities with
              # a certain component on the tile.
            - !type:ComponentInTile
              # The component name.
              component: "myComponent"
              # If true, any entity on the tile must have the component.
              # If false, no entity on the tile must have the component.
              hasEntity: true
              
              # Condition for when a container on the entity must be empty.
            - !type:ContainerEmpty
              container: "board"
              
              # Condition for when an entity needs to be anchored or unanchored.
            - !type:EntityAnchored
              # anchored state required for the condition to be satisfied
              anchored: false
              
              # Condition for when the entity's wire panel must be open/closed.
            - !type:WirePanel
              # State of the wire panel for the condition to be satisfied.
              open: true
    
      # And now we define the actual steps of this edge.
      steps:
      
      
        # Material step. Requires you to insert a material.
      - material: Glass # Any from StackType.
        amount: 2
        # If store is specified, it will store the material in a container.
        # If store is not specified, it will simply delete it.
        store: myContainer
        # All steps can have a do_after delay, in seconds.
        doAfter: 2
        # All steps can also have completed actions, just like edges.
        # They're specified in the same way as with node actions.
        # They will be executed when the step is completed (after the doAfter)
        completed:
        - !type:ExampleActionWithNoParameters {}
        
        
        # Tool step. Requires you to use a tool on the entity.
      - tool: Screwing # As specified in the ToolQuality enum.
        doAfter: 0.25
        
        
        # Component step.
      - component: ComputerBoard # This accepts any entities with that component.
        # The container where the item will be stored at.
        # It will be deleted if this is not specified.
        store: board
        # This name will be used in the construction guide.
        name: Computer Board
        # This icon will be used in the construction guide.
        # It uses SpriteSpecifier.
        icon: /Textures/My/Path/To/A/Texture.png
        
        
        # Prototype step. Requires you to insert an entity that comes from a
        # specific prototype. Won't accept anything else.
      - prototype: MyVerySpecificPrototype
        # The container where the item will be stored at.
        # It will be deleted if this is not specified.
        store: aCertainContainer
        # This name will be used in the construction guide.
        name: A Certain Item
        # This icon will be used in the construction guide.
        # It uses SpriteSpecifier.
        icon:
          sprite: My/Path/To/A/Sprite.rsi
          state: MyState
      
      
        # Tag step. Requires you to insert an entity that has a specific tag.
        # Won't accept anything else.
      - tag: MyVerySpecificTag
        # The container where the item will be stored at.
        # It will be deleted if this is not specified.
        store: anotherCertainContainer
        # This name will be used in the construction guide.
        name: Another Certain Item
        # This icon will be used in the construction guide.
        # It uses SpriteSpecifier.
        icon: /Textures/I/Cant/Thing/Of/Anything.png
        
        
        # Multiple tag step. Allows you to require a certain configuration of tags.
        
        # I will now write multiple valid multiple tag step configurations
        # Keep in mind that multiple tag steps can also specify 
        # "store", "name", "icon" and "doAfter" as well! I will omit them here 
        # for extra clarity...
        
        # This will require the entity to have all of the tags below.
      - allTags:
          - MyTagOne
          - MyTagTwo
          
        # This will require the entity to have any of the tags below.
      - anyTags:
          - MyTagOne
          - MyTagTwo
          
        # This will require the entity to have MyTagOne and either
        # MyTagTwo or MyTagThree.
      - allTags:
          - MyTagOne
        anyTags:
          - MyTagTwo
          - MyTagThree
          
        # This will require the entity to have MyTagOne and MyTagFour
        # and either MyTagTwo or MyTagThree.
        # As you can see, you can put these in any order!
      - anyTags:
          - MyTagTwo
          - MyTagThree
        allTags:
          - MyTagOne
          - MyTagFour
    
    # We can keep defining as many nodes as we want... The sky is the limit!
    - node: otherNode
    - node: anotherNode    
```

**TODO**: Перечислите и объясните все действия/условия графика в каком-нибудь списке.

<a id="the-construction-recipe-prototype"></a>

## Прототип строительного рецепта

Чтобы указать рецепты строительства/крафта в меню строительства, вам необходимо написать прототипы строительства.

```yaml
# Girder
- type: construction

  # User-friendly name.
  name: girder
  
  # Recipe identifier.
  id: girder
  
  # Construction graph identifier.
  graph: girder
  
  # The node we start the recipe from. (State of the construction ghost)
  startNode: start
  
  # The node we're trying to arrive. Can be any node in the graph, as long as
  # there's a path to it from the starting node.
  targetNode: girder
  
  # User-friendly category of the recipe.
  category: Structures
  
  # User-friendly description shown on the menu.
  description: A large structural assembly made out of metal.
  
  # Sprite specifier for the recipe. Shown on the menu.
  icon:
    sprite: /Textures/Constructible/Structures/Walls/solid.rsi
    state: wall_girder

  # Whether this is an Structure or an Item.
  # In the case of an structure, a construction ghost will be placed.
  # The user then needs to interact with it to start building it.
  # In the case of an item, the user attempts to craft the item directly from
  # the items in their hands, inventory and surroundings.
  objectType: Structure
  
  # Placement mode.
  placementMode: SnapgridCenter
  
  # Same as edge conditions, but these will be checked before constructing.
  conditions:
    - !type:ExampleConstrutionConditionWithNoParameters {}
    
    # Below you'll find all current construction conditions as of writing this.
    
    # Checks if there's a low wall in the tile. Useful for windows.
    - !type:LowWallInTile {}
    
    # Checks if there are no windows in the tile. Useful for low walls.
    - !type:NoWindowsInTile {}
```

<a id="initial-construction"></a>

#### Начальное строительство
Что происходит, когда вы пытаетесь создать предмет или начинаете строить строительного призрака?
Система построения попытается найти путь от начального узла к целевому узлу.
Этот первый шаг в строительстве особенный. У него есть некоторые ограничения, которых нет у обычных ребер.
Например, не допускаются шаги инструмента и не проверяются краевые условия. По этой причине вам следует спроектировать свой начальный узел так, чтобы он имел четкие и простые края без этих запрещенных элементов. Однако завершенные действия шага и края разрешены. Все они будут выполнены одновременно, когда строительство завершится успешно.

**TODO**: переместите это в объяснение меню строительства.

<a id="construction-conditions"></a>

#### Условия строительства
Условия создания должны быть классами C# в проекте общего содержимого.
Они реализуют `IConstructionCondition`.

**TODO**: перечислите все текущие условия строительства.

<a id="construction-menu"></a>

## Строительное меню

**TODO**: Перенесите сюда объяснение прототипа конструкции.

**TODO**: объясните узел «start» и используйте пример графа стеклянного листа.

<a id="construction-ghosts"></a>

### Строительные призраки

**ЗАДАЧИ**: Правильно объясните первоначальную конструкцию.

<a id="crafting"></a>

### Крафт

**ЗАДАЧИ**: Объясните, как работают графики создания предметов.

[^1]: PJB действительно вонючий.