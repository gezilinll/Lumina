#!/usr/bin/env python3
"""
生成 Lumina v2 图标
使用渐变色和高亮标记样式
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
    
    # PNG signature
    signature = b'\x89PNG\r\n\x1a\n'
    
    # IHDR chunk
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    ihdr = make_chunk(b'IHDR', ihdr_data)
    
    # IDAT chunk
    raw_data = b''
    for row in pixels:
        raw_data += b'\x00'  # Filter byte
        for r, g, b, a in row:
            raw_data += bytes([r, g, b, a])
    
    compressed = zlib.compress(raw_data, 9)
    idat = make_chunk(b'IDAT', compressed)
    
    # IEND chunk
    iend = make_chunk(b'IEND', b'')
    
    return signature + ihdr + idat + iend

def lerp_color(c1, c2, t):
    """线性插值颜色"""
    return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(len(c1)))

def create_lumina_icon(size):
    """创建Lumina图标"""
    pixels = []
    
    # 渐变色 - 紫色到蓝色
    color1 = (102, 126, 234)  # #667eea
    color2 = (118, 75, 162)   # #764ba2
    
    # 高亮颜色
    highlight_color = (255, 235, 59, 255)  # 黄色 #FFEB3B
    
    center = size / 2
    radius = size * 0.42
    
    for y in range(size):
        row = []
        for x in range(size):
            # 计算到中心的距离
            dx = x - center
            dy = y - center
            dist = (dx * dx + dy * dy) ** 0.5
            
            if dist <= radius:
                # 渐变背景
                t = (y / size)
                bg_color = lerp_color(color1, color2, t)
                
                # 高亮标记区域 - 一条对角线高亮带
                mark_center_x = center
                mark_center_y = center
                mark_width = size * 0.15
                mark_height = size * 0.5
                
                # 旋转45度的矩形检测
                rx = (x - center) * 0.707 + (y - center) * 0.707
                ry = -(x - center) * 0.707 + (y - center) * 0.707
                
                if abs(rx) < mark_width and abs(ry) < mark_height:
                    # 在高亮带内
                    row.append(highlight_color)
                else:
                    row.append(bg_color + (255,))
            else:
                # 透明背景
                row.append((0, 0, 0, 0))
        pixels.append(row)
    
    return create_png(size, size, pixels)

def main():
    # 确保目录存在
    icons_dir = 'assets/icons'
    os.makedirs(icons_dir, exist_ok=True)
    
    sizes = [16, 32, 48, 128]
    
    for size in sizes:
        icon_data = create_lumina_icon(size)
        filename = f'{icons_dir}/icon{size}.png'
        with open(filename, 'wb') as f:
            f.write(icon_data)
        print(f'Created {filename}')
    
    print('All icons generated!')

if __name__ == '__main__':
    main()

