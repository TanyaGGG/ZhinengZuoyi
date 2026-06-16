#include "lumbar_ctrl.h"
#include "motor.h"
#include "sensor.h"

#define KNOB_MIN_TARGET     1200
#define KNOB_MAX_TARGET     3000
#define PRESSURE_DEADBAND   200
#define PRESSURE_SAFETY     3700

#define DISTANCE_TARGET_MM  60
#define DISTANCE_DEADBAND   15
#define DISTANCE_MAX_VALID  200

#define DUTY_BASE           350
#define PRESSURE_KP         2
#define DISTANCE_KP         4

static LumbarStatus_t s_status;

static uint16_t knob_to_target(uint16_t knob) {
    uint32_t span = KNOB_MAX_TARGET - KNOB_MIN_TARGET;
    return (uint16_t)(KNOB_MIN_TARGET + (knob * span) / 4095);
}

void LumbarCtrl_Init(void) {
    s_status.state = STATE_IDLE;
    s_status.dir   = DIR_STOP;
    s_status.duty  = 0;
    Motor_Stop();
}

void LumbarCtrl_Tick(void) {
    uint16_t p    = Sensor_ReadPressure();
    uint16_t k    = Sensor_ReadKnob();
    uint16_t tgt  = knob_to_target(k);
    uint16_t dist = Sensor_ReadDistance_mm();

    s_status.pressure    = p;
    s_status.knob        = k;
    s_status.target      = tgt;
    s_status.distance_mm = dist;

    if (p > PRESSURE_SAFETY) {
        Motor_Run(DIR_BACKWARD, 999);
        s_status.state = STATE_SAFETY_STOP;
        s_status.dir   = DIR_BACKWARD;
        s_status.duty  = 999;
        return;
    }

    if (p > tgt + PRESSURE_DEADBAND) {
        int32_t err  = (int32_t)p - (int32_t)tgt;
        uint16_t duty = DUTY_BASE + (uint16_t)(err * PRESSURE_KP);
        Motor_Run(DIR_BACKWARD, duty);
        s_status.state = STATE_PUSH_BACK;
        s_status.dir   = DIR_BACKWARD;
        s_status.duty  = Motor_GetLastDuty();
        return;
    }

    if (dist != DISTANCE_INVALID && dist < DISTANCE_MAX_VALID &&
        dist > DISTANCE_TARGET_MM + DISTANCE_DEADBAND) {
        int32_t err  = (int32_t)dist - (int32_t)DISTANCE_TARGET_MM;
        uint16_t duty = DUTY_BASE + (uint16_t)(err * DISTANCE_KP);
        Motor_Run(DIR_FORWARD, duty);
        s_status.state = STATE_PUSH_FORWARD;
        s_status.dir   = DIR_FORWARD;
        s_status.duty  = Motor_GetLastDuty();
        return;
    }

    Motor_Stop();
    s_status.state = STATE_IDLE;
    s_status.dir   = DIR_STOP;
    s_status.duty  = 0;
}

LumbarStatus_t LumbarCtrl_GetStatus(void) { return s_status; }
