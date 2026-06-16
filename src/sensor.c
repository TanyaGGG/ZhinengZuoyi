#include "sensor.h"
#include "main.h"
#include "adc.h"
#include "i2c.h"
#include "vl53l0x_api.h"

#define FSR_FILTER_N   8

static VL53L0X_Dev_t s_vl_dev;
static VL53L0X_DEV   s_pVL = &s_vl_dev;
static uint8_t       s_vl_ok = 0;

static uint16_t adc_read_dual(uint16_t *p_ch0, uint16_t *p_ch1) {
    uint16_t v0 = 0, v1 = 0;
    HAL_ADC_Start(&hadc1);
    if (HAL_ADC_PollForConversion(&hadc1, 5) == HAL_OK)
        v0 = HAL_ADC_GetValue(&hadc1);
    if (HAL_ADC_PollForConversion(&hadc1, 5) == HAL_OK)
        v1 = HAL_ADC_GetValue(&hadc1);
    HAL_ADC_Stop(&hadc1);
    if (p_ch0) *p_ch0 = v0;
    if (p_ch1) *p_ch1 = v1;
    return v0;
}

int Sensor_Init(void) {
    HAL_ADCEx_Calibration_Start(&hadc1);

    s_pVL->I2cDevAddr      = 0x52;
    s_pVL->comms_type      = 1;
    s_pVL->comms_speed_khz = 400;

    VL53L0X_Error e;
    e = VL53L0X_DataInit(s_pVL);
    if (e != VL53L0X_ERROR_NONE) return -1;
    e = VL53L0X_StaticInit(s_pVL);
    if (e != VL53L0X_ERROR_NONE) return -2;

    uint8_t vhv = 0, phase = 0;
    VL53L0X_PerformRefCalibration(s_pVL, &vhv, &phase);

    uint32_t spad = 0;
    uint8_t  is_aperture = 0;
    VL53L0X_PerformRefSpadManagement(s_pVL, &spad, &is_aperture);

    VL53L0X_SetDeviceMode(s_pVL, VL53L0X_DEVICEMODE_SINGLE_RANGING);
    VL53L0X_SetLimitCheckEnable(s_pVL,
        VL53L0X_CHECKENABLE_SIGMA_FINAL_RANGE, 1);
    VL53L0X_SetLimitCheckEnable(s_pVL,
        VL53L0X_CHECKENABLE_SIGNAL_RATE_FINAL_RANGE, 1);
    VL53L0X_SetLimitCheckValue(s_pVL,
        VL53L0X_CHECKENABLE_SIGNAL_RATE_FINAL_RANGE,
        (FixPoint1616_t)(0.25 * 65536));
    VL53L0X_SetLimitCheckValue(s_pVL,
        VL53L0X_CHECKENABLE_SIGMA_FINAL_RANGE,
        (FixPoint1616_t)(18 * 65536));
    VL53L0X_SetMeasurementTimingBudgetMicroSeconds(s_pVL, 33000);

    s_vl_ok = 1;
    return 0;
}

uint16_t Sensor_ReadPressure(void) {
    uint32_t sum = 0;
    uint16_t p, k;
    for (int i = 0; i < FSR_FILTER_N; i++) {
        adc_read_dual(&p, &k);
        sum += p;
    }
    return (uint16_t)(sum / FSR_FILTER_N);
}

uint16_t Sensor_ReadKnob(void) {
    uint16_t p, k;
    adc_read_dual(&p, &k);
    return k;
}

uint16_t Sensor_ReadDistance_mm(void) {
    if (!s_vl_ok) return DISTANCE_INVALID;
    VL53L0X_RangingMeasurementData_t data;
    if (VL53L0X_PerformSingleRangingMeasurement(s_pVL, &data) != VL53L0X_ERROR_NONE)
        return DISTANCE_INVALID;
    if (data.RangeStatus != 0) return DISTANCE_INVALID;
    return data.RangeMilliMeter;
}
