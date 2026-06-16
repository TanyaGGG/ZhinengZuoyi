/*
 * vl53l0x_platform.c - STM32 HAL I2C 适配层
 *
 * 用于替换 ST 官方 VL53L0X API 中 platform/src/vl53l0x_platform.c 的桩函数。
 * 拷贝到 Drivers/VL53L0X/platform/src/ 目录覆盖原文件即可。
 */

#include "vl53l0x_platform.h"
#include "vl53l0x_api.h"
#include "i2c.h"

#define VL_I2C_TIMEOUT  100

VL53L0X_Error VL53L0X_WriteMulti(VL53L0X_DEV Dev, uint8_t index,
                                  uint8_t *pdata, uint32_t count) {
    HAL_StatusTypeDef s = HAL_I2C_Mem_Write(&hi2c1, Dev->I2cDevAddr,
        index, I2C_MEMADD_SIZE_8BIT, pdata, count, VL_I2C_TIMEOUT);
    return (s == HAL_OK) ? VL53L0X_ERROR_NONE : VL53L0X_ERROR_CONTROL_INTERFACE;
}

VL53L0X_Error VL53L0X_ReadMulti(VL53L0X_DEV Dev, uint8_t index,
                                 uint8_t *pdata, uint32_t count) {
    HAL_StatusTypeDef s = HAL_I2C_Mem_Read(&hi2c1, Dev->I2cDevAddr,
        index, I2C_MEMADD_SIZE_8BIT, pdata, count, VL_I2C_TIMEOUT);
    return (s == HAL_OK) ? VL53L0X_ERROR_NONE : VL53L0X_ERROR_CONTROL_INTERFACE;
}

VL53L0X_Error VL53L0X_WrByte(VL53L0X_DEV Dev, uint8_t index, uint8_t data) {
    return VL53L0X_WriteMulti(Dev, index, &data, 1);
}

VL53L0X_Error VL53L0X_WrWord(VL53L0X_DEV Dev, uint8_t index, uint16_t data) {
    uint8_t buf[2] = { (uint8_t)(data >> 8), (uint8_t)(data & 0xFF) };
    return VL53L0X_WriteMulti(Dev, index, buf, 2);
}

VL53L0X_Error VL53L0X_WrDWord(VL53L0X_DEV Dev, uint8_t index, uint32_t data) {
    uint8_t buf[4] = {
        (uint8_t)(data >> 24), (uint8_t)(data >> 16),
        (uint8_t)(data >> 8),  (uint8_t)(data)
    };
    return VL53L0X_WriteMulti(Dev, index, buf, 4);
}

VL53L0X_Error VL53L0X_RdByte(VL53L0X_DEV Dev, uint8_t index, uint8_t *data) {
    return VL53L0X_ReadMulti(Dev, index, data, 1);
}

VL53L0X_Error VL53L0X_RdWord(VL53L0X_DEV Dev, uint8_t index, uint16_t *data) {
    uint8_t buf[2];
    VL53L0X_Error e = VL53L0X_ReadMulti(Dev, index, buf, 2);
    *data = ((uint16_t)buf[0] << 8) | buf[1];
    return e;
}

VL53L0X_Error VL53L0X_RdDWord(VL53L0X_DEV Dev, uint8_t index, uint32_t *data) {
    uint8_t buf[4];
    VL53L0X_Error e = VL53L0X_ReadMulti(Dev, index, buf, 4);
    *data = ((uint32_t)buf[0] << 24) | ((uint32_t)buf[1] << 16) |
            ((uint32_t)buf[2] << 8)  |  (uint32_t)buf[3];
    return e;
}

VL53L0X_Error VL53L0X_UpdateByte(VL53L0X_DEV Dev, uint8_t index,
                                  uint8_t AndData, uint8_t OrData) {
    uint8_t v = 0;
    VL53L0X_Error e = VL53L0X_RdByte(Dev, index, &v);
    if (e != VL53L0X_ERROR_NONE) return e;
    v = (v & AndData) | OrData;
    return VL53L0X_WrByte(Dev, index, v);
}

VL53L0X_Error VL53L0X_PollingDelay(VL53L0X_DEV Dev) {
    (void)Dev;
    HAL_Delay(2);
    return VL53L0X_ERROR_NONE;
}
