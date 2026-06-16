#ifndef LUMBAR_CTRL_H
#define LUMBAR_CTRL_H

#include <stdint.h>
#include "motor.h"

typedef enum {
    STATE_IDLE = 0,
    STATE_PUSH_BACK,
    STATE_PUSH_FORWARD,
    STATE_SAFETY_STOP
} LumbarState_t;

typedef struct {
    uint16_t      pressure;
    uint16_t      knob;
    uint16_t      target;
    uint16_t      distance_mm;
    LumbarState_t state;
    MotorDir_t    dir;
    uint16_t      duty;
} LumbarStatus_t;

void           LumbarCtrl_Init(void);
void           LumbarCtrl_Tick(void);
LumbarStatus_t LumbarCtrl_GetStatus(void);

#endif
