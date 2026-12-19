<!-- Перевод документа Space Wizards; MPL-2.0. Изменения перевода: SS220. -->

> **Черновой машинный перевод с терминологическими правками; требуется полная редактура.** Статус и область применимости документа upstream сохранены.
> [Зафиксированный оригинал](https://github.com/space-wizards/docs/blob/e2497422b85f3e6f648234dd17439622642818ff/src/en/space-station-14/core-tech/device-network.md) · [Лицензия MPL-2.0](../../../../LICENSE).

<a id="device-network"></a>

# Сеть устройств

Сеть устройств позволяет машинам и устройствам взаимодействовать друг с другом, соблюдая при этом такие ограничения, как дальность действия или подключение к одной и той же сети питания. Игроки также смогут взаимодействовать с сетью устройств разными способами. Например, можно использовать анализатор пакетов в своем КПК *(еще не реализовано)* для прослушивания сообщений, отправляемых по сети беспроводного устройства.

<a id="quick-overview"></a>

## Краткий обзор
Объекты могут присоединиться к сети, и им будет присвоен сетевой адрес. Затем эти объекты могут опционально выбрать прослушивание на некоторой частоте. Любое устройство в сети может отправлять пакеты на любой частоте (а не только на той, которую оно прослушивает). Пакеты могут либо передаваться широковещательно, либо направляться на определенный адрес. Фактические пакеты принимают форму событий ECS. Системе просто нужно прослушивать `DeviceNetworkPacketEvent`. Это событие содержит информацию об отправителе и `NetworkPayload`, который по сути представляет собой просто `Dictionary<string, object>`. Содержимое полезных данных и способы их интерпретации жестко запрограммированы в каждой системе. Некоторые часто используемые строковые ключи определены в `DeviceNetworkConstants.cs`.

<a id="network-ids"></a>

### Идентификаторы сети:
Сетевые идентификаторы устройств используются для разделения устройств на разные подсети. Это сделано из соображений производительности и организации, а также для того, чтобы игроки не могли взаимодействовать с пакетами, с которыми не предполагается взаимодействовать.

```admonish warning
Сетевые идентификаторы устройств **не** указывают, как устройство подключается к другим устройствам (например, беспроводным). Используйте для этого компоненты.
```

 **0 - ЧАСТНЫЙ `netId: Private`**
    Игроки не должны взаимодействовать с этой сетью.
 
 **1 - ПРОВОДНОЙ `netId: Wired`**
    Используется для проводных сетей. Предполагается, что это будет использоваться с `WiredNetworkComponent`, если устройство не использует собственный сетевой идентификатор устройства.
 
 **2 - БЕСПРОВОДНАЯ `netId: Wireless`**
    Используется для беспроводных сетей. Предполагается, что это будет использоваться с `WirelessNetworkComponent`, если устройство не использует собственный сетевой идентификатор устройства.
    
 **3 - ApcNet `netId: Apc`**
    Используется для проводных сетей, ограниченных удлинительными кабелями APC. Например. выключатели света. Предполагается, что это будет использоваться с `ApcNetworkComponent`, если устройство не использует собственный сетевой идентификатор устройства.

 **4 — AtmosDevices `netId: AtmosDevices`**
   Используется для атмосферных устройств, таких как скрубберы, для отделения их от других сетей. 


<a id="network-connection-components"></a>

## Компоненты сетевого подключения
Чтобы использовать сеть устройств, вам необходимо добавить DeviceNetworkComponent и компонент для нужного типа подключения. Вы также можете не использовать один из компонентов подключения, если хотите, чтобы устройство всегда могло отправлять и получать сообщения.
Существуют различные типы соединительных компонентов.
<a id="device-network-component"></a>

### Сетевой компонент устройства
Это необходимый компонент для отправки и получения сетевых сообщений устройства.

<details>
<summary>YAML</summary>

```yaml=
components:
- type: DeviceNetwork
  deviceNetId: <Private|Wired|Wireless|Apc>
  receiveFrequency: <uint?>
  receiveFrequencyId: <string?>
  transmitFrequency: <uint?>
  transmitFrequencyId: <string?>
  address: <string>
  customAddress: <bool>
  prefix: <string>
  receiveAll: <bool>
  autoConnect: <bool>
  sendBroadcastAttemptEvent: <bool>
```

**deviceNetId**
Установите DeviceNetId этого устройства. Если вам нужно добавить новый, добавьте его в `DeviceNetIdDefaults` в `DeviceNetworkComponent.cs`.
  По умолчанию 0 (частный).

**Частота получения**
Частота приема пакетов этим соединением. По умолчанию установлено значение null, и в этом случае это устройство не будет получать никаких пакетов (хотя оно все равно может их отправлять).

Если вашему устройству не нужно прослушивать сообщения, для этого параметра следует установить значение null из соображений производительности. Например, хотя датчики костюма каждого игрока будут отправлять пакеты на заданной частоте, они не прослушивают пакеты ни на какой частоте.

**receiveFrequencyId**
Строка идентификатора для `FrequencyPrototype`. Если это поле не равно нулю, то во время сопоставления `receiveFrequency` компонента будет обновлен в соответствии с частотой прототипа. Эти прототипы по сути называются просто uints. Например, прототип `SuitSensor` следует использовать для всех устройств, связанных с датчиками костюма или мониторами экипажа.

**Частота передачи**
Это частота по умолчанию, которую устройство будет использовать для передачи пакетов. Он просто используется в качестве аргумента по умолчанию для функции отправки пакета.
  
**transmitFrequencyId**
Как `receiveFrequencyId`, но для `transmitFrequency`
  
**адрес**
Адрес устройства в сети. Используется для обеспечения того, чтобы устройства имели постоянные адреса при сохранении или загрузке карты. По умолчанию адреса генерируются автоматически при первом подключении к сети. Если поле адреса уже заполнено и запрошенный адрес уже занят, он просто сгенерирует новый адрес. 
  
**пользовательскийАдрес**
Указывает, был ли `address` сгенерирован случайным образом при подключении к сети или указан явно. Если адрес является пользовательским, он не будет переопределяться автоматически сгенерированными адресами при подключении к сети.

**префикс**
Строка префикса, которая добавляется к любым случайно сгенерированным адресам (которые представляют собой просто строки шестнадцатеричного кода). Полезно для идентификации типа устройства по адресу. Например, все вентиляционные отверстия Atmos имеют префикс `Vnt-`.
  
**получитьВсе**
Если это правда, это устройство будет получать все пакеты, отправленные на `receiveFrequency`, а не только те, которые либо широковещательно переданы, либо направлены на адрес этого устройства. Может использоваться для отслеживания сообщений.
  
**автоподключение**
Определяет, должно ли устройство пытаться подключиться к сети при инициализации карты. Обычно так, если только устройство не было явно отключено от сети; в этом случае оно не должно повторно подключаться при повторной загрузке карты.

**sendBroadcastAttemptEvent**
Отправляет список получателей широковещательной рассылки отправителю перед широковещательной передачей пакета, чтобы его можно было отфильтровать, если установлено значение `true`.
По умолчанию `false`.
  
</details>

<a id="wireless-network-component"></a>

### Компонент беспроводной сети
Компонент беспроводной сети проверяет, находятся ли устройства в радиусе действия друг друга, прежде чем разрешить отправку сообщения.

<details>
<summary>YAML</summary>

Позволяет устройствам отправлять пакеты другим устройствам, если радиус действия беспроводной сети отправителя достаточно велик.

```yaml=
components:
- type: DeviceNetworkComponent
...
- type: WirelessNetworkConnection
  range: <int>
```

**диапазон**
Диапазон, в котором это соединение отправляет и получает.
  
</details>

<a id="apc-network-component"></a>

### Сетевой компонент Apc

```admonish danger
Очень сложно предотвратить соединение APC друг с другом во время сопоставления и ограничить APC определенной комнатой или обеспечить подключение всех нужных устройств. По этой причине этот компонент может быть удален в будущем.
```

Позволяет устройствам отправлять пакеты друг другу, пока они получают питание от одного и того же APC.
  
<details>
<summary>YAML</summary>
  
```yaml=
components:
- type: DeviceNetworkComponent
...
- type: ApcNetworkConnection
```

</details>

  
<a id="wired-network-component"></a>

### Компонент проводной сети

```admonish danger
В настоящее время он только проверяет, находятся ли устройства в одной сетке. Поведение будет реализовано в будущем.
```

<!--Компонент проводной сети подключается к проводной сети устройств, которая в настоящее время использует силовые кабели для соединения устройств друг с другом.
Это означает, что каждое проводное сетевое соединение, подключенное к одному и тому же источнику питания, находится в одной проводной сети.
-->

<details>
<summary>YAML</summary>
  
```yaml=
components:
- type: DeviceNetworkComponent
...
- type: WiredNetworkComponent
```

</details>

<a id="station-limited-network-component"></a>

### Компонент ограниченной сети станции

Позволяет устройствам, принадлежащим одной станции, отправлять и получать пакеты друг другу.

<details>
<summary>YAML</summary>
  
```yaml=
components:
- type: DeviceNetworkComponent
...
- type: StationLimitedNetwork
  allowNonStationPackets: <bool>
```

**allowNonStationPackets**
Позволяет устройству получать пакеты от устройств, у которых нет компонента `StationLimitedNetwork`.

</details>

<a id="device-network-requires-power-component"></a>

### Сеть устройств требует компонента питания

Предотвращает получение любых пакетов, если на устройстве нет питания.

<details>
<summary>YAML</summary>
  
```yaml=
components:
- type: DeviceNetworkComponent
...
- type: DeviceNetworkRequiresPower
```

</details>
  
<a id="the-device-network-system"></a>

## Сетевая система устройства

<a id="events"></a>

### События
Для отправки сообщений на устройства система использует три события:

**BeforeBroadcastAttemptEvent**
Это событие отправляется объекту, который собирается передать пакет, если для `sendBroadcastAttemptEvent` на отправляющем устройстве установлено значение true. Это событие можно использовать для изменения получателей этой трансляции или ее отмены.

<details>
<summary>ДЕТАЛИ</summary>
  
``BeforeBroadcastAttemptEvent(IReadOnlySet<DeviceNetworkComponent> recipients)``
 
 **получатели**
   Список получателей, которым широковещательная рассылка собирается отправить пакеты.
 **Свойство: ModifiedRecipients**
   Это свойство события, которое можно установить для нового списка получателей.
	 Если это свойство равно нулю, трансляция будет отменена.

</details>  
  
**BeforePacketSentEvent**
Это событие возникает перед отправкой сетевого сообщения устройства. Подписан другими системами, чтобы предотвратить отправку сообщения.
<details>
<summary>ДЕТАЛИ</summary>
  
``BeforePacketSentEvent(EntityUid sender, TransformComponent xform, Vector2 senderPosition)``
 
 **отправитель**
   EntityUid сущности, от которой было отправлено сообщение.
 **xform**
   Компонент преобразования отправителя.
 **Позиция отправителя**
   Мировая позиция отправителя.

</details>
  
**DeviceNetworkPacketEvent**
  Событие, вызываемое объектом при получении сетевого сообщения устройства.
<details>
<summary>ДЕТАЛИ</summary>
  
 ``DeviceNetworkPacketEvent(ConnectionType netId, string? address, uint frequency, string senderAddress, EntityUid sender, NetworkPayload data)``
  
  **netId**
    Сеть, которая использовалась для отправки пакета.
 
  **адрес**
  	Адрес, на который был отправлен пакет. Нуль, если пакет был широковещательным.
  
  **частота**
    Частота отправки сообщения.
  
  **Адрес отправителя**
  	Сетевой адрес устройства отправителя
  
  **отправитель**
  	EntityUid отправителя
  
  **данные**
    Данные, которые отправляются.
</details>

  
<a id="methods"></a>

### Методы

**Очередь**
  Отправляет заданную полезную нагрузку в виде сетевого сообщения устройства объекту с заданным адресом и частотой.
  
  <details>
<summary>ДЕТАЛИ</summary>
  
 ``QueuePacket(EntityUid uid, string? address, NetworkPayload data, uint? frequency = null, int? network = null, DeviceNetworkComponent? device = null)``
 
  **uid**
    EntityUid отправляющего объекта.
  
  **адрес**
  	Адрес объекта, которому отправляется пакет. Если значение равно нулю, пакет передается широковещательно.
  
  **данные**
    Данные, которые отправляются.
      
  **частота**
  	Частота отправки данных. Если значение равно нулю, по умолчанию будет использоваться текущая частота передачи устройства.

  **сеть**
  	Идентификатор сети для отправки. 
</details>
  
Сетевая система устройств содержит более общедоступные методы для таких вещей, как настройка частоты прослушивания устройства.
  
<a id="the-network-payload-class"></a>

## Класс полезной нагрузки сети
Класс сетевой полезной нагрузки содержит данные, которые отправляются по сети устройства и которые в конечном итоге могут быть просмотрены игроком.
Игрок сможет видеть примитивные типы и манипулировать ими только в том случае, если он может видеть или манипулировать полезной нагрузкой.

Создание полезной нагрузки сети:
```csharp=
var payload = new NetworkPayload
{
    ["Key1"] = Value1,
    ["Key2"] = Value2,
    ["Key3"] = Value3
    //...
};
```

<a id="the-device-network-constants-class"></a>

## Класс сетевых констант устройства
Класс DeviceNetworkConstants содержит общие идентификаторы сетей и строковые константы для создания сетевых полезных данных. Вы не ограничены использованием идентификаторов или строковых констант, представленных в этом классе, но вам следует попытаться использовать COMMAND, когда это применимо.

При создании сетевых полезных данных следует стараться использовать константы для ключей и значений, которые всегда одинаковы.

Одним из примеров команды и сообщения является почтовое отправление `get_mailer_tag` для запроса других устройств и его сообщение `mailer_tag` для ответа с его тегом.

<a id="standard-payload-constants"></a>

### Стандартные константы полезной нагрузки:

 **КОМАНДА**
    Ключ, используемый для указания команды/типа полезной нагрузки, например. pda_mail.
  
<a id="examples"></a>

## Примеры:
<a id="sending-a-network-message"></a>

### Отправка сетевого сообщения

```csharp=
//This is somewhere at the top of your entity system
[Dependency] private readonly DeviceNetworkSystem _deviceNetworkSystem = default!;

public const string NetCmdPdaMail = "pda_mail";
public const string NetTargetMail = "target_mail_address";
public const string NetSenderMail = "sender_mail_address";
public const string NetMessage = "message";
...
//When you want to send a network message you need to construct a network payload and send it using the DeviceNetworkSystems QueuePacket method.
var payload = new NetworkPayload
{
    [DeviceNetworkConstants.COMMAND] = NetCmdPdaMail,
    //You're not restricted to using DeviceNetworkConstants.COMMAND
    [NetMessage] = "Hi Bob, bla bla bla...",
    [NetTargetMail] = "5525bob@nanotrasen.com",
    [NetSenderMail] = "7361joe.genero@nanotrasen.com"
};

_deviceNetworkSystem.QueuePacket(uuidOfCurrentEntity, addressOfMailserverOrSomething, payload);
```
Отправляющий объект должен быть либо предварительно настроен на отправку с частотой рассылки, либо вам нужно будет разрешить прототип частоты рассылки и передать правильную частоту в качестве аргумента.

<a id="receiving-and-handling-a-network-message"></a>

### Получение и обработка сетевого сообщения

```csharp=
...
[Dependency] private readonly DeviceNetworkSystem _deviceNetworkSystem = default!;

public const string NetCmdPing = "ping"
public const string NetMessage = "message";

public override void Initialize()
{
    base.Initialize();

		...
	  SubscribeLocalEvent<DeviceNetworkComponent, DeviceNetworkPacketEvent>(OnPacketReceived);
		...
}
...

private void OnPacketReceived(Entity<DeviceNetworkComponent> ent, ref DeviceNetworkPacketEvent args)
{
    //Since we are doing it the recommended way of using the command constant we try to get it from the payload
    if (args.Data.TryGetValue(DeviceNetworkConstants.COMMAND, out String command))
    {
        //If that command is the PING command (you can check for your own command here)
        if (command == NetCmdPing)
        {
            //We create a payload containing the ping_response command and "Hello World" as a message. 
            //(For this example I just passed the command name as a string instead of creating a constant.)
            var payload = new NetworkPayload
            {
                [DeviceNetworkConstants.COMMAND] "ping_response",
                [NetMessage] = "Hello World"
            };
            
            //And send the response to that ping
            _deviceNetworkSystem.QueuePacket(ent, args.SenderAddress, payload, args.Frequency);
        }
    }
}
```