#!/usr/bin/env python3
"""
生成多种风格的 Lumina 图标
"""

import struct
import zlib
import os

def create_png(width, height, pixels):
    """创建PNG图像"""
    def make_chunk(chunk_type, data):
        chunk = chunk_type + data
        crc = zlib.crc32(chunk) & 0xffffffff
        return struct.pack('>I', len(data)) + chunk + struct.pack('>I', crc)
    
    signature = b'\x89PNG\r\n\x1a\n'
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    ihdr = make_chunk(b'IHDR', ihdr_data)
    
    raw_data = b''
    for row in pixels:
        raw_data += b'\x00'
        for r, g, b, a in row:
            raw_data += bytes([r, g, b, a])
    
    compressed = zlib.compress(raw_data, 9)
    idat = make_chunk(b'IDAT', compressed)
    iend = make_chunk(b'IEND', b'')
    
    return signature + ihdr + idat + iend

def lerp(a, b, t):
    return int(a + (b - a) * t)

def lerp_color(c1, c2, t):
    return tuple(lerp(c1[i], c2[i], t) for i in range(len(c1)))

def dist(x1, y1, x2, y2):
    return ((x1 - x2) ** 2 + (y1 - y2) ** 2) ** 0.5

# 风格1: 荧光笔风格 - 一支倾斜的荧光笔
def create_highlighter_icon(size):
    pixels = []
    center = size / 2
    
    # 荧光笔颜色
    pen_body = (255, 235, 59)  # 黄色笔身
    pen_tip = (255, 193, 7)    # 深黄色笔尖
    pen_cap = (66, 66, 66)     # 灰色笔帽
    
    for y in range(size):
        row = []
        for x in range(size):
            # 旋转坐标 -45度
            rx = (x - center) * 0.707 + (y - center) * 0.707
            ry = -(x - center) * 0.707 + (y - center) * 0.707
            
            # 笔身区域
            pen_width = size * 0.18
            pen_length = size * 0.6
            
            if abs(rx) < pen_width:
                if -pen_length * 0.3 < ry < pen_length * 0.5:
                    # 笔身
                    row.append(pen_body + (255,))
                elif pen_length * 0.5 <= ry < pen_length * 0.7:
                    # 笔帽
                    row.append(pen_cap + (255,))
                elif -pen_length * 0.5 < ry <= -pen_length * 0.3:
                    # 笔尖（渐变）
                    t = (ry + pen_length * 0.5) / (pen_length * 0.2)
                    tip_width = pen_width * (1 - t * 0.5)
                    if abs(rx) < tip_width:
                        row.append(pen_tip + (255,))
                    else:
                        row.append((0, 0, 0, 0))
                else:
                    row.append((0, 0, 0, 0))
            else:
                row.append((0, 0, 0, 0))
        pixels.append(row)
    
    return create_png(size, size, pixels)

# 风格2: 圆形渐变 + 文字标记
def create_circle_mark_icon(size):
    pixels = []
    center = size / 2
    radius = size * 0.42
    
    # 渐变色
    color1 = (255, 193, 7)   # 琥珀色
    color2 = (255, 152, 0)   # 橙色
    
    for y in range(size):
        row = []
        for x in range(size):
            dx = x - center
            dy = y - center
            d = dist(x, y, center, center)
            
            if d <= radius:
                # 渐变背景
                t = d / radius
                bg = lerp_color(color1, color2, t)
                
                # 中心的 "L" 字母
                lx = abs(dx)
                ly = dy
                letter_size = size * 0.25
                stroke = size * 0.08
                
                # L 的竖线
                if lx < stroke and -letter_size < ly < letter_size:
                    row.append((255, 255, 255, 255))
                # L 的横线
                elif -stroke < ly - letter_size * 0.7 < stroke and lx < letter_size * 0.6:
                    row.append((255, 255, 255, 255))
                else:
                    row.append(bg + (255,))
            else:
                row.append((0, 0, 0, 0))
        pixels.append(row)
    
    return create_png(size, size, pixels)

# 风格3: 书签/标记风格
def create_bookmark_icon(size):
    pixels = []
    center = size / 2
    
    # 书签颜色
    bookmark_color = (76, 175, 80)  # 绿色
    highlight_color = (255, 235, 59)  # 黄色高亮条
    
    for y in range(size):
        row = []
        for x in range(size):
            # 书签形状：矩形 + 底部三角缺口
            bookmark_left = size * 0.25
            bookmark_right = size * 0.75
            bookmark_top = size * 0.1
            bookmark_bottom = size * 0.85
            notch_depth = size * 0.15
            
            if bookmark_left <= x <= bookmark_right:
                if bookmark_top <= y <= bookmark_bottom - notch_depth:
                    # 主体
                    # 检查是否在高亮条区域
                    if size * 0.35 < y < size * 0.55:
                        row.append(highlight_color + (255,))
                    else:
                        row.append(bookmark_color + (255,))
                elif bookmark_bottom - notch_depth < y <= bookmark_bottom:
                    # 底部三角缺口
                    notch_center = center
                    notch_y = y - (bookmark_bottom - notch_depth)
                    notch_width = notch_y * 1.5
                    if abs(x - notch_center) > notch_width:
                        row.append(bookmark_color + (255,))
                    else:
                        row.append((0, 0, 0, 0))
                else:
                    row.append((0, 0, 0, 0))
            else:
                row.append((0, 0, 0, 0))
        pixels.append(row)
    
    return create_png(size, size, pixels)

# 风格4: 灯泡/光芒风格（代表"亮点"）
def create_light_icon(size):
    pixels = []
    center = size / 2
    
    # 颜色
    bulb_color = (255, 235, 59)  # 黄色
    glow_color = (255, 248, 225)  # 淡黄色光晕
    base_color = (158, 158, 158)  # 灰色底座
    
    for y in range(size):
        row = []
        for x in range(size):
            dx = x - center
            dy = y - center + size * 0.1  # 稍微上移
            d = dist(0, 0, dx, dy)
            
            bulb_radius = size * 0.3
            
            # 灯泡玻璃部分
            if d <= bulb_radius and dy < bulb_radius * 0.3:
                # 发光效果
                glow_t = d / bulb_radius
                color = lerp_color(glow_color, bulb_color, glow_t)
                row.append(color + (255,))
            # 灯泡底部
            elif abs(dx) < bulb_radius * 0.5 and bulb_radius * 0.3 <= dy < bulb_radius * 0.7:
                row.append(bulb_color + (255,))
            # 底座
            elif abs(dx) < bulb_radius * 0.4 and bulb_radius * 0.7 <= dy < bulb_radius * 1.0:
                row.append(base_color + (255,))
            # 光芒线条
            else:
                # 8条光芒
                angle = 0
                import math
                if dx != 0 or dy != 0:
                    angle = math.atan2(dy, dx)
                ray_count = 8
                ray_angle = 2 * math.pi / ray_count
                ray_match = False
                for i in range(ray_count):
                    target_angle = i * ray_angle - math.pi / 2
                    if abs(angle - target_angle) < 0.15 or abs(angle - target_angle + 2 * math.pi) < 0.15 or abs(angle - target_angle - 2 * math.pi) < 0.15:
                        if bulb_radius * 1.2 < d < bulb_radius * 1.6:
                            ray_match = True
                            break
                
                if ray_match:
                    row.append(bulb_color + (255,))
                else:
                    row.append((0, 0, 0, 0))
        pixels.append(row)
    
    return create_png(size, size, pixels)

# 风格5: 简约方形 + 高亮线
def create_minimal_icon(size):
    pixels = []
    center = size / 2
    
    # 颜色
    bg_color = (33, 33, 33)      # 深灰背景
    line1 = (255, 235, 59)       # 黄色高亮
    line2 = (76, 175, 80)        # 绿色高亮
    line3 = (33, 150, 243)       # 蓝色高亮
    
    padding = size * 0.15
    corner_radius = size * 0.1
    
    for y in range(size):
        row = []
        for x in range(size):
            # 圆角矩形背景
            in_rect = False
            if padding <= x <= size - padding and padding <= y <= size - padding:
                # 检查圆角
                corners = [
                    (padding + corner_radius, padding + corner_radius),
                    (size - padding - corner_radius, padding + corner_radius),
                    (padding + corner_radius, size - padding - corner_radius),
                    (size - padding - corner_radius, size - padding - corner_radius)
                ]
                in_corner = False
                for cx, cy in corners:
                    if dist(x, y, cx, cy) < corner_radius:
                        in_corner = True
                        break
                
                if not in_corner or dist(x, y, corners[0][0] if x < center else corners[1][0], 
                                          corners[0][1] if y < center else corners[2][1]) <= corner_radius:
                    in_rect = True
            
            if in_rect:
                # 高亮线条
                line_height = size * 0.08
                line_gap = size * 0.12
                line_start = size * 0.28
                line_end = size * 0.85
                
                y1_start = size * 0.3
                y2_start = y1_start + line_height + line_gap
                y3_start = y2_start + line_height + line_gap
                
                if padding * 1.5 <= x <= line_end:
                    if y1_start <= y < y1_start + line_height:
                        row.append(line1 + (255,))
                    elif y2_start <= y < y2_start + line_height and x <= line_end * 0.7:
                        row.append(line2 + (255,))
                    elif y3_start <= y < y3_start + line_height and x <= line_end * 0.5:
                        row.append(line3 + (255,))
                    else:
                        row.append(bg_color + (255,))
                else:
                    row.append(bg_color + (255,))
            else:
                row.append((0, 0, 0, 0))
        pixels.append(row)
    
    return create_png(size, size, pixels)

def main():
    os.makedirs('assets/icons/options', exist_ok=True)
    
    sizes = [16, 32, 48, 128]
    
    styles = [
        ('highlighter', create_highlighter_icon, '荧光笔风格'),
        ('circle', create_circle_mark_icon, '圆形标记风格'),
        ('bookmark', create_bookmark_icon, '书签风格'),
        ('light', create_light_icon, '灯泡/亮点风格'),
        ('minimal', create_minimal_icon, '简约高亮线风格'),
    ]
    
    for style_name, create_fn, desc in styles:
        print(f'\n生成 {desc} ({style_name}):')
        for size in sizes:
            icon_data = create_fn(size)
            filename = f'assets/icons/options/{style_name}_{size}.png'
            with open(filename, 'wb') as f:
                f.write(icon_data)
            print(f'  ✓ {filename}')
    
    print('\n✨ 所有图标已生成！请查看 assets/icons/options/ 目录')

if __name__ == '__main__':
    main()

