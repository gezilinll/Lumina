#!/usr/bin/env python3
"""
生成 Lumina 插件图标
使用 Pillow 库创建简单的渐变图标
"""

try:
    from PIL import Image, ImageDraw, ImageFont
    import os
except ImportError:
    print("需要安装 Pillow 库: pip install Pillow")
    exit(1)

def create_icon(size):
    """创建指定尺寸的图标"""
    # 创建渐变背景
    img = Image.new('RGB', (size, size), color='white')
    draw = ImageDraw.Draw(img)
    
    # 绘制渐变背景（紫色到蓝色）
    for i in range(size):
        # 从紫色 (#667eea) 到蓝色 (#764ba2) 的渐变
        r = int(102 + (118 - 102) * i / size)
        g = int(126 + (75 - 126) * i / size)
        b = int(234 + (162 - 234) * i / size)
        draw.rectangle([(0, i), (size, i+1)], fill=(r, g, b))
    
    # 绘制高亮标记符号（类似荧光笔）
    # 绘制一个倾斜的矩形，代表高亮标记
    margin = size // 4
    center_x, center_y = size // 2, size // 2
    
    # 绘制高亮标记（黄色半透明效果）
    highlight_points = [
        (margin, center_y - size // 8),
        (center_x + size // 6, center_y - size // 6),
        (center_x + size // 6, center_y + size // 6),
        (margin, center_y + size // 8),
    ]
    
    # 使用黄色绘制高亮标记
    draw.polygon(highlight_points, fill=(255, 235, 59, 200))  # 黄色，带透明度
    
    # 在图标上绘制 "L" 字母（Lumina的首字母）
    try:
        # 尝试使用系统字体
        font_size = size // 2
        font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", font_size)
    except:
        try:
            font = ImageFont.truetype("arial.ttf", font_size)
        except:
            # 使用默认字体
            font = ImageFont.load_default()
    
    # 绘制白色 "L" 字母
    text = "L"
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    text_x = (size - text_width) // 2
    text_y = (size - text_height) // 2 - size // 12
    
    draw.text((text_x, text_y), text, fill='white', font=font)
    
    return img

def main():
    """生成所有尺寸的图标"""
    sizes = [16, 32, 48, 128]
    output_dir = "assets/icons"
    
    # 创建输出目录
    os.makedirs(output_dir, exist_ok=True)
    
    print("正在生成图标...")
    for size in sizes:
        icon = create_icon(size)
        filename = f"{output_dir}/icon{size}.png"
        icon.save(filename, "PNG")
        print(f"✓ 已生成 {filename} ({size}x{size})")
    
    print("\n所有图标生成完成！")

if __name__ == "__main__":
    main()

