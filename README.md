# 智能腰托 Demo (Lumbar Support Demo)

基于 STM32F103C8T6 的智能腰托原型：通过 FSR402 压力传感器和 VL53L0X 激光测距，
驱动 12V 电推杆实现"追腰"功能 —— 始终给腰部稳定的支撑力。

## 硬件清单

详见 [docs/01-bom.md](docs/01-bom.md)。核心元件：

- STM32F103C8T6 (Blue Pill)
- ST-Link V2
- FSR402 薄膜压力传感器
- VL53L0X ToF 激光测距模块 (GY-530)
- BTS7960 43A 电机驱动
- LM2596 DC-DC 降压模块
- 10kΩ 多圈电位器（阈值调节旋钮）
- 12V/3A 电源适配器 + 100mm 12V 电推杆

## 接线图

![wiring](docs/wiring_diagram.png)

详细接线说明：[docs/02-wiring.md](docs/02-wiring.md)

## 怎么用

这份代码是 **"应用层源码套件"**，要配合 CubeMX 一起用：

```
1. 安装 STM32CubeMX + STM32CubeIDE 或 Keil MDK + ST-Link USB 驱动
2. 在 CubeMX 中新建 STM32F103C8T6 工程，按 docs/03-cubemx-setup.md 配置
3. Generate Code → 选 MDK-ARM 工具链
4. 把本仓库 src/ 下的文件拷贝/覆盖到生成的工程对应目录
5. 运行 scripts/setup_vl53l0x.sh 下载 ST 官方 VL53L0X API
6. 在 Keil 里 Build → Download，烧录到 STM32
```

完整步骤：[docs/03-cubemx-setup.md](docs/03-cubemx-setup.md) 和 [docs/04-flash-and-debug.md](docs/04-flash-and-debug.md)。

## 控制逻辑

```
周期 50ms 采样：
  pressure = 读 FSR (PA0)
  target   = 读电位器 (PA1) → 映射成目标压力 (现场可调)
  distance = 读 VL53L0X (I2C)

  if pressure > target + 死区：
      → 推杆后退（人后倚时让出空间）
  elif distance > 目标距离 + 死区 且 distance < 200mm：
      → 推杆前进（人前倾时追腰）
  else：
      → 推杆停止，维持当前位置

  PWM 占空比 = 偏离量 × 比例系数（简易 P 控制）
```

代码入口：[src/lumbar_ctrl.c](src/lumbar_ctrl.c)

## 目录结构

```
.
├── README.md
├── docs/
│   ├── 01-bom.md                  物料清单
│   ├── 02-wiring.md               详细接线
│   ├── 03-cubemx-setup.md         CubeMX 配置步骤
│   ├── 04-flash-and-debug.md      烧录和调试
│   └── wiring_diagram.png         接线图
├── src/                           应用层源码（覆盖到 Core/ 目录下）
│   ├── main_app.c                 main() 主循环
│   ├── motor.c / motor.h          BTS7960 电机驱动
│   ├── sensor.c / sensor.h        FSR + 电位器 + VL53L0X 读取
│   ├── lumbar_ctrl.c / lumbar_ctrl.h   核心追腰逻辑
│   └── vl53l0x_platform.c         ST API 平台适配层
├── scripts/
│   └── setup_vl53l0x.sh           下载 ST VL53L0X API
└── .gitignore
```
