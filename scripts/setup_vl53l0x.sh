#!/usr/bin/env bash
# 下载并部署 ST 官方 VL53L0X API 到 CubeMX 工程
#
# 用法：./setup_vl53l0x.sh <CubeMX 工程根目录>
# 例如：./setup_vl53l0x.sh ~/STM32Projects/LumbarSupport

set -e

PROJECT_DIR="${1:-}"
if [ -z "$PROJECT_DIR" ]; then
    echo "用法：$0 <CubeMX 工程根目录>"
    echo "例如：$0 ~/STM32Projects/LumbarSupport"
    exit 1
fi

if [ ! -d "$PROJECT_DIR/Core" ]; then
    echo "错误：$PROJECT_DIR/Core 不存在，看起来不是 CubeMX 生成的工程"
    exit 1
fi

DRIVER_DIR="$PROJECT_DIR/Drivers/VL53L0X"
mkdir -p "$DRIVER_DIR"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "==> 下载 ST 官方 VL53L0X API"
echo "    手动下载链接（如脚本下载失败）："
echo "      https://www.st.com/en/embedded-software/stsw-img005.html"
echo ""

TMP=$(mktemp -d)
cd "$TMP"

# 从 pololu 维护的镜像下载（ST 官方需要注册才能下载）
ZIP_URL="https://github.com/STMicroelectronics/X-CUBE-53L0A1/archive/refs/heads/main.zip"
echo "==> 从 $ZIP_URL 下载..."

if command -v curl >/dev/null 2>&1; then
    curl -L -o vl.zip "$ZIP_URL"
elif command -v wget >/dev/null 2>&1; then
    wget -O vl.zip "$ZIP_URL"
else
    echo "错误：需要安装 curl 或 wget"
    exit 1
fi

unzip -q vl.zip
SRC="$TMP/X-CUBE-53L0A1-main/Drivers/BSP/Components/vl53l0x"

if [ ! -d "$SRC" ]; then
    echo "解压后没找到 vl53l0x 源码，请到 ST 官网手动下载 STSW-IMG005"
    exit 1
fi

echo "==> 复制 API 到 $DRIVER_DIR"
mkdir -p "$DRIVER_DIR/core/inc" "$DRIVER_DIR/core/src" \
         "$DRIVER_DIR/platform/inc" "$DRIVER_DIR/platform/src"

cp "$SRC"/*.h "$DRIVER_DIR/core/inc/" 2>/dev/null || true
cp "$SRC"/*.c "$DRIVER_DIR/core/src/" 2>/dev/null || true

echo "==> 部署平台适配层"
cp "$REPO_DIR/src/vl53l0x_platform.c" "$DRIVER_DIR/platform/src/vl53l0x_platform.c"

echo ""
echo "完成！现在需要在 Keil 里："
echo "  1. 把 $DRIVER_DIR/core/src/*.c 和 platform/src/vl53l0x_platform.c 加到工程"
echo "  2. C/C++ Include Paths 添加："
echo "       ../Drivers/VL53L0X/core/inc"
echo "       ../Drivers/VL53L0X/platform/inc"
echo "  3. Build → 应该 0 error 0 warning"
echo ""

rm -rf "$TMP"
