<!-- Перевод документа Space Wizards; MPL-2.0. Изменения перевода: SS220. -->

> **Черновой машинный перевод с терминологическими правками; требуется полная редактура.** Статус и область применимости документа upstream сохранены.
> [Зафиксированный оригинал](https://github.com/space-wizards/docs/blob/e2497422b85f3e6f648234dd17439622642818ff/src/en/space-station-14/core-tech/chemistry/reactions.md) · [Лицензия MPL-2.0](../../../../../LICENSE).

<a id="reactions"></a>

# Реакции

Прототипы реакций определяют рецепты с соотношениями реагентов, необходимых для возникновения химической реакции.  Ниже приведены значения конфигурации yaml реакции:

`type`: Тип прототипа. Всегда должно быть `reaction`.
`id`: уникальный идентификатор, используемый игрой для идентификации реакции. В `PasacalCase`
`reactants`: Список реагентов, необходимых для протекания реакции. Для каждого реагента указано его соотношение и является ли он катализатором. См. пример ниже для получения дополнительной информации.
`products`: список реагентов, созданных в результате реакции. Их добавляют в емкость с раствором, в которой протекает реакция, если есть место.
`effects`: Список эффектов и их свойств. Каждый эффект соответствует классу C#, реализующему IReactionEffect. См. пример ниже для получения дополнительной информации.

```yaml
- type: reaction
  id: PotassiumExplosion
  reactants:
    Water:
      amount: 1
    Potassium:
      amount: 1
  effects: # Reaction effects
    - !type:ExplosionReactionEffect
      # Ranges used when 1 potassium + 1 water react (A unit reaction)
      devastationRange: 0.05
      heavyImpactRange: 0.1
      lightImpactRange: 0.15
      flashRange: 0.2
      scaled: true # Scaled proportionally to amount of potassium and water
      maxScale: 30 # Explosion strength stops scaling at 30 potassium + 30 water

```

Ещё один пример: здесь есть катализатор и продукты реакции, но нет дополнительных эффектов реакции. Обратите внимание, что реагенты являются катализаторами только в том случае, если это прямо указано, и в противном случае они будут израсходованы.

```yaml
- type: reaction
  id: PolytrinicAcid
  reactants:
    SulfuricAcid:
      amount: 1
    Chlorine:
      amount: 1
      catalyst: True # False if not specified
    Potassium:
      amount: 1
  products:
    PolytrinicAcid: 3
```