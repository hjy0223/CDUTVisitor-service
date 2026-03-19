"""
生成历史影像瓦片的 Python 脚本
用于将卫星影像图片转换为 Leaflet 所需的 XYZ 瓦片格式
"""

import os
from PIL import Image
import math

def deg2num(lat_deg, lon_deg, zoom):
    """将经纬度转换为瓦片坐标"""
    lat_rad = math.radians(lat_deg)
    n = 2.0 ** zoom
    xtile = int((lon_deg + 180.0) / 360.0 * n)
    ytile = int((1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0 * n)
    return (xtile, ytile)

def generate_tiles_for_year(image_path, output_dir, year, center_lat, center_lon, zoom_levels=[12, 13, 14, 15, 16, 17, 18]):
    """
    为指定年份生成瓦片
    
    参数:
    - image_path: 卫星影像图片路径
    - output_dir: 输出目录
    - year: 年份
    - center_lat: 中心纬度（成都理工大学约 30.659）
    - center_lon: 中心经度（成都理工大学约 104.121）
    - zoom_levels: 缩放级别列表
    """
    
    # 创建年份目录
    year_dir = os.path.join(output_dir, str(year))
    os.makedirs(year_dir, exist_ok=True)
    
    # 打开影像图
    img = Image.open(image_path)
    img_width, img_height = img.size
    
    print(f"开始处理 {year} 年的瓦片...")
    print(f"影像尺寸：{img_width}x{img_height}")
    
    for zoom in zoom_levels:
        # 计算该缩放级别的瓦片范围
        x_center, y_center = deg2num(center_lat, center_lon, zoom)
        
        # 根据影像覆盖范围计算需要的瓦片数量
        # 这里假设影像覆盖约 0.01 度（约 1 公里）
        tiles_x = max(1, min(10, int(img_width / 256)))
        tiles_y = max(1, min(10, int(img_height / 256)))
        
        zoom_dir = os.path.join(year_dir, str(zoom))
        os.makedirs(zoom_dir, exist_ok=True)
        
        print(f"  Zoom {zoom}: 生成 {tiles_x}x{tiles_y} 个瓦片")
        
        # 生成瓦片
        for x in range(x_center, x_center + tiles_x):
            for y in range(y_center, y_center + tiles_y):
                # 计算从大图中裁剪的区域
                left = (x - x_center) * 256
                top = (y - y_center) * 256
                right = left + 256
                bottom = top + 256
                
                # 确保不超出图片边界
                if left >= img_width or top >= img_height:
                    continue
                    
                right = min(right, img_width)
                bottom = min(bottom, img_height)
                
                # 裁剪瓦片
                tile = img.crop((left, top, right, bottom))
                
                # 如果瓦片小于 256x256，创建一个白色背景
                if tile.size != (256, 256):
                    white_bg = Image.new('RGB', (256, 256), (255, 255, 255))
                    white_bg.paste(tile, (0, 0))
                    tile = white_bg
                
                # 保存瓦片（Leaflet 格式：{z}/{x}/{y}.png）
                x_dir = os.path.join(zoom_dir, str(x))
                os.makedirs(x_dir, exist_ok=True)
                tile_path = os.path.join(x_dir, f"{y}.png")
                tile.save(tile_path)
    
    print(f"{year} 年瓦片处理完成！\n")

if __name__ == "__main__":
    # 配置参数（成都理工大学主校区：成华区二仙桥东三路1号）
    OUTPUT_DIR = "./history_tiles"  # 输出目录，生成后需复制到 backend/src/main/resources/static/history_tiles
    CENTER_LAT = 30.674  # 成都理工大学主校区纬度
    CENTER_LON = 104.089  # 成都理工大学主校区经度
    
    # 年份和对应的影像文件
    years_data = {
        2003: "./images/cdut_2003.png",
        2005: "./images/cdut_2005.png",
        2010: "./images/cdut_2010.png",
        2014: "./images/cdut_2014.png",
        2017: "./images/cdut_2017.png",
        2021: "./images/cdut_2021.png",
        2025: "./images/cdut_2025.png",
    }
    
    # 创建 images 目录提示
    os.makedirs("./images", exist_ok=True)
    
    print("=" * 50)
    print("成都理工大学历史影像瓦片生成工具")
    print("=" * 50)
    print("\n使用说明：")
    print("1. 将各年份的卫星影像图片放入 ./images/ 目录")
    print("2. 命名格式：cdut_年份.png（例如：cdut_2003.png）")
    print("3. 图片建议尺寸：2000x2000 像素以上")
    print("4. 按回车键开始生成...\n")
    
    input()
    
    # 处理每个年份
    for year, image_path in years_data.items():
        if os.path.exists(image_path):
            generate_tiles_for_year(
                image_path=image_path,
                output_dir=OUTPUT_DIR,
                year=year,
                center_lat=CENTER_LAT,
                center_lon=CENTER_LON
            )
        else:
            print(f"⚠️  警告：{image_path} 不存在，跳过 {year} 年\n")
    
    print("🎉 所有瓦片生成完成！")
    print(f"📂 输出目录：{os.path.abspath(OUTPUT_DIR)}")
