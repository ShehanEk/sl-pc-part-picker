import assert from 'node:assert/strict'
import { test } from 'node:test'

import { coolerSockets, extractConsole, extractCooling, extractLaptop, extractPeripheral, extractStorage } from './extract'

const id = (title: string, shelf?: string) => extractPeripheral(title, shelf)?.partId ?? null

test('peripherals: major brands parse to type, connection and a clean model', () => {
  assert.deepEqual(extractPeripheral('Logitech G304 Lightspeed Wireless Gaming Mouse - Black'), {
    category: 'peripherals',
    partId: 'logitech-g304-lightspeed',
    brand: 'Logitech',
    model: 'G304 Lightspeed',
    peripheralType: 'mouse',
    wireless: true,
  })
  assert.equal(extractPeripheral('SteelSeries Apex Pro Gen 3 Gaming Keyboard')?.peripheralType, 'keyboard')
  assert.equal(extractPeripheral('Logitech F310 Gaming Pad')?.peripheralType, 'gamepad')
  assert.equal(extractPeripheral('Corsair K100 RGB Mechanical Keyboard')?.wireless, false)
})

test('peripherals: colour, switch and "Logitech G" variants share an id', () => {
  assert.equal(id('Logitech G Pro X Superlight 2 Lightspeed Mouse White'), id('LOGITECH PRO X SUPERLIGHT 2 LIGHTSPEED Wireless Mouse Black'))
  assert.equal(id('ASUS ROG Harpe Ace Mini Gaming Mouse'), id('ROG Harpe Ace Mini Mouse'))
  assert.equal(id('Razer BlackWidow V4 X Mechanical Gaming Keyboard (Green Switch)'), 'razer-blackwidow-v4-x')
  assert.notEqual(id('Logitech G Pro X Superlight 2 Mouse'), id('Logitech G Pro X Superlight Mouse'))
  assert.equal(id('Asus TUF K3 GEN II Mechanichal Gaming Keyboard'), 'asus-tuf-k3-gen-ii')
})

test('peripherals: a wireless version is its own product unless a named radio says so', () => {
  assert.equal(id('Corsair KATAR Pro Ultra-Light Wired Gaming Mouse'), 'corsair-katar-pro')
  assert.equal(id('Corsair KATAR Pro Wireless Gaming Mouse'), 'corsair-katar-pro-wireless')
})

test('peripherals: the shop shelf supplies the type when the title does not', () => {
  assert.equal(id('Razer Viper V3 Pro'), null)
  assert.equal(extractPeripheral('Razer Viper V3 Pro', 'MOUSE')?.peripheralType, 'mouse')
  assert.equal(
    extractPeripheral('Logitech G413 SE', 'Mouse, Keyboard & Combo > Keyboard')?.peripheralType,
    'keyboard',
  )
})

test('peripherals: console controllers keep their model name', () => {
  assert.equal(id('Sony PS5 DualSense Wireless Controller - Midnight Black'), 'playstation-dualsense')
  assert.equal(id('DualSense Edge Wireless Controller'), 'playstation-dualsense-edge')
  assert.equal(id('Xbox Wireless Controller - Carbon Black'), 'xbox-wireless-controller')
})

test('peripherals: other brands, accessories and combos are dropped', () => {
  for (const title of [
    'Fantech X9 Thor Gaming Mouse',
    'PXN P5 Wireless Controller for PC / Xbox / PS4',
    'Logitech MK220 Wireless Keyboard and Mouse Combo',
    'Logitech G840 XL Gaming Mouse Pad',
    'Logitech G29 Driving Force Racing Wheel',
    'Razer Mouse Bungee V3',
    'Logitech Unifying Receiver',
    'Corsair PBT Double-shot Keycaps',
  ]) {
    assert.equal(extractPeripheral(title), null, title)
  }
  assert.ok(extractPeripheral('Logitech M185 Wireless Mouse with Nano Receiver'))
})

test('peripherals: shop paths and ASUS part codes', () => {
  assert.equal(
    extractPeripheral('Logitech MX Anywhere 3S - Pale Grey', 'Peripherals / Mouse / Office Wireless')
      ?.peripheralType,
    'mouse',
  )
  assert.equal(id('ASUS P309 TUF Gaming M3 Gen II Mouse'), id('Asus TUF M3 GEN II Gaming Mouse'))
})

test('peripherals: a shelf naming every type is no hint', () => {
  assert.equal(extractPeripheral('Logitech MX Master 4', 'keyboardmouse-gamepad-controller'), null)
})

test('laptops: a full config parses, and the maker code is the id when present', () => {
  const loq = extractLaptop(
    'Lenovo LOQ 15AHP11 AMD Ryzen 7 250 | RTX 5050, 8GB GDDR6 | 16GB DDR5 5600MHz | 512GB M.2 NVMe SSD | 15.3" Inch IPS 165Hz Display',
  )
  assert.equal(loq?.partId, 'lenovo-loq-15ahp11-ryzen-7-250-rtx-5050-16gb-512gb')
  assert.equal(loq?.memoryGb, 16, '8GB GDDR6 is video memory')
  assert.equal(
    extractLaptop('ASUS TUF Gaming A15, FA506NCG-HN332WS, AMD Ryzen 7 8845HS Processor, 16GB RAM, 512GB SSD')?.partId,
    'asus-fa506ncg-hn332ws',
  )
  assert.equal(extractLaptop('APPLE MACBOOK AIR M5 13" 16GB 512GB')?.storageGb, 512)
})

test('laptops: a SKU glued to an i7 is not the processor', () => {
  assert.equal(
    extractLaptop('ASUS EXPERTBOOK B1503CVA-I716512G5D | i7-1355U | 16GB DDR5 | 512GB NVMe')?.cpuModel,
    'Core i7-1355U',
  )
})

test('laptops: no code and no full config, used machines and Mac minis are dropped', () => {
  for (const title of [
    'ASUS TUF Gaming A16 FA608PM Ryzen 9 RTX 5060',
    'DELL LATITUDE 5510 15.6" INTEL CORE I7 10TH GEN 16GB RAM 256GB NVME SSD LAPTOP (USED ITEM)',
    'APPLE MAC MINI M5 PRO 24GB 512GB',
    'Chuwi CoreBook CW1575 Intel Core I3 10100Y | 8GB DDR3 | 256GB SSD',
  ]) {
    assert.equal(extractLaptop(title), null, title)
  }
})

test('consoles: one model however the title words it, shelf-mates dropped', () => {
  assert.equal(extractConsole('PLAYSTATION 5 SLIM 1TB DISK EDITION CONSOLE')?.partId, 'playstation-5-slim-disc-1tb')
  assert.equal(extractConsole('Sony PlayStation 5 DISC Slim Edition 1TB (PS5)')?.partId, 'playstation-5-slim-disc-1tb')
  assert.equal(extractConsole('Sony PlayStation 5 Pro - 2TB(PS5)')?.partId, 'playstation-5-pro')
  assert.equal(extractConsole('MSI Claw - A1M 14TH GEN ARC Graphics Handheld Console')?.consoleType, 'handheld')
  for (const title of ['PLAYSTATION 5 DUALSENSE WIRELESS CONTROLLER', 'XBOX Wireless Headset', 'Porodo Gaming PS5 Slim Cooling Station']) {
    assert.equal(extractConsole(title), null, title)
  }
})

test('laptops: slash-separated specs and odd dashes', () => {
  const vivo = extractLaptop("ASUS VIVOBOOK 15 OLED M513UA AMD RYZEN 5 8GB/512GB/15.6'' WIN 11")
  assert.equal(vivo?.memoryGb, 8)
  assert.equal(vivo?.storageGb, 512)
  assert.equal(extractLaptop('ASUS ROG STRIX G16 G615JPR‑S5035WS | i9-14900HX | 16GB | 1TB')?.makerCode, 'G615JPR-S5035WS')
})

test('consoles: dashes, brackets, bundles and Steam Machine', () => {
  assert.equal(extractConsole('Nintendo Switch – OLED Model')?.partId, 'nintendo-switch-oled')
  assert.equal(
    extractConsole('PlayStation 5 Console – Ghost of Yotei Gold Limited Edition Bundle (Slim)')?.partId,
    'playstation-5-slim-bundle',
  )
  assert.equal(extractConsole('Nintendo Switch 2 + Mario Kart World Bundle')?.partId, 'nintendo-switch-2-bundle')
  assert.equal(extractConsole('Steam Deck Steam Machine')?.partId, 'steam-machine')
  assert.equal(extractConsole('MSI Claw A8 BZ2EM')?.partId, 'claw-a8')
})

test('peripherals: a "Controllers" shelf types a controller with no type in its name', () => {
  assert.equal(extractPeripheral('Razer Wolverine V3 Pro 8K PC', 'Accessories, Controllers, PC')?.peripheralType, 'gamepad')
})

// Cooling and lighting

const cool = (title: string, shelf?: string) => extractCooling(title, shelf)

test('cooling: each type is read from the title', () => {
  assert.equal(cool('DeepCool AK400 CPU Cooler')?.coolingType, 'air')
  assert.equal(cool('DeepCool LE500 All-in-One 240mm Liquid CPU Cooler')?.coolingType, 'aio')
  assert.equal(cool('Arctic P12 PWM PST Case Fan Black')?.coolingType, 'fan')
  assert.equal(cool('Arctic MX-6 Thermal Paste 4g')?.coolingType, 'paste')
  assert.equal(cool('Thermal Grizzly Kryonaut 1g')?.coolingType, 'paste')
  assert.equal(cool('Lian Li Strimer Plus V2 ARGB LED Strip')?.coolingType, 'lighting')
  assert.equal(cool('Cooler Master ARGB LED Controller')?.coolingType, 'lighting')
})

test('cooling: an air cooler whose title says "fan" is still an air cooler', () => {
  assert.equal(cool('DeepCool AG400 Single Tower 120mm Fan CPU Cooler')?.coolingType, 'air')
})

test('cooling: the shop shelf supplies the type when the title does not', () => {
  assert.equal(cool('Thermalright Peerless Assassin 120 SE', 'AIR COOLERS')?.coolingType, 'air')
  assert.equal(cool('Arctic Liquid Freezer III', 'LIQUID COOLERS')?.coolingType, 'aio')
  assert.equal(cool('Corsair RS120', 'CASE FANS')?.coolingType, 'fan')
  assert.equal(cool('DeepCool Mystery Model', '')?.coolingType, undefined)
})

test('cooling: a clean model, with colour dropped and the radiator size kept', () => {
  assert.deepEqual(cool('DeepCool LE500 All-in-One 240mm Liquid CPU Cooler'), {
    category: 'cooling',
    partId: 'deepcool-le500-240',
    brand: 'DeepCool',
    model: 'LE500 240',
    coolingType: 'aio',
    coolerSockets: [],
    radiatorMm: 240,
  })
  assert.equal(cool('DeepCool AK400 CPU Cooler White')?.partId, cool('DeepCool AK400 CPU Cooler')?.partId)
  assert.equal(cool('DeepCool Mystique 360 ARGB Liquid Cooler')?.radiatorMm, 360)
  assert.equal(cool('DeepCool AK400 CPU Cooler')?.radiatorMm, null)
})

test('cooling: sockets come from the title and only for CPU coolers', () => {
  assert.deepEqual(cool('ID-Cooling SE-224-XTS CPU Cooler LGA1700 / AM5 / AM4')?.coolerSockets, [
    'AM4',
    'AM5',
    'LGA1700',
  ])
  assert.deepEqual(coolerSockets('Supports Intel 1851, LGA 1200 and LGA1151'), [
    'LGA115X',
    'LGA1200',
    'LGA1851',
  ])
  assert.deepEqual(cool('Arctic P12 PWM PST Case Fan AM5 lighting')?.coolerSockets ?? [], [])
})

test('cooling: laptop pads, drive and GPU coolers, cables and lamps are not PC cooling', () => {
  for (const title of [
    'DeepCool U PAL Laptop Cooling Pad',
    'DeepCool N80 Notebook Cooler',
    'Thermalright HR-09 M.2 SSD Cooler',
    'Jonsbo NVMe Heatsink',
    'Cooler Master VGA Holder ARGB',
    'Lian Li Strimer ARGB VGA Extension Cable',
    'DeepCool Magnetic Phone Cooler',
    'Corsair RGB Desk Lamp',
    'Cooler Master AM5 Mounting Kit',
    'Corsair ARGB Hub (System Only)',
  ]) {
    assert.equal(cool(title), null, title)
  }
})

test('cooling: unknown brands and a plain USB hub are dropped', () => {
  assert.equal(cool('Generic 120mm RGB Case Fan'), null)
  assert.equal(cool('Gamdias USB 3.0 Hub', 'USB & RGB HUBS'), null)
  assert.equal(cool('Gamdias RGB Hub', 'USB & RGB HUBS')?.coolingType, 'lighting')
})

test('storage: hard disks are told apart from SSDs, mostly without the word HDD', () => {
  const type = (t: string) => extractStorage(t)?.driveType
  for (const t of [
    'Seagate Barracuda 2TB',
    'Seagate IronWolf 5400RPM 256MB 4TB',
    'Seagate Skyhawk 4TB Hard Drive',
    'Toshiba DT01ACA100 1TB 7200 RPM Hard Drive',
    'Western Digital Blue 1TB 3.5" SATA Desktop HDD',
    'Western Digital Blue 1TB Hard Drive – WD10EZEX',
    'SEAGATE EXOS 10TB 7E10 ST10000NM017B DESKTOP HARD DISK',
    'WD Ultrastar DC HC330 10TB Hard Drive',
  ]) assert.equal(type(t), 'hdd', t)
  for (const t of [
    'WD Blue SN580 1TB NVMe M.2 SSD',
    'Samsung 990 PRO 2TB PCIe Gen4 NVMe',
    'Lexar NS100 128GB 2.5" SATA SSD',
    'Seagate BarraCuda 510 1TB M.2 NVMe SSD',
    'Kingston A400 480GB',
  ]) assert.equal(type(t), 'ssd', t)
})

test('storage: a hard disk keeps its old id but gets a clean name and SATA', () => {
  const toshiba = extractStorage('Toshiba P300 2TB 7200RPM Desktop Hard Drive')
  assert.equal(toshiba?.partId, 'generic-toshiba-p300-7200rpm-2tb')
  assert.equal(toshiba?.brand, 'Toshiba')
  assert.equal(toshiba?.model, 'P300 7200RPM 2TB')
  assert.equal(toshiba?.storageInterface, 'sata')

  const seagate = extractStorage('Seagate 1TB 7200RPM SATA III Internal Hard Drive')
  assert.equal(seagate?.partId, 'seagate-7200rpm-iii-hard-1tb-sata')
  assert.equal(seagate?.model, '7200RPM 1TB')

  const ssd = extractStorage('PNY CS900 III 250GB 2.5" SATA SSD')
  assert.equal(ssd?.model, 'CS900 III 250GB')
})
