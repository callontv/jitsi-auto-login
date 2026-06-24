import os
from PIL import Image, ImageDraw

def create_icon(size):
    # Create an image with transparent background
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # Coordinates scaling factor based on size
    scale = size / 512.0
    
    # 1. Draw background rounded rect (sleek dark card with glowing border)
    bg_margin = 24 * scale
    bg_radius = 96 * scale
    draw.rounded_rectangle(
        [bg_margin, bg_margin, size - bg_margin, size - bg_margin],
        radius=bg_radius,
        fill=(11, 15, 25, 255), # Deep blue-black var(--bg-primary)
        outline=(139, 92, 246, 255), # Purple outline
        width=int(12 * scale)
    )
    
    # 2. Draw glowing concentric circles (shield backdrop)
    center = size / 2.0
    outer_r = 160 * scale
    draw.ellipse(
        [center - outer_r, center - outer_r, center + outer_r, center + outer_r],
        outline=(99, 102, 241, 100), # Indigo glow
        width=int(6 * scale)
    )
    
    # 3. Draw Key handle (circle)
    key_x = center
    key_y = center - 40 * scale
    key_r = 60 * scale
    draw.ellipse(
        [key_x - key_r, key_y - key_r, key_x + key_r, key_y + key_r],
        outline=(236, 72, 153, 255), # Neon pink key loop
        width=int(16 * scale)
    )
    
    # 4. Draw Key shaft (vertical line pointing down)
    shaft_top = key_y + key_r - 10 * scale
    shaft_bottom = center + 120 * scale
    draw.line(
        [key_x, shaft_top, key_x, shaft_bottom],
        fill=(236, 72, 153, 255),
        width=int(16 * scale)
    )
    
    # 5. Draw Key teeth (horizontal bars on shaft)
    teeth_width = 40 * scale
    teeth_h = 16 * scale
    draw.rectangle(
        [key_x, shaft_bottom - teeth_h - 40 * scale, key_x + teeth_width, shaft_bottom - 40 * scale],
        fill=(236, 72, 153, 255)
    )
    draw.rectangle(
        [key_x, shaft_bottom - teeth_h, key_x + teeth_width, shaft_bottom],
        fill=(236, 72, 153, 255)
    )
    
    return img

def main():
    icons_dir = "/Users/mostafa/Documents/Max Hair/jitsi-auto-login/icons"
    os.makedirs(icons_dir, exist_ok=True)
    
    sizes = [16, 48, 128]
    for size in sizes:
        # Generate at 4x resolution and resize down for supersampled anti-aliasing
        hi_res = create_icon(size * 4)
        smoothed = hi_res.resize((size, size), Image.Resampling.LANCZOS)
        
        file_path = os.path.join(icons_dir, f"icon{size}.png")
        smoothed.save(file_path, "PNG")
        print(f"Saved {size}x{size} icon to {file_path}")

if __name__ == "__main__":
    main()
