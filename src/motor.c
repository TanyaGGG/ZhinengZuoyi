#include "motor.h"
#include "main.h"
#include "tim.h"

#define PWM_MIN  300
#define PWM_MAX  850

static MotorDir_t s_last_dir  = DIR_STOP;
static uint16_t   s_last_duty = 0;

void Motor_Init(void) {
    HAL_TIM_PWM_Start(&htim3, TIM_CHANNEL_1);
    HAL_TIM_PWM_Start(&htim3, TIM_CHANNEL_2);
    Motor_Stop();
}

void Motor_Stop(void) {
    __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_1, 0);
    __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_2, 0);
    HAL_GPIO_WritePin(MOTOR_R_EN_GPIO_Port, MOTOR_R_EN_Pin, GPIO_PIN_RESET);
    HAL_GPIO_WritePin(MOTOR_L_EN_GPIO_Port, MOTOR_L_EN_Pin, GPIO_PIN_RESET);
    s_last_dir  = DIR_STOP;
    s_last_duty = 0;
}

void Motor_Run(MotorDir_t dir, uint16_t duty) {
    if (dir == DIR_STOP) {
        Motor_Stop();
        return;
    }
    if (duty > PWM_MAX) duty = PWM_MAX;
    if (duty < PWM_MIN) duty = PWM_MIN;

    if (s_last_dir != DIR_STOP && dir != s_last_dir) {
        __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_1, 0);
        __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_2, 0);
        HAL_Delay(50);
    }

    HAL_GPIO_WritePin(MOTOR_R_EN_GPIO_Port, MOTOR_R_EN_Pin, GPIO_PIN_SET);
    HAL_GPIO_WritePin(MOTOR_L_EN_GPIO_Port, MOTOR_L_EN_Pin, GPIO_PIN_SET);

    if (dir == DIR_FORWARD) {
        __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_2, 0);
        __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_1, duty);
    } else {
        __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_1, 0);
        __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_2, duty);
    }
    s_last_dir  = dir;
    s_last_duty = duty;
}

MotorDir_t Motor_GetLastDir(void)  { return s_last_dir; }
uint16_t   Motor_GetLastDuty(void) { return s_last_duty; }
