# 详细接线说明

![wiring](wiring_diagram.png)

## 电源分配

```
12V/3A 适配器 ┬─→ BTS7960 B+        (大电流，给推杆)
              │   12V GND → BTS7960 B−
              │
              └─→ LM2596 IN+ / IN−
                  LM2596 OUT+ (调到 5.00V) → 面包板 +5V 轨
                                              ├─→ STM32 5V
                                              ├─→ BTS7960 VCC (逻辑)
                                              └─→ VL53L0X VIN
                  LM2596 OUT− → 面包板 GND 轨

★ 所有 GND 必须共地：12V GND / LM2596 OUT− / STM32 GND / BTS7960 GND
```

## STM32 引脚分配

| 引脚 | 方向 | 接到 | 说明 |
|---|---|---|---|
| 5V | IN | LM2596 OUT+ | 主供电 |
| GND | — | 面包板 GND 轨 | |
| 3.3V | OUT | FSR + 电位器 上端 | 传感器参考 |
| **PA0** | AIN | FSR402 分压点 | 压力 ADC（通道 0） |
| **PA1** | AIN | 电位器 中间脚 | 阈值旋钮 ADC（通道 1） |
| **PA6** | OUT (PWM) | BTS7960 RPWM | TIM3_CH1，前进 PWM |
| **PA7** | OUT (PWM) | BTS7960 LPWM | TIM3_CH2，后退 PWM |
| **PA9** | OUT | USB-TTL RX | USART1 TX，调试输出 |
| **PA10** | IN | USB-TTL TX | USART1 RX，调试输入 |
| **PB0** | OUT | BTS7960 R_EN | 推荐和 PB1 短接 |
| **PB1** | OUT | BTS7960 L_EN | |
| **PB6** | OD | VL53L0X SCL | I2C1 SCL |
| **PB7** | OD | VL53L0X SDA | I2C1 SDA |
| **PC13** | OUT | 板载 LED | 心跳灯 |
| SWDIO | — | ST-Link SWDIO | |
| SWCLK | — | ST-Link SWCLK | |

## 各模块接线明细

### FSR402（压力传感器）

```
FSR 一脚 → +3.3V
FSR 另一脚 → PA0 + 10kΩ 下拉到 GND
```

电路：
```
+3.3V ──┬── FSR ──┬── PA0 (ADC)
        │         │
        │        10kΩ
        │         │
GND ────┴─────────┘
```

读数关系：压力越大，FSR 阻值越小，PA0 电压越高（接近 3.3V）。

### 蓝色电位器（阈值旋钮）

```
1 脚 → +3.3V
2 脚 (中间，滑动端) → PA1
3 脚 → GND
```

转旋钮可在 0 ~ 4095 之间调 `PRESSURE_TARGET`，方便现场调试。

### VL53L0X（距离传感器）

```
VIN  → +5V （模块板载稳压，3.3V 也行）
GND  → GND
SCL  → PB6
SDA  → PB7
XSHT → 悬空 (不接) 或 → PB5
GPIO1 → 悬空
```

模块板载 4.7kΩ I2C 上拉，不用外加。

### BTS7960（电机驱动）

```
逻辑侧：
  VCC  → +5V
  GND  → GND
  RPWM → PA6
  LPWM → PA7
  R_EN → PB0
  L_EN → PB1

动力侧（用粗导线！）：
  B+ → 12V 适配器正极
  B− → 12V 适配器负极
  M+ → 电推杆红线
  M− → 电推杆黑线
```

控制规则：
- `R_EN=L_EN=High` 才使能驱动
- `RPWM` 高、`LPWM` 低 → 推杆前进
- `RPWM` 低、`LPWM` 高 → 推杆后退
- 两个都低 → 自由停止
- 两个都高 → **禁止**（会烧）

### ST-Link V2（烧录器）

```
ST-Link    STM32 (Blue Pill 4-pin SWD)
3.3V    →  3.3V
GND     →  GND
SWDIO   →  SWDIO (PA13)
SWCLK   →  SWCLK (PA14)
```

烧录时 ST-Link 可以单独给 STM32 供电，不需要外接 5V。但要驱动 BTS7960、VL53L0X 时，必须接上 12V 电源 + LM2596 + 5V。

## 上电检查清单

按顺序：

- [ ] LM2596 输出电压用万用表量到 **5.00V ± 0.05V**
- [ ] 12V GND 和 LM2596 OUT− 共地（蜂鸣档导通）
- [ ] STM32 GND 和 LM2596 OUT− 共地
- [ ] BTS7960 B+ 接 12V+，B− 接 12V−，**没接反**
- [ ] BTS7960 VCC 接 5V，**不要接 12V**（烧逻辑）
- [ ] VL53L0X 没装反（看丝印）
- [ ] FSR 没短路（万用表量 FSR 两脚，无压时 >1MΩ）
- [ ] M+/M− 和 B+/B− 四根大电流线**没用面包板**而是粗线直连
