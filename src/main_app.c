/*
 * main_app.c - 应用层主循环
 *
 * 使用方法：把 CubeMX 生成的 main.c 中 USER CODE 区块换成本文件相应内容。
 * 或者直接保留本文件，把 CubeMX 生成的 main.c 删掉，但要确保 stm32f1xx_it.c
 * 里的中断处理函数和外设初始化（MX_GPIO_Init 等）仍然被链接。
 *
 * 简化做法：本文件就是一份完整的 main.c 替代品，直接复制覆盖即可。
 */

#include "main.h"
#include "adc.h"
#include "i2c.h"
#include "tim.h"
#include "usart.h"
#include "gpio.h"
#include <stdio.h>
#include <string.h>

#include "motor.h"
#include "sensor.h"
#include "lumbar_ctrl.h"

#define TICK_PERIOD_MS   50
#define HEART_PERIOD_MS  500

void SystemClock_Config(void);

static const char *state_name(LumbarState_t s) {
    switch (s) {
        case STATE_IDLE:         return "IDLE";
        case STATE_PUSH_BACK:    return "PUSH_BACK";
        case STATE_PUSH_FORWARD: return "PUSH_FWD ";
        case STATE_SAFETY_STOP:  return "SAFETY!  ";
        default:                 return "?";
    }
}

static const char *dir_name(MotorDir_t d) {
    switch (d) {
        case DIR_STOP:     return "STOP";
        case DIR_FORWARD:  return "FWD ";
        case DIR_BACKWARD: return "BACK";
        default:           return "?";
    }
}

static void uart_puts(const char *s) {
    HAL_UART_Transmit(&huart1, (uint8_t*)s, strlen(s), 100);
}

int main(void) {
    HAL_Init();
    SystemClock_Config();
    MX_GPIO_Init();
    MX_ADC1_Init();
    MX_I2C1_Init();
    MX_TIM3_Init();
    MX_USART1_UART_Init();

    uart_puts("\r\n========================================\r\n");
    uart_puts("[INIT] Lumbar Support Demo v1.0\r\n");

    Motor_Init();

    int s_ret = Sensor_Init();
    if (s_ret == 0) {
        uart_puts("[INIT] VL53L0X OK, addr=0x29\r\n");
    } else {
        char buf[64];
        snprintf(buf, sizeof(buf),
                 "[INIT] VL53L0X FAIL (code=%d) - distance disabled\r\n", s_ret);
        uart_puts(buf);
    }

    LumbarCtrl_Init();
    uart_puts("[INIT] Ready.\r\n");
    uart_puts("========================================\r\n");

    uint32_t t_tick = 0, t_heart = 0;
    char line[128];

    while (1) {
        uint32_t now = HAL_GetTick();

        if (now - t_tick >= TICK_PERIOD_MS) {
            t_tick = now;
            LumbarCtrl_Tick();

            LumbarStatus_t st = LumbarCtrl_GetStatus();
            snprintf(line, sizeof(line),
                "[TICK] P=%4u K=%4u T=%4u D=%4umm | %s | DIR=%s PWM=%3u\r\n",
                st.pressure, st.knob, st.target, st.distance_mm,
                state_name(st.state), dir_name(st.dir), st.duty);
            uart_puts(line);
        }

        if (now - t_heart >= HEART_PERIOD_MS) {
            t_heart = now;
            HAL_GPIO_TogglePin(LED_HEART_GPIO_Port, LED_HEART_Pin);
        }
    }
}

void Error_Handler(void) {
    Motor_Stop();
    __disable_irq();
    while (1) {
        HAL_GPIO_TogglePin(LED_HEART_GPIO_Port, LED_HEART_Pin);
        for (volatile uint32_t i = 0; i < 200000; i++);
    }
}

#ifdef USE_FULL_ASSERT
void assert_failed(uint8_t *file, uint32_t line) { (void)file; (void)line; }
#endif
