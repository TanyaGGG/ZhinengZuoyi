# CubeMX 配置步骤

## 1. 新建工程

1. 打开 STM32CubeMX
2. `File → New Project`
3. MCU Selector 搜 `STM32F103C8T6`，选 `LQFP48`
4. `Start Project`

## 2. 时钟配置 (Clock Configuration)

切到 `Clock Configuration` 标签：

- HSE: `Crystal/Ceramic Resonator` (Blue Pill 板载 8MHz 晶振)
- PLL Source: HSE
- PLLMul: ×9
- SYSCLK: 72 MHz
- AHB Prescaler: 1 → HCLK 72 MHz
- APB1 Prescaler: 2 → PCLK1 36 MHz
- APB2 Prescaler: 1 → PCLK2 72 MHz

## 3. RCC

`Pinout & Configuration → System Core → RCC`：

- High Speed Clock (HSE): `Crystal/Ceramic Resonator`
- Low Speed Clock (LSE): `Disable`

## 4. SYS

`Pinout & Configuration → System Core → SYS`：

- Debug: `Serial Wire`（这步关键，否则烧录完 STM32 就锁死）
- Timebase Source: `SysTick`

## 5. GPIO 引脚

直接在芯片图上点击对应引脚设置模式：

| 引脚 | 模式 | User Label |
|---|---|---|
| PC13 | `GPIO_Output`, Push Pull, Low | `LED_HEART` |
| PB0  | `GPIO_Output`, Push Pull, High | `MOTOR_R_EN` |
| PB1  | `GPIO_Output`, Push Pull, High | `MOTOR_L_EN` |

## 6. ADC1

`Analog → ADC1`：

- IN0: Enable → 配置 PA0
- IN1: Enable → 配置 PA1

参数：
- Clock Prescaler: `PCLK2 divided by 6` → ADC 12MHz
- Resolution: 12 bits（默认）
- Data Alignment: Right
- Scan Conversion Mode: `Enabled`
- Continuous Conversion Mode: `Disabled`
- Number of Conversions: 2
- Rank 1: Channel 0, Sampling 55.5 Cycles
- Rank 2: Channel 1, Sampling 55.5 Cycles

## 7. TIM3（PWM 输出，驱动 BTS7960）

`Timers → TIM3`：

- Clock Source: `Internal Clock`
- Channel 1: `PWM Generation CH1` → 占用 PA6
- Channel 2: `PWM Generation CH2` → 占用 PA7

参数：
- Prescaler: `71`（72MHz / 72 = 1MHz）
- Counter Mode: Up
- Counter Period (ARR): `999`（1MHz / 1000 = 1kHz PWM）
- Auto-reload preload: Enable
- PWM Mode: PWM mode 1
- Pulse: 0
- Output compare preload: Enable

## 8. I2C1（VL53L0X）

`Connectivity → I2C1`：

- Mode: `I2C`
- 占用 PB6 (SCL) + PB7 (SDA)
- I2C Speed Mode: `Fast Mode`
- I2C Clock Speed: `400000` Hz
- Duty cycle: `Mode 2`

## 9. USART1（调试串口）

`Connectivity → USART1`：

- Mode: `Asynchronous`
- 占用 PA9 (TX) + PA10 (RX)
- Baud Rate: `115200`
- 8 / N / 1

## 10. NVIC

`System Core → NVIC` 默认即可。

## 11. Project Manager

`Project Manager → Project`：

- Project Name: `LumbarSupport`
- Project Location: 你想放的位置
- Toolchain / IDE: `MDK-ARM V5`
- Min Heap Size: `0x200`
- Min Stack Size: `0x400`

`Project Manager → Code Generator`：

- Copy only the necessary library files
- Generate peripheral initialization as a pair of '.c/.h' files per peripheral ✓
- Keep User Code when re-generating ✓

## 12. 生成代码

点右上角 `GENERATE CODE` 按钮。完成后会得到这个目录：

```
LumbarSupport/
├── Core/
│   ├── Inc/
│   └── Src/
├── Drivers/
├── MDK-ARM/
│   └── LumbarSupport.uvprojx     ← Keil 工程文件
└── LumbarSupport.ioc
```

## 13. 把本仓库的源码套件拷过去

```
# 在你生成的 LumbarSupport/ 目录下：

# 1. 把本仓库 src/ 下所有 .c/.h 拷贝到 Core/ 对应目录
cp /path/to/ZhinengZuoyi/src/*.c    Core/Src/
cp /path/to/ZhinengZuoyi/src/*.h    Core/Inc/

# 2. main_app.c 的内容覆盖 CubeMX 生成的 main.c 中
#    USER CODE BEGIN / END 区块。或者直接把 main.c 删了用 main_app.c 替代
#    （但要保留 CubeMX 生成的 SystemClock_Config 和外设初始化函数）
```

详见 src/main_app.c 顶部的注释。

## 14. 下载 VL53L0X 官方 API

```bash
cd /path/to/ZhinengZuoyi
./scripts/setup_vl53l0x.sh /path/to/LumbarSupport
```

脚本会把 ST 官方 API 解压到 `LumbarSupport/Drivers/VL53L0X/`，并把我们写好的
`vl53l0x_platform.c` 覆盖到平台层。

## 15. Keil 添加文件

打开 `MDK-ARM/LumbarSupport.uvprojx`，在 `Project` 树里：

- 右键 `Application/User/Core` → `Add Existing Files to Group` → 选 motor.c, sensor.c, lumbar_ctrl.c
- 右键 `Drivers` → 新建 Group `VL53L0X`，把 VL53L0X 的所有 .c 加进去

`Options for Target → C/C++ → Include Paths` 加入：

```
../Drivers/VL53L0X/core/inc
../Drivers/VL53L0X/platform/inc
```

Build → 应该 0 error 0 warning。
