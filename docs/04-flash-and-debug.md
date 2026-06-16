# 烧录和调试

## 第一次烧录（空载）

**不要接 12V 电源，不要接电推杆**。

1. ST-Link V2 接 STM32 Blue Pill 的 SWD 4 个针脚：
   ```
   ST-Link 3.3V ─→ Blue Pill 3.3V
   ST-Link GND  ─→ Blue Pill GND
   ST-Link SWDIO → Blue Pill SWDIO (PA13)
   ST-Link SWCLK → Blue Pill SWCLK (PA14)
   ```
2. ST-Link 插 USB 到电脑，Keil → `Options for Target → Debug → ST-Link Debugger → Settings`，
   确认能识别到 IDCODE `0x1BA01477`
3. Keil → `Project → Build`，应该 0 error
4. `Flash → Download`（或 F8），烧录完成
5. 按 STM32 板载 reset 按钮，PC13 LED 应该开始闪烁（1Hz 心跳）

## 串口调试输出

接 USB-TTL 串口模块（CH340 / CP2102 都行）：

```
USB-TTL TX → STM32 PA10 (USART1 RX)
USB-TTL RX → STM32 PA9  (USART1 TX)
USB-TTL GND → STM32 GND
```

打开串口助手（推荐 SSCOM 或 MobaXterm），波特率 `115200`，应该看到：

```
[INIT] Lumbar Support Demo v1.0
[INIT] VL53L0X OK, addr=0x29
[INIT] Ready.
[TICK] P=120 K=2048 D=9999mm | STATE=IDLE | PWM=0
[TICK] P=120 K=2048 D=9999mm | STATE=IDLE | PWM=0
...
```

- `P` = 压力 ADC 值 (0–4095)
- `K` = 电位器 ADC 值 → 映射的目标压力 (0–4095)
- `D` = 距离 (mm)，9999 表示超量程或无效
- `STATE` = IDLE / PUSH_BACK / PUSH_FORWARD
- `PWM` = 当前占空比 (0–999)

## 分模块调试

### 验证 FSR

手指按 FSR 表面，串口里 `P=` 应该从 100 左右跳到 3000+。如果没反应：

- 万用表量 PA0 电压：无压时接近 0V，按压时应该升到 2V+
- 检查 10kΩ 下拉是否接好
- FSR 引脚是否插紧（FSR 的两根金属脚很容易接触不良）

### 验证电位器

转旋钮，`K=` 应该从 0 平滑变化到 4095。如果只有 0 或 4095：

- 中间脚和两边脚搞反了
- 多圈电位器需要转很多圈才到底（一般 25 圈）

### 验证 VL53L0X

`D=` 应该实时反映传感器前方物体距离（30–2000mm 内有效）：

- 手放在传感器前 10cm：`D≈100`
- 手离开：`D=9999`

如果 `D` 恒为 9999 或启动时报 `VL53L0X INIT FAIL`：

- 用 I2C 扫描程序确认地址 0x29 能扫到（PB6/PB7 接反了？）
- VIN 是否上电（万用表量模块 VIN 脚 5V）
- SDA/SCL 是否插对（很容易插反）

### 验证电机驱动（关键！）

**先不接电推杆**，BTS7960 的 M+/M− 接两个万用表表笔（直流电压档）。

烧录测试程序前修改 `lumbar_ctrl.c` 里的 `LumbarCtrl_Tick()`，临时改成：

```c
void LumbarCtrl_Tick(void) {
    static uint32_t t = 0;
    if (HAL_GetTick() - t < 3000) return;
    t = HAL_GetTick();

    Motor_Run(DIR_FORWARD, 500);  // 50% 前进
    HAL_Delay(1000);
    Motor_Stop();
    HAL_Delay(500);
    Motor_Run(DIR_BACKWARD, 500); // 50% 后退
    HAL_Delay(1000);
    Motor_Stop();
}
```

万用表 M+ 红表笔、M− 黑表笔：
- 前进时应该看到 +6V 左右
- 后退时应该看到 -6V 左右
- 停止时 0V

测完恢复 `lumbar_ctrl.c`。

## 接上电推杆首跑

1. 暂时把 `lumbar_ctrl.c` 顶部的 `PWM_MAX` 改成 `300`（30%）
2. 接好 12V 适配器（**这一步是最后**）
3. 准备一只手按住电推杆，另一只手随时拔 12V 插头
4. 上电
5. 手按 FSR → 推杆应该后退
6. 手离开 + 在 VL53L0X 前晃动 → 推杆应该前进追

确认稳定后，逐步把 `PWM_MAX` 提到 600 → 800。

## 常见故障

| 现象 | 原因 | 解决 |
|---|---|---|
| 烧录 No target connected | SWD 线松 / Reset 按住了 | 检查接线，按下电源再松开 reset |
| 烧录后程序不跑 | SYS 配置忘了选 Serial Wire，把调试口关了 | CubeMX 重新生成 |
| 串口乱码 | 波特率不对 / 时钟没到 72MHz | 检查时钟配置和 USART1 |
| `P=` 始终是 0 | FSR 没上电 / 引脚断 | 量 +3.3V 轨电压 |
| `D=` 始终 9999 | I2C 没通 | 用 I2C scanner 扫地址 |
| 推杆乱抖 | 死区太小 | 把 `PRESSURE_DEADBAND` / `DISTANCE_DEADBAND` 调大 |
| 一动推杆 STM32 就重启 | 12V 适配器电流不够，电压瞬间塌 | 在 B+/B− 并 1000μF 电解电容 |
| 推杆只往一个方向走 | R_EN 或 L_EN 没拉高 | 量 PB0/PB1 应该是 3.3V |
