#ifndef SENSOR_H
#define SENSOR_H

#include <stdint.h>

#define DISTANCE_INVALID  9999

int      Sensor_Init(void);
uint16_t Sensor_ReadPressure(void);
uint16_t Sensor_ReadKnob(void);
uint16_t Sensor_ReadDistance_mm(void);

#endif
