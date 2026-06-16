#ifndef MOTOR_H
#define MOTOR_H

#include <stdint.h>

typedef enum {
    DIR_STOP = 0,
    DIR_FORWARD,
    DIR_BACKWARD
} MotorDir_t;

void       Motor_Init(void);
void       Motor_Stop(void);
void       Motor_Run(MotorDir_t dir, uint16_t duty);
MotorDir_t Motor_GetLastDir(void);
uint16_t   Motor_GetLastDuty(void);

#endif
